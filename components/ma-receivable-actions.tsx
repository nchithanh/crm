"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { Button, Card, ctaOutline, inputClass } from "@/components/ui";
import {
  apiCreateInstallment,
  apiVoidInstallment,
} from "@/lib/api/crm-finance";
import { fetchMaStudents, type MaStudent } from "@/lib/api/crm-students";
import { useStudioBranch } from "@/stores/branch-store";

/** Nút + modal tạo khoản phải thu lẻ (chỉ chế độ MA, đi kèm trang Công nợ). */
export function MaReceivableCreate({ onCreated }: { onCreated: () => void }) {
  const { branchId } = useStudioBranch();
  const [open, setOpen] = useState(false);
  const [students, setStudents] = useState<MaStudent[]>([]);
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    void fetchMaStudents().then(setStudents).catch(() => setStudents([]));
  }, [open]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const chosen = students.find((s) => s.id === studentId);
      await apiCreateInstallment({
        studentId: studentId || undefined,
        studentName: chosen?.name || studentName,
        branchId: branchId === "all" ? undefined : branchId,
        title,
        amount: Math.trunc(Number(amount) || 0),
        dueDate: dueDate || undefined,
        note,
      });
      setOpen(false);
      setStudentId("");
      setStudentName("");
      setTitle("");
      setAmount("");
      setDueDate("");
      setNote("");
      onCreated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Không tạo được khoản phải thu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus className="mr-1.5 h-4 w-4" /> Tạo khoản thu lẻ
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <Card className="w-full max-w-md p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Tạo khoản phải thu lẻ</h2>
              <button type="button" onClick={() => setOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Học viên</label>
                <select value={studentId} onChange={(e) => setStudentId(e.target.value)} className={inputClass}>
                  <option value="">-- Nhập tên thủ công --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} · {s.name}
                    </option>
                  ))}
                </select>
              </div>
              {!studentId ? (
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Tên học viên</label>
                  <input type="text" value={studentName} onChange={(e) => setStudentName(e.target.value)} className={inputClass} required />
                </div>
              ) : null}
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Nội dung khoản thu</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Đồng phục / Phí thi cấp độ"
                  className={inputClass}
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Số tiền (VND)</label>
                  <input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} className={inputClass} required />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">Hạn thu</label>
                  <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className={inputClass} />
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">Ghi chú</label>
                <input type="text" value={note} onChange={(e) => setNote(e.target.value)} className={inputClass} />
              </div>
              {error ? <p className="text-xs font-medium text-rose-600">{error}</p> : null}
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className={ctaOutline}>
                  Đóng
                </button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Đang lưu..." : "Tạo khoản thu"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      ) : null}
    </>
  );
}

/** Hủy khoản chưa thu (chỉ MA, khi chưa có phiếu thu). */
export function MaVoidInstallmentButton({ id, paid, onVoided }: { id: string; paid: number; onVoided: () => void }) {
  const [busy, setBusy] = useState(false);
  if (paid > 0) return null;
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await apiVoidInstallment(id);
          onVoided();
        } finally {
          setBusy(false);
        }
      }}
      className="ml-2 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50"
    >
      Hủy
    </button>
  );
}
