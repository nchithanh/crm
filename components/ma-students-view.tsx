"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MaStudentDrawer } from "@/components/ma-student-drawer";
import { useConfirmAction } from "@/components/confirm-action";
import { setOpenParam } from "@/lib/open-param";
import { PageListSkeleton } from "@/components/skeletons";
import { Badge, Button, Card, Field, inputClass } from "@/components/ui";
import { canManageCatalog, canSeeContact } from "@/lib/access";
import {
  apiCreateStudent,
  apiUpdateStudent,
  fetchMaStudents,
  type MaStudent,
  type MaStudentComputedStatus,
  type MaStudentStatus,
} from "@/lib/api/crm-students";
import { fetchMaBranches } from "@/lib/api/crm-tasks";
import { useI18n } from "@/lib/i18n";
import { levelLabel } from "@/lib/rules";
import { useAuthStore } from "@/stores/auth-store";
import { useStudioBranch } from "@/stores/branch-store";
import type { Branch, Level } from "@/types";

function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Lỗi không xác định";
}

/** Lọc theo trạng thái tính toán (khớp `computed_status` của API). */
const STATUS_OPTIONS: { value: MaStudentComputedStatus; label: string }[] = [
  { value: "active", label: "Đang học" },
  { value: "expired", label: "Hết gói" },
  { value: "no_package", label: "Chưa có gói" },
  { value: "hold", label: "Bảo lưu" },
  { value: "trial", label: "Học thử" },
  { value: "paused", label: "Tạm nghỉ" },
  { value: "inactive", label: "Ngừng học" },
];

/** Trạng thái tay khi sửa hồ sơ (bảo lưu / đang học / hết gói là tính toán). */
const FORM_STATUS_OPTIONS: { value: MaStudentStatus; label: string }[] = [
  { value: "active", label: "Đang học" },
  { value: "trial", label: "Học thử" },
  { value: "paused", label: "Tạm nghỉ" },
  { value: "inactive", label: "Ngừng học" },
];

const COMPUTED_TONE: Record<MaStudentComputedStatus, "ok" | "warn" | "danger" | "neutral" | "info"> = {
  active: "ok",
  hold: "info",
  expired: "warn",
  no_package: "warn",
  trial: "neutral",
  paused: "neutral",
  inactive: "danger",
};

/** Danh sách & quản lý học viên qua API MA (`/students`). */
export function MaStudentsView() {
  const { t } = useI18n();
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canEdit = canManageCatalog(role);
  const seeContact = canSeeContact(role);
  const { branchId } = useStudioBranch();
  const searchParams = useSearchParams();
  const initialQ = (searchParams.get("q") || "").trim();

  const [students, setStudents] = useState<MaStudent[]>([]);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [q, setQ] = useState(initialQ);
  const [statusFilter, setStatusFilter] = useState("all");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<MaStudent | null>(null);
  const [viewingId, setViewingId] = useState<string | null>(() => searchParams.get("open"));
  function openViewing(id: string) {
    setViewingId(id);
    setOpenParam(id);
  }
  function closeViewing() {
    setViewingId(null);
    setOpenParam(null);
  }
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (initialQ) setQ(initialQ);
  }, [initialQ]);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const [rows, brs] = await Promise.all([
        fetchMaStudents({ branchId, status: statusFilter, q }),
        fetchMaBranches(),
      ]);
      setStudents(rows);
      setBranches(brs);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }, [branchId, statusFilter, q]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const branchName = useMemo(() => new Map(branches.map((b) => [b.id, b.name])), [branches]);
  const statusLabel = useMemo(() => new Map(STATUS_OPTIONS.map((o) => [o.value, o.label])), []);

  if (loading && students.length === 0) {
    return <PageListSkeleton />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="crm-page-title">{t.nav.students}</h1>
          <p className="mt-1 text-sm text-slate-500">Quản lý hồ sơ học viên (MA Dance Studio).</p>
        </div>
        {canEdit ? (
          <Button type="button" onClick={() => { setEditing(null); setCreating((v) => !v); }}>
            {creating ? "Đóng form" : "+ Thêm học viên"}
          </Button>
        ) : null}
      </div>

      {creating || editing ? (
        <StudentFormCard
          branches={branches}
          initial={editing}
          defaultBranchId={branchId !== "all" ? branchId : branches[0]?.id ?? ""}
          busy={busy}
          onCancel={() => { setCreating(false); setEditing(null); }}
          onSubmit={async (payload) => {
            // Lỗi throw về popup xác nhận trong StudentFormCard.
            setBusy(true);
            try {
              if (editing) {
                await apiUpdateStudent(editing.id, payload);
              } else {
                await apiCreateStudent(payload);
              }
              setCreating(false);
              setEditing(null);
              await reload();
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      <div className="mt-5 flex flex-wrap gap-3">
        <input
          className={`${inputClass} max-w-xs`}
          placeholder="Tìm tên, SĐT, mã HV…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select
          className={`${inputClass} w-auto`}
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
        >
          <option value="all">Tất cả trạng thái</option>
          {STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </div>

      {error ? <p className="mt-3 text-sm text-rose-700">{error}</p> : null}

      <div className="mt-4 overflow-auto rounded-xl border border-[var(--border)] bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-slate-50 text-left">
            <tr>
              <th className="px-3 py-3 font-semibold text-slate-600">Mã</th>
              <th className="px-3 py-3 font-semibold text-slate-600">Học viên</th>
              {seeContact ? <th className="px-3 py-3 font-semibold text-slate-600">SĐT</th> : null}
              <th className="px-3 py-3 font-semibold text-slate-600">Chi nhánh</th>
              <th className="px-3 py-3 font-semibold text-slate-600">Level</th>
              <th className="px-3 py-3 font-semibold text-slate-600">Trạng thái</th>
              <th className="px-3 py-3 font-semibold text-slate-600">Ngày vào</th>
              <th className="px-3 py-3" />
            </tr>
          </thead>
          <tbody>
            {students.length === 0 ? (
              <tr>
                <td colSpan={seeContact ? 8 : 7} className="px-3 py-6 text-center text-slate-500">
                  Chưa có học viên nào.
                </td>
              </tr>
            ) : (
              students.map((st) => (
                <tr key={st.id} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-mono text-xs text-slate-500">{st.code}</td>
                  <td className="px-3 py-3 font-semibold">
                    <button
                      type="button"
                      className="text-left text-[var(--brand-600)] hover:underline"
                      onClick={() => openViewing(st.id)}
                    >
                      {st.name}
                    </button>
                  </td>
                  {seeContact ? <td className="px-3 py-3 tabular-nums text-slate-600">{st.phone || "—"}</td> : null}
                  <td className="px-3 py-3 text-slate-600">{branchName.get(st.branchId) ?? "—"}</td>
                  <td className="px-3 py-3">{levelLabel(st.level)}</td>
                  <td className="px-3 py-3">
                    <Badge tone={COMPUTED_TONE[st.computedStatus] ?? "neutral"}>
                      {statusLabel.get(st.computedStatus) ?? st.computedStatus}
                    </Badge>
                  </td>
                  <td className="px-3 py-3 tabular-nums text-slate-500">{st.joinedDay}</td>
                  <td className="px-3 py-3 text-right">
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" type="button" onClick={() => openViewing(st.id)}>
                        Xem
                      </Button>
                      {canEdit ? (
                        <Button
                          variant="outline"
                          type="button"
                          onClick={() => { setCreating(false); setEditing(st); }}
                        >
                          Sửa
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {viewingId ? (
        <MaStudentDrawer
          key={viewingId}
          studentId={viewingId}
          role={role}
          onClose={closeViewing}
          onEdit={(st) => {
            closeViewing();
            setCreating(false);
            setEditing(st);
          }}
        />
      ) : null}
    </div>
  );
}

function StudentFormCard({
  branches,
  initial,
  defaultBranchId,
  busy,
  onCancel,
  onSubmit,
}: {
  branches: Branch[];
  initial: MaStudent | null;
  defaultBranchId: string;
  busy: boolean;
  onCancel: () => void;
  onSubmit: (payload: {
    name: string;
    phone: string;
    email: string;
    branchId: string;
    level: Level;
    status: MaStudentStatus;
    parentName: string;
    parentPhone: string;
    note: string;
  }) => Promise<void>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [phone, setPhone] = useState(initial?.phone ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [branchId, setBranchId] = useState(initial?.branchId || defaultBranchId);
  const [level, setLevel] = useState<Level>(initial?.level ?? "begin");
  const [status, setStatus] = useState<MaStudentStatus>(initial?.status ?? "active");
  const [parentName, setParentName] = useState(initial?.parentName ?? "");
  const [parentPhone, setParentPhone] = useState(initial?.parentPhone ?? "");
  const [note, setNote] = useState(initial?.note ?? "");
  const guard = useConfirmAction();

  return (
    <Card className="mt-4 p-4">
      <h2 className="font-semibold">{initial ? `Sửa học viên (${initial.code})` : "Thêm học viên mới"}</h2>
      <form
        className="mt-3 grid gap-3 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          guard.ask(
            {
              title: initial ? "Lưu thay đổi hồ sơ học viên?" : "Thêm học viên mới?",
              message: initial
                ? `${name.trim()} (${initial.code}) sẽ được cập nhật theo thông tin vừa nhập.`
                : `${name.trim()}${phone.trim() ? ` · ${phone.trim()}` : ""} sẽ được thêm vào danh sách học viên.`,
              confirmLabel: initial ? "Lưu thay đổi" : "Thêm học viên",
            },
            () => onSubmit({ name, phone, email, branchId, level, status, parentName, parentPhone, note }),
          );
        }}
      >
        <Field label="Họ tên *"><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Số điện thoại"><input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Field label="Email"><input className={inputClass} type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
        <Field label="Chi nhánh">
          <select className={inputClass} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            <option value="">—</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
        <Field label="Level">
          <select className={inputClass} value={level} onChange={(e) => setLevel(e.target.value as Level)}>
            <option value="begin">Begin</option>
            <option value="inter">Inter</option>
            <option value="advance">Advance</option>
          </select>
        </Field>
        <Field label="Trạng thái">
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as MaStudentStatus)}>
            {FORM_STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </Field>
        <Field label="Phụ huynh"><input className={inputClass} value={parentName} onChange={(e) => setParentName(e.target.value)} /></Field>
        <Field label="SĐT phụ huynh"><input className={inputClass} value={parentPhone} onChange={(e) => setParentPhone(e.target.value)} /></Field>
        <div className="md:col-span-3">
          <Field label="Ghi chú"><input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
        <div className="flex items-end justify-end gap-2">
          <Button variant="outline" type="button" onClick={onCancel}>Hủy</Button>
          <Button type="submit" disabled={busy || !name.trim()}>Lưu</Button>
        </div>
      </form>
      {guard.dialog}
    </Card>
  );
}
