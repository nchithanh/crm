"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, FileText, Search } from "lucide-react";
import { useConfirmAction } from "@/components/confirm-action";
import { Badge, Button, Card, inputClass } from "@/components/ui";
import { canCollect, canSeeMoney } from "@/lib/access";
import {
  apiRecordPayment,
  fetchMaInstallments,
  fetchMaPaymentAccounts,
  type MaInstallment,
  type MaPayment,
  type MaPaymentAccount,
  type MaPaymentMethod,
} from "@/lib/api/crm-finance";
import { formatVnd } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useStudioBranch } from "@/stores/branch-store";

const METHOD_LABELS: Record<MaPaymentMethod, string> = {
  cash: "Tiền mặt",
  transfer: "Chuyển khoản",
  card: "Thẻ",
  ewallet: "Ví điện tử",
};

export function MaCollectFeesView() {
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const { branchId } = useStudioBranch();
  const searchParams = useSearchParams();
  const initialId = searchParams.get("installmentId") || "";
  const initialStudent = searchParams.get("student") || "";

  const [installments, setInstallments] = useState<MaInstallment[]>([]);
  const [accounts, setAccounts] = useState<MaPaymentAccount[]>([]);
  const [selectedId, setSelectedId] = useState(initialId);
  const [q, setQ] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<MaPaymentMethod>("transfer");
  const [accountId, setAccountId] = useState("");
  const [referenceCode, setReferenceCode] = useState("");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const confirm = useConfirmAction();
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<MaPayment | null>(null);

  const loadData = async () => {
    const b = branchId === "all" ? undefined : branchId;
    const [insts, accs] = await Promise.all([
      fetchMaInstallments({ branchId: b }),
      fetchMaPaymentAccounts().catch(() => [] as MaPaymentAccount[]),
    ]);
    const open = insts.filter((i) => i.remainingAmount > 0 && i.status !== "void" && i.status !== "paid");
    setInstallments(open);
    const activeAccs = accs.filter((a) => a.active);
    setAccounts(activeAccs);
    if (!accountId && activeAccs.length > 0) {
      const def = activeAccs.find((a) => a.isDefault) || activeAccs[0];
      setAccountId(def.id);
    }
    if (initialId) {
      const found = open.find((i) => i.id === initialId);
      if (found) {
        setSelectedId(found.id);
        setAmount(String(found.remainingAmount));
      }
    } else if (initialStudent) {
      const found = open.find((i) => i.studentId === initialStudent);
      if (found) {
        setSelectedId(found.id);
        setAmount(String(found.remainingAmount));
      }
    }
  };

  useEffect(() => {
    if (!canSeeMoney(role)) return;
    void loadData().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : "Không tải được danh sách khoản cần thu.");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, branchId]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return installments;
    return installments.filter(
      (i) => i.studentName.toLowerCase().includes(s) || i.title.toLowerCase().includes(s),
    );
  }, [installments, q]);

  const selected = useMemo(
    () => installments.find((i) => i.id === selectedId) || null,
    [installments, selectedId],
  );

  const handleSelect = (inst: MaInstallment) => {
    setSelectedId(inst.id);
    setAmount(String(inst.remainingAmount));
    setReceipt(null);
    setError("");
  };

  /** Validate inline; ghi nhận thu chỉ chạy sau popup xác nhận. Lỗi API hiện trong popup. */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) {
      setError("Vui lòng chọn khoản cần thu.");
      return;
    }
    const num = Math.trunc(Number(amount) || 0);
    if (num <= 0) {
      setError("Số tiền thu phải lớn hơn 0.");
      return;
    }
    setError("");
    confirm.ask(
      {
        title: "Ghi nhận thu tiền?",
        message: `${selected.studentName} · ${selected.title} · ${formatVnd(num)} · ${METHOD_LABELS[method]}. Phiếu thu sẽ được tạo và công nợ được cập nhật.`,
        confirmLabel: "Ghi nhận thu",
      },
      async () => {
        setSubmitting(true);
        try {
          const created = await apiRecordPayment({
            installmentId: selected.id,
            studentId: selected.studentId,
            studentName: selected.studentName,
            branchId: selected.branchId,
            paymentAccountId: method === "transfer" ? accountId : undefined,
            amount: num,
            method,
            referenceCode,
            note,
          });
          setReceipt(created);
          setReferenceCode("");
          setNote("");
          await loadData();
        } finally {
          setSubmitting(false);
        }
      },
    );
  };

  if (!canCollect(role)) {
    return (
      <Card className="p-4">
        <p className="text-sm text-slate-600">Tài khoản của bạn không có quyền thu học phí.</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Thu học phí</h1>
        <p className="text-sm text-slate-500">Chọn khoản công nợ và ghi nhận phiếu thu (tự sinh mã PT-YYMM-XXXX).</p>
      </div>

      {receipt ? (
        <Card className="border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 text-emerald-600" />
            <div className="text-sm text-emerald-900">
              <p className="font-semibold">Đã ghi nhận phiếu thu {receipt.receiptNo}</p>
              <p className="mt-0.5">
                Học viên: <strong>{receipt.studentName}</strong> · Số tiền:{" "}
                <strong>{formatVnd(receipt.amount)}</strong> · Phương thức:{" "}
                <strong>{METHOD_LABELS[receipt.method]}</strong>
              </p>
              <Button
                type="button"
                className="mt-3"
                onClick={() => window.open(`/receipt?id=${receipt.id}`, "_blank", "noopener,noreferrer")}
              >
                <FileText size={16} />
                Xuất phiếu
              </Button>
            </div>
          </div>
        </Card>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="p-4 lg:col-span-7">
          <div className="mb-3 flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm theo tên học viên hoặc gói học..."
                className={inputClass + " !pl-9"}
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">Không có khoản nợ nào cần thu.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((item) => {
                const active = item.id === selectedId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-3 text-left transition ${
                      active ? "bg-[var(--brand-50)] ring-1 ring-[var(--brand-500)]" : "hover:bg-slate-50"
                    }`}
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.studentName || "Học viên"}</p>
                      <p className="text-xs text-slate-500">
                        {item.title} {item.dueDate ? `· Hạn ${item.dueDate}` : ""}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-rose-600">{formatVnd(item.remainingAmount)}</p>
                      <Badge tone={item.status === "overdue" ? "danger" : item.status === "partial" ? "warn" : "neutral"}>
                        {item.status === "overdue" ? "Quá hạn" : item.status === "partial" ? "Thu 1 phần" : "Chưa thu"}
                      </Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-4 lg:col-span-5">
          <h2 className="text-sm font-semibold text-slate-900">Ghi nhận thanh toán</h2>
          {!selected ? (
            <p className="mt-3 text-sm text-slate-500">Chọn một khoản nợ ở cột bên trái để thu tiền.</p>
          ) : (
            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
              <div className="rounded-xl bg-slate-50 p-3 text-sm">
                <p className="font-semibold text-slate-900">{selected.studentName}</p>
                <p className="text-xs text-slate-600">{selected.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Tổng: {formatVnd(selected.amount)} · Đã thu: {formatVnd(selected.paidAmount)} · Còn lại:{" "}
                  <strong className="text-rose-600">{formatVnd(selected.remainingAmount)}</strong>
                </p>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Số tiền thu (VND)</label>
                <input
                  type="number"
                  min={1}
                  max={selected.remainingAmount}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Phương thức</label>
                <div className="grid grid-cols-2 gap-2">
                  {(["transfer", "cash", "card", "ewallet"] as MaPaymentMethod[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`rounded-xl border px-3 py-2 text-xs font-medium transition ${
                        method === m
                          ? "border-[var(--brand-500)] bg-[var(--brand-50)] text-[var(--brand-700)]"
                          : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {METHOD_LABELS[m]}
                    </button>
                  ))}
                </div>
              </div>

              {method === "transfer" && accounts.length > 0 ? (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Tài khoản nhận CK</label>
                  <select
                    value={accountId}
                    onChange={(e) => setAccountId(e.target.value)}
                    className={inputClass}
                  >
                    {accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} — {a.bankName} ({a.accountNumber})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Mã tham chiếu / giao dịch</label>
                <input
                  type="text"
                  value={referenceCode}
                  onChange={(e) => setReferenceCode(e.target.value)}
                  placeholder="VD: FT26338..."
                  className={inputClass}
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Ghi chú</label>
                <input
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Ghi chú phiếu thu (tùy chọn)"
                  className={inputClass}
                />
              </div>

              {error ? <p className="text-xs font-medium text-rose-600">{error}</p> : null}

              <Button type="submit" disabled={submitting} className="w-full">
                {submitting ? "Đang lưu..." : "Xác nhận thu tiền"}
              </Button>
            </form>
          )}
        </Card>
      </div>
      {confirm.dialog}
    </div>
  );
}
