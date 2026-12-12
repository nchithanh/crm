"use client";

import { useEffect, useMemo, useState } from "react";
import { Trash2, X } from "lucide-react";
import { useConfirmAction } from "@/components/confirm-action";
import { Badge, Button, Card, ctaOutline, inputClass } from "@/components/ui";
import { canManagePaymentAccounts } from "@/lib/access";
import {
  apiCreatePaymentAccount,
  apiCreatePaymentRoute,
  apiDeletePaymentAccount,
  apiDeletePaymentRoute,
  apiUpdatePaymentAccount,
  fetchMaPaymentAccounts,
  fetchMaPaymentRoutes,
  type MaPaymentAccount,
  type MaPaymentRoute,
} from "@/lib/api/crm-finance";
import { formatVnd } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

/** Tài khoản thanh toán + luật định tuyến theo khoảng tiền (backend `payment_routes`, không theo chi nhánh). */
export function MaPaymentAccountsView() {
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canEdit = canManagePaymentAccounts(role) || role === "accountant";
  const [accounts, setAccounts] = useState<MaPaymentAccount[]>([]);
  const [routes, setRoutes] = useState<MaPaymentRoute[]>([]);
  const [error, setError] = useState("");

  const [showModal, setShowModal] = useState(false);
  const [label, setLabel] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountHolder, setAccountHolder] = useState("");
  const [isDefault, setIsDefault] = useState(false);
  const [saving, setSaving] = useState(false);
  const confirm = useConfirmAction();

  const [ruleAccountId, setRuleAccountId] = useState("");
  const [ruleMin, setRuleMin] = useState("0");
  const [ruleMax, setRuleMax] = useState("");
  const [rulePriority, setRulePriority] = useState("0");

  const load = async () => {
    try {
      const [accs, rts] = await Promise.all([fetchMaPaymentAccounts(), fetchMaPaymentRoutes()]);
      setAccounts(accs);
      setRoutes(rts);
      setError("");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Không tải được tài khoản thanh toán.");
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const sortedRoutes = useMemo(
    () => [...routes].sort((a, b) => b.priority - a.priority || a.minAmount - b.minAmount),
    [routes],
  );

  const accountName = (id: string) => accounts.find((a) => a.id === id)?.label ?? `#${id}`;

  /** Mọi thao tác ghi đều đi qua popup xác nhận; lỗi API throw vào popup. */
  const createAccount = async () => {
    setSaving(true);
    try {
      await apiCreatePaymentAccount({ label, bankName, bankCode, accountNumber, accountHolder, isDefault });
      setShowModal(false);
      setLabel("");
      setBankName("");
      setBankCode("");
      setAccountNumber("");
      setAccountHolder("");
      setIsDefault(false);
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAccount = (e: React.FormEvent) => {
    e.preventDefault();
    confirm.ask(
      {
        title: "Thêm tài khoản nhận chuyển khoản?",
        message: `${label.trim()} · ${bankName.trim()} ${accountNumber.trim()} · ${accountHolder.trim()}${isDefault ? " · đặt làm mặc định" : ""}.`,
        confirmLabel: "Thêm tài khoản",
      },
      createAccount,
    );
  };

  const askToggleActive = (acc: MaPaymentAccount) =>
    confirm.ask(
      {
        title: acc.active ? "Tạm tắt tài khoản?" : "Bật lại tài khoản?",
        message: `Trạng thái của «${acc.label}» (${acc.accountNumber}) sẽ đổi thành ${acc.active ? "Tạm tắt" : "Đang dùng"}.`,
        confirmLabel: acc.active ? "Tạm tắt" : "Bật lại",
        tone: acc.active ? "danger" : "primary",
      },
      async () => {
        await apiUpdatePaymentAccount(acc.id, { active: !acc.active });
        await load();
      },
    );

  const askSetDefault = (acc: MaPaymentAccount) =>
    confirm.ask(
      {
        title: "Đặt làm tài khoản mặc định?",
        message: `«${acc.label}» (${acc.accountNumber}) sẽ thay tài khoản mặc định hiện tại.`,
        confirmLabel: "Đặt mặc định",
      },
      async () => {
        await apiUpdatePaymentAccount(acc.id, { isDefault: true });
        await load();
      },
    );

  const askRemoveAccount = (acc: MaPaymentAccount) =>
    confirm.ask(
      {
        title: "Xóa tài khoản thanh toán?",
        message: `«${acc.label}» (${acc.accountNumber}) sẽ bị xóa khỏi danh sách. Hành động này không hoàn tác.`,
        confirmLabel: "Xóa tài khoản",
        tone: "danger",
      },
      async () => {
        await apiDeletePaymentAccount(acc.id);
        await load();
      },
    );

  const saveRule = () => {
    const min = Number(ruleMin);
    const maxRaw = ruleMax.trim();
    const max = maxRaw === "" ? null : Number(maxRaw);
    if (!ruleAccountId) {
      setError("Chọn tài khoản nhận tiền cho luật.");
      return;
    }
    if (!Number.isFinite(min) || min < 0 || (max != null && (!Number.isFinite(max) || max < min))) {
      setError("Khoảng tiền không hợp lệ (tối đa phải ≥ tối thiểu).");
      return;
    }
    setError("");
    confirm.ask(
      {
        title: "Thêm luật chọn tài khoản?",
        message: `Khoản từ ${formatVnd(min)} đến ${max == null ? "không giới hạn" : formatVnd(max)} sẽ vào «${accountName(ruleAccountId)}». Ưu tiên ${Number(rulePriority) || 0}.`,
        confirmLabel: "Thêm luật",
      },
      async () => {
        await apiCreatePaymentRoute({
          paymentAccountId: ruleAccountId,
          minAmount: min,
          maxAmount: max,
          priority: Number(rulePriority) || 0,
        });
        setRuleMin("0");
        setRuleMax("");
        setRulePriority("0");
        await load();
      },
    );
  };

  const askRemoveRule = (route: MaPaymentRoute) =>
    confirm.ask(
      {
        title: "Xóa luật này?",
        message: `Luật ${formatVnd(route.minAmount)} – ${route.maxAmount == null ? "không giới hạn" : formatVnd(route.maxAmount)} → «${accountName(route.paymentAccountId)}» sẽ bị gỡ.`,
        confirmLabel: "Xóa luật",
        tone: "danger",
      },
      async () => {
        await apiDeletePaymentRoute(route.id);
        await load();
      },
    );

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="crm-page-title">Tài khoản thanh toán</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Tài khoản ngân hàng nhận chuyển khoản và luật chọn tài khoản theo khoảng số tiền.
        </p>
        {!canEdit ? <p className="mt-2 text-sm text-slate-500">Chỉ xem: bạn không có quyền chỉnh sửa.</p> : null}
      </div>

      {error ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p> : null}

      <section className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,22rem)]">
        <Card className="p-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="crm-section-title">Tài khoản nhận chuyển khoản</h2>
            {canEdit ? (
              <Button type="button" onClick={() => setShowModal(true)} className="h-9 min-h-9 px-3 text-xs">
                Thêm tài khoản
              </Button>
            ) : null}
          </div>
          {accounts.length === 0 ? <p className="mt-3 text-sm text-slate-500">Chưa có tài khoản nào.</p> : null}
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {accounts.map((account) => (
              <li key={account.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{account.label}</p>
                  <p className="text-sm text-slate-600">
                    {account.bankName} · {account.accountNumber}
                  </p>
                  <p className="text-sm text-slate-500">{account.accountHolder}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={account.active ? "ok" : "neutral"}>{account.active ? "Đang dùng" : "Tạm tắt"}</Badge>
                  {account.isDefault ? <Badge tone="info">Mặc định</Badge> : null}
                  {canEdit ? (
                    <>
                      {!account.isDefault ? (
                        <Button type="button" variant="outline" className="h-9 min-h-9 px-3 text-xs" onClick={() => askSetDefault(account)}>
                          Đặt mặc định
                        </Button>
                      ) : null}
                      <Button type="button" variant="ghost" className="h-9 min-h-9 px-3 text-xs" onClick={() => askToggleActive(account)}>
                        {account.active ? "Tạm tắt" : "Bật lại"}
                      </Button>
                      <Button type="button" variant="ghost" className="h-9 min-h-9 px-3 text-xs" onClick={() => askRemoveAccount(account)}>
                        Xóa
                      </Button>
                    </>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-4">
          <h2 className="crm-section-title">Luật chọn tài khoản</h2>
          {canEdit ? (
            <div className="mt-3 space-y-2">
              <select value={ruleAccountId} onChange={(e) => setRuleAccountId(e.target.value)} className={inputClass}>
                <option value="">-- Tài khoản nhận tiền --</option>
                {accounts
                  .filter((a) => a.active)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.label} ({a.accountNumber})
                    </option>
                  ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min={0} value={ruleMin} onChange={(e) => setRuleMin(e.target.value)} placeholder="Từ (VND)" className={inputClass} />
                <input type="number" min={0} value={ruleMax} onChange={(e) => setRuleMax(e.target.value)} placeholder="Đến (để trống = không giới hạn)" className={inputClass} />
              </div>
              <input type="number" value={rulePriority} onChange={(e) => setRulePriority(e.target.value)} placeholder="Ưu tiên (số lớn hơn được xét trước)" className={inputClass} />
              <Button type="button" onClick={() => saveRule()} className="w-full">
                Thêm luật
              </Button>
            </div>
          ) : null}
          <ul className="mt-4 space-y-2">
            {sortedRoutes.length === 0 ? <li className="text-sm text-slate-500">Chưa có luật nào.</li> : null}
            {sortedRoutes.map((route) => (
              <li key={route.id} className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 px-3 py-2 text-sm">
                <span>
                  <span className="block font-semibold">{accountName(route.paymentAccountId)}</span>
                  <span className="text-xs text-slate-500">
                    {formatVnd(route.minAmount)} – {route.maxAmount == null ? "không giới hạn" : formatVnd(route.maxAmount)} · ưu tiên {route.priority}
                  </span>
                </span>
                {canEdit ? (
                  <button type="button" onClick={() => askRemoveRule(route)} className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50" title="Xóa luật">
                    <Trash2 className="h-4 w-4" />
                  </button>
                ) : null}
              </li>
            ))}
          </ul>
        </Card>
      </section>

      {showModal ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-md p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Thêm tài khoản ngân hàng</h2>
              <button type="button" onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateAccount} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Tên gợi nhớ</label>
                <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="VD: Vietcombank CS1" className={inputClass} required />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Ngân hàng (mã SePay)</label>
                  <input type="text" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="VCB" className={inputClass} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Mã NH (tùy chọn)</label>
                  <input type="text" value={bankCode} onChange={(e) => setBankCode(e.target.value)} className={inputClass} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Số tài khoản</label>
                <input type="text" value={accountNumber} onChange={(e) => setAccountNumber(e.target.value)} className={inputClass} required />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Chủ tài khoản</label>
                <input type="text" value={accountHolder} onChange={(e) => setAccountHolder(e.target.value)} className={inputClass} required />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input type="checkbox" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} />
                Đặt làm tài khoản mặc định
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className={ctaOutline}>
                  Đóng
                </button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Đang lưu..." : "Lưu tài khoản"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}
      {confirm.dialog}
    </div>
  );
}
