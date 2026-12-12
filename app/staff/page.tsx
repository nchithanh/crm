"use client";

import { useCallback, useEffect, useState } from "react";
import { Share2 } from "lucide-react";
import { useConfirmAction } from "@/components/confirm-action";
import { Badge, Button, Card, Field, Spinner, inputClass } from "@/components/ui";
import { isMaStudioMode } from "@/lib/access";
import {
  apiCreateStaff,
  apiDeactivateStaff,
  apiUpdateStaff,
  apiUpdateStaffPassword,
  fetchMaStaffAll,
  MA_CREATABLE_ROLES,
  shareStaffCredentials,
  staffShareText,
  type MaStaff,
} from "@/lib/api/crm-staff";
import { fetchMaBranches, type MaBranch } from "@/lib/api/crm-tasks";
import { fill } from "@/lib/copy";
import { useI18n } from "@/lib/i18n";
import { roleLabel } from "@/lib/labels";
import { useAccessStore } from "@/stores/access-store";
import { useAuthStore } from "@/stores/auth-store";
import type { Role } from "@/types";
import { notifySuccess } from "@/stores/success-popup-store";

type Draft = {
  name: string;
  username: string;
  password: string;
  roles: Role[];
  primaryRole: Role;
  branchId: string;
};

const emptyDraft = (): Draft => ({
  name: "",
  username: "",
  password: "",
  roles: ["reception"],
  primaryRole: "reception",
  branchId: "",
});

/** Cú pháp ma@ + 4 số cuối random, vd. ma@4821 */
function genMaPassword() {
  const n = Math.floor(Math.random() * 10000);
  return `ma@${String(n).padStart(4, "0")}`;
}

export default function StaffPage() {
  const { lang, t } = useI18n();
  const me = useAuthStore((s) => s.user);
  const maMode = isMaStudioMode();
  const customRoles = useAccessStore((s) => s.customRoles);
  const assignableRoles: Role[] = [...MA_CREATABLE_ROLES, ...customRoles.map((c) => c.id)];
  const labelRole = (role: string) =>
    roleLabel(role, lang, customRoles.find((c) => c.id === role)?.name);
  const canManage = maMode && me?.role === "boss";

  const [staff, setStaff] = useState<MaStaff[]>([]);
  const [branches, setBranches] = useState<MaBranch[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft>(() => emptyDraft());
  const [editingId, setEditingId] = useState<string | null>(null);
  const [passwordId, setPasswordId] = useState<string | null>(null);
  const guard = useConfirmAction();
  const [newPassword, setNewPassword] = useState("");
  /** Plain passwords giữ tạm để Share sau create / đổi MK. */
  const [plainPass, setPlainPass] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const reload = useCallback(async () => {
    if (!maMode) return;
    setLoading(true);
    try {
      const [s, b] = await Promise.all([fetchMaStaffAll(), fetchMaBranches()]);
      setStaff(s);
      setBranches(b);
    } catch {
      setStaff([]);
      setBranches([]);
    } finally {
      setLoading(false);
    }
  }, [maMode]);

  useEffect(() => {
    void reload();
  }, [reload]);

  function branchLabel(branchId: string) {
    if (!branchId) return t.staffPage.allBranches;
    return branches.find((b) => b.id === branchId)?.name ?? branchId;
  }

  function rolesLabel(roles: Role[]) {
    return roles.map((r) => labelRole(r)).join(" · ");
  }

  function toggleDraftRole(role: Role) {
    setDraft((d) => {
      const has = d.roles.includes(role);
      let next = has ? d.roles.filter((r) => r !== role) : [...d.roles, role];
      if (next.length === 0) next = [role];
      const primary = next.includes(d.primaryRole) ? d.primaryRole : next[0];
      return { ...d, roles: next, primaryRole: primary };
    });
  }

  async function doShare(row: MaStaff, password: string) {
    const text = staffShareText({
      studio: "Ma Dance Studio",
      name: row.name,
      username: row.username,
      password,
      roleLabel: rolesLabel(row.roles?.length ? row.roles : [row.role]),
    });
    const result = await shareStaffCredentials(text, t.staffPage.shareTitle);
    if (result === "copied") notifySuccess(t.staffPage.shareCopied);
    else if (result === "fail") setError(t.staffPage.shareFail);
  }

  /** Lỗi API được gói thành thông báo chung và hiện trong popup xác nhận. */
  async function onCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage) return;
    setError("");
    const u = draft.username.trim();
    if (!u || draft.password.trim().length < 6) {
      setError(t.staffPage.needFields);
      return;
    }
    if (!draft.roles.length) {
      setError("Chọn ít nhất một chức vụ.");
      return;
    }
    guard.ask(
      {
        title: "Tạo tài khoản nhân viên?",
        message: `${u} · ${rolesLabel(draft.roles)} · ${branchLabel(draft.branchId)}. Mật khẩu tạm sẽ hiển thị để bạn gửi cho nhân viên.`,
        confirmLabel: t.staffPage.submit,
      },
      async () => {
        setSaving(true);
        try {
          const plain = draft.password.trim();
          const created = await apiCreateStaff({
            username: u,
            password: plain,
            name: draft.name.trim() || u,
            roles: draft.roles,
            primaryRole: draft.primaryRole,
            branchId: draft.branchId,
          });
          setPlainPass((prev) => ({ ...prev, [created.id]: plain }));
          notifySuccess(fill(t.staffPage.created, { user: created.username }));
          setDraft(emptyDraft());
          await reload();
          await doShare(created, plain);
        } catch {
          throw new Error(t.staffPage.fail);
        } finally {
          setSaving(false);
        }
      },
    );
  }

  async function onSaveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage || !editingId) return;
    setError("");
    if (!draft.roles.length) {
      setError("Chọn ít nhất một chức vụ.");
      return;
    }
    guard.ask(
      {
        title: "Lưu thay đổi nhân viên?",
        message: `${draft.name.trim() || draft.username} · ${rolesLabel(draft.roles)} · ${branchLabel(draft.branchId)}.`,
        confirmLabel: "Lưu thay đổi",
      },
      async () => {
        setSaving(true);
        try {
          await apiUpdateStaff({
            id: editingId,
            name: draft.name.trim() || draft.username,
            roles: draft.roles,
            primaryRole: draft.primaryRole,
            branchId: draft.branchId,
          });
          notifySuccess(t.staffPage.updated);
          setEditingId(null);
          setDraft(emptyDraft());
          await reload();
        } catch {
          throw new Error(t.staffPage.fail);
        } finally {
          setSaving(false);
        }
      },
    );
  }

  async function onSavePassword(e: React.FormEvent) {
    e.preventDefault();
    if (!canManage || !passwordId) return;
    setError("");
    if (newPassword.trim().length < 6) {
      setError(t.staffPage.needPassword);
      return;
    }
    const username = staff.find((st) => st.id === passwordId)?.username ?? "";
    guard.ask(
      {
        title: "Đặt lại mật khẩu?",
        message: `Mật khẩu của ${username || "nhân viên"} sẽ đổi ngay. Mật khẩu cũ không dùng được nữa.`,
        confirmLabel: t.staffPage.save,
      },
      async () => {
        setSaving(true);
        try {
          const plain = newPassword.trim();
          const row = await apiUpdateStaffPassword(passwordId, plain);
          setPlainPass((prev) => ({ ...prev, [row.id]: plain }));
          notifySuccess(t.staffPage.passwordSet);
          setPasswordId(null);
          setNewPassword("");
          await reload();
          await doShare(row, plain);
        } catch {
          throw new Error(t.staffPage.fail);
        } finally {
          setSaving(false);
        }
      },
    );
  }

  /** Khóa tài khoản (đổi từ active) và mở khóa đều hỏi xác nhận. */
  function onToggleLock(row: MaStaff) {
    if (!canManage || row.role === "boss" || row.id === me?.id) return;
    setError("");
    if (row.status === "active") {
      guard.ask(
        {
          title: t.confirmDialog.lockTitle,
          message: <p>{t.staffPage.confirmLock}</p>,
          confirmLabel: t.staffPage.lock,
          tone: "danger",
        },
        () => applyLockToggle(row),
      );
      return;
    }
    guard.ask(
      {
        title: "Mở khóa tài khoản?",
        message: `${row.username} sẽ đăng nhập lại được.`,
        confirmLabel: "Mở khóa",
      },
      () => applyLockToggle(row),
    );
  }

  async function applyLockToggle(row: MaStaff) {
    setSaving(true);
    try {
      if (row.status === "active") {
        await apiDeactivateStaff(row.id);
        notifySuccess(t.staffPage.deactivated);
      } else {
        await apiUpdateStaff({ id: row.id, status: "active" });
        notifySuccess(t.staffPage.reactivated);
      }
      await reload();
    } catch {
      throw new Error(t.staffPage.fail);
    } finally {
      setSaving(false);
    }
  }

  function startEdit(row: MaStaff) {
    setPasswordId(null);
    setEditingId(row.id);
    const roles =
      row.role === "boss"
        ? (["owner"] as Role[])
        : row.roles?.length
          ? row.roles.filter((r) => r !== "boss")
          : [row.role === "boss" ? "owner" : row.role];
    setDraft({
      name: row.name,
      username: row.username,
      password: "",
      roles: roles.length ? roles : ["reception"],
      primaryRole: roles.includes(row.role) && row.role !== "boss" ? row.role : roles[0],
      branchId: row.branchId,
    });
    setError("");
  }

  function RolePicker({ disabled }: { disabled?: boolean }) {
    return (
      <div className="space-y-2">
        <div className="flex flex-wrap gap-2">
          {assignableRoles.map((r) => {
            const on = draft.roles.includes(r);
            return (
              <button
                key={r}
                type="button"
                disabled={disabled}
                onClick={() => toggleDraftRole(r)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  on
                    ? "border-[var(--brand-500)] bg-[var(--brand-500)] text-white"
                    : "border-[var(--border)] bg-white text-slate-700 hover:bg-slate-50"
                } disabled:opacity-50`}
              >
                {labelRole(r)}
              </button>
            );
          })}
        </div>
        {draft.roles.length > 1 ? (
          <Field label="Chức vụ chính">
            <select
              className={inputClass}
              value={draft.primaryRole}
              disabled={disabled}
              onChange={(e) =>
                setDraft((d) => ({ ...d, primaryRole: e.target.value as Role }))
              }
            >
              {draft.roles.map((r) => (
                <option key={r} value={r}>
                  {labelRole(r)}
                </option>
              ))}
            </select>
          </Field>
        ) : null}
        <p className="text-xs text-slate-500">
          Có thể chọn nhiều chức vụ. Quyền thực tế = hợp các chức vụ đã chọn.
        </p>
      </div>
    );
  }

  function startPassword(row: MaStaff) {
    setEditingId(null);
    setPasswordId(row.id);
    setNewPassword("");
    setError("");
  }

  if (!maMode || !canManage) {
    return (
      <div>
        <h1 className="crm-page-title">{t.staffPage.title}</h1>
        <p className="mt-2 text-sm text-rose-600">{t.staffPage.onlyBoss}</p>
      </div>
    );
  }

  const editingBoss = editingId ? staff.find((s) => s.id === editingId)?.role === "boss" : false;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
      <div>
        <h1 className="crm-page-title">{t.staffPage.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{t.staffPage.subtitle}</p>
      </div>

      {!editingId && !passwordId ? (
        <Card className="p-4 sm:p-5">
          <form className="space-y-3" onSubmit={onCreate}>
            <Field label={t.staffPage.name}>
              <input
                className={inputClass}
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                autoComplete="off"
              />
            </Field>
            <Field label={t.staffPage.username}>
              <input
                className={inputClass}
                value={draft.username}
                onChange={(e) => setDraft((d) => ({ ...d, username: e.target.value }))}
                autoComplete="off"
                required
              />
            </Field>
            <Field label={t.staffPage.password}>
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  type="text"
                  value={draft.password}
                  onChange={(e) => setDraft((d) => ({ ...d, password: e.target.value }))}
                  autoComplete="new-password"
                  required
                  minLength={6}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="shrink-0 px-3"
                  onClick={() => setDraft((d) => ({ ...d, password: genMaPassword() }))}
                >
                  {t.staffPage.genPassword}
                </Button>
              </div>
            </Field>
            <Field label={t.staffPage.role}>
              <RolePicker />
            </Field>
            <Field label={t.staffPage.branch}>
              <select
                className={inputClass}
                value={draft.branchId}
                onChange={(e) => setDraft((d) => ({ ...d, branchId: e.target.value }))}
              >
                <option value="">{t.staffPage.allBranches}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            <Button type="submit" busy={saving}>
              {saving ? t.common.saving : t.staffPage.submit}
            </Button>
          </form>
        </Card>
      ) : null}

      {editingId ? (
        <Card className="p-4 sm:p-5">
          <form className="space-y-3" onSubmit={onSaveEdit}>
            <Field label={t.staffPage.username}>
              <input className={inputClass} value={draft.username} disabled readOnly />
            </Field>
            <Field label={t.staffPage.name}>
              <input
                className={inputClass}
                value={draft.name}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
              />
            </Field>
            {!editingBoss ? (
              <Field label={t.staffPage.role}>
                <RolePicker />
              </Field>
            ) : null}
            <Field label={t.staffPage.branch}>
              <select
                className={inputClass}
                value={draft.branchId}
                onChange={(e) => setDraft((d) => ({ ...d, branchId: e.target.value }))}
              >
                <option value="">{t.staffPage.allBranches}</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
            </Field>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" busy={saving}>
                {saving ? t.common.saving : t.staffPage.save}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => {
                  setEditingId(null);
                  setDraft(emptyDraft());
                }}
              >
                {t.staffPage.cancel}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {passwordId ? (
        <Card className="p-4 sm:p-5">
          <form className="space-y-3" onSubmit={onSavePassword}>
            <Field label={t.staffPage.newPassword}>
              <div className="flex gap-2">
                <input
                  className={inputClass}
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoComplete="new-password"
                  required
                  minLength={6}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="shrink-0 px-3"
                  onClick={() => setNewPassword(genMaPassword())}
                >
                  {t.staffPage.genPassword}
                </Button>
              </div>
            </Field>
            {error ? <p className="text-sm text-rose-600">{error}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" busy={saving}>
                {saving ? t.common.saving : t.staffPage.save}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={() => {
                  setPasswordId(null);
                  setNewPassword("");
                }}
              >
                {t.staffPage.cancel}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      <section className="crm-card-elev p-4 sm:p-5" aria-labelledby="staff-list-h">
        <h2 id="staff-list-h" className="crm-section-title">
          {t.staffPage.listTitle}
        </h2>
        {loading ? (
          <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-slate-400">
            <Spinner className="text-[var(--brand-500)]" /> {t.common.loading}
          </p>
        ) : staff.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{t.staffPage.empty}</p>
        ) : (
          <ul className="mt-3 divide-y divide-[var(--border)]">
            {staff.map((u) => {
              const isSelf = u.id === me?.id;
              const isBoss = u.role === "boss";
              const canMutate = !isBoss && !isSelf;
              const plain = plainPass[u.id];
              return (
                <li key={u.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ background: u.avatarColor }}
                      aria-hidden
                    >
                      {u.name.trim().charAt(0).toUpperCase() || "?"}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[var(--foreground)]">{u.name}</p>
                      <p className="truncate text-xs text-slate-500">
                        {u.username} · {branchLabel(u.branchId)}
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1.5">
                        {(u.roles?.length ? u.roles : [u.role]).map((r) => (
                          <Badge key={r} tone={r === "boss" ? "info" : "neutral"}>
                            {labelRole(r)}
                          </Badge>
                        ))}
                        <Badge tone={u.status === "active" ? "ok" : "danger"}>
                          {u.status === "active" ? t.staffPage.statusActive : t.staffPage.statusInactive}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {plain ? (
                      <Button
                        type="button"
                        variant="outline"
                        className="h-9 min-h-9 px-3 text-xs"
                        onClick={() => void doShare(u, plain)}
                      >
                        <Share2 size={14} /> {t.staffPage.share}
                      </Button>
                    ) : null}
                    {!isBoss ? (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-9 min-h-9 px-3 text-xs"
                        onClick={() => startEdit(u)}
                      >
                        {t.staffPage.edit}
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-9 min-h-9 px-3 text-xs"
                        onClick={() => startEdit(u)}
                      >
                        {t.staffPage.edit}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="ghost"
                      className="h-9 min-h-9 px-3 text-xs"
                      onClick={() => startPassword(u)}
                    >
                      {t.staffPage.changePassword}
                    </Button>
                    {canMutate ? (
                      <Button
                        type="button"
                        variant="ghost"
                        className="h-9 min-h-9 px-3 text-xs"
                        busy={saving}
                        onClick={() => onToggleLock(u)}
                      >
                        {u.status === "active" ? t.staffPage.lock : t.staffPage.unlock}
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      {guard.dialog}
    </div>
  );
}
