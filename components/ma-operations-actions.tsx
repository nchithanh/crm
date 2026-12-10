"use client";

import { useEffect, useState } from "react";
import { Plus, X } from "lucide-react";
import { useConfirmAction } from "@/components/confirm-action";
import { Button, Card, ctaOutline, inputClass } from "@/components/ui";
import { apiRequestHold, apiCreateRoomBooking, apiUpdateRoomBookingStatus } from "@/lib/api/crm-operations";
import { fetchMaRooms, type MaRoom } from "@/lib/api/crm-rooms";
import { fetchMaStudents, type MaStudent } from "@/lib/api/crm-students";
import { useStudioBranch } from "@/stores/branch-store";

/** Modal xin bảo lưu (chỉ MA; boss/owner/reception). `presetStudentId` khóa sẵn học viên (dùng từ drawer học viên). */
export function MaHoldRequestModal({
  onClose,
  onCreated,
  presetStudentId,
}: {
  onClose: () => void;
  onCreated: () => void;
  presetStudentId?: string;
}) {
  const [students, setStudents] = useState<MaStudent[]>([]);
  const [studentId, setStudentId] = useState(presetStudentId ?? "");
  const [fromDay, setFromDay] = useState("");
  const [toDay, setToDay] = useState("");
  const [reason, setReason] = useState("");
  const confirm = useConfirmAction();

  useEffect(() => {
    if (presetStudentId) return;
    void fetchMaStudents().then(setStudents).catch(() => setStudents([]));
  }, [presetStudentId]);

  /** Lỗi API throw vào popup xác nhận, popup giữ nguyên để sửa. */
  const save = async () => {
    await apiRequestHold({ studentId, fromDay, toDay, reason });
    onClose();
    onCreated();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const who = presetStudentId ? "" : (students.find((st) => st.id === studentId)?.name ?? "");
    confirm.ask(
      {
        title: "Gửi yêu cầu bảo lưu?",
        message: `${who ? `${who}: ` : ""}bảo lưu từ ${fromDay} đến ${toDay}. Yêu cầu cần được duyệt trước khi có hiệu lực.`,
        confirmLabel: "Gửi yêu cầu",
      },
      save,
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Xin bảo lưu</h2>
          <button type="button" aria-label="Đóng" onClick={onClose} className="text-slate-500">
            <X size={18} />
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {presetStudentId ? null : (
            <select className={inputClass} required value={studentId} onChange={(e) => setStudentId(e.target.value)}>
              <option value="">Chọn học viên</option>
              {students.map((s) => (
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          )}
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-slate-600">
              Từ ngày
              <input type="date" required className={`${inputClass} mt-1`} value={fromDay} onChange={(e) => setFromDay(e.target.value)} />
            </label>
            <label className="text-sm text-slate-600">
              Đến ngày
              <input type="date" required className={`${inputClass} mt-1`} value={toDay} onChange={(e) => setToDay(e.target.value)} />
            </label>
          </div>
          <textarea className={inputClass} required rows={3} placeholder="Lý do" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Hủy</Button>
          <Button type="submit" disabled={!studentId}>Gửi yêu cầu</Button>
        </div>
      </form>
      {confirm.dialog}
    </div>
  );
}

/** Nút xin bảo lưu (chỉ MA; boss/owner/reception). */
export function MaHoldRequestButton({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setOpen(true)} className="min-h-11">
        <Plus size={16} className="mr-1 inline" /> Xin bảo lưu
      </Button>
      {open ? <MaHoldRequestModal onClose={() => setOpen(false)} onCreated={onCreated} /> : null}
    </>
  );
}

/** Nút + modal tạo lịch đặt phòng thuê (chỉ MA; boss/owner/reception). */
export function MaRoomBookingCreate({ onCreated }: { onCreated: () => void }) {
  const { branchId } = useStudioBranch();
  const [open, setOpen] = useState(false);
  const [rooms, setRooms] = useState<MaRoom[]>([]);
  const [roomId, setRoomId] = useState("");
  const [renter, setRenter] = useState("");
  const [phone, setPhone] = useState("");
  const [day, setDay] = useState("");
  const [start, setStart] = useState("18:00");
  const [end, setEnd] = useState("20:00");
  const [fee, setFee] = useState("");
  const [note, setNote] = useState("");
  const confirm = useConfirmAction();

  useEffect(() => {
    if (!open) return;
    void fetchMaRooms({ branchId }).then(setRooms).catch(() => setRooms([]));
  }, [open, branchId]);

  const save = async () => {
    await apiCreateRoomBooking({
      roomId,
      renter,
      phone,
      day,
      start,
      end,
      fee: Number(fee) || 0,
      note,
    });
    setOpen(false);
    setRenter("");
    setPhone("");
    setFee("");
    setNote("");
    onCreated();
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const roomName = rooms.find((r) => r.id === roomId)?.name ?? "";
    confirm.ask(
      {
        title: "Xác nhận đặt phòng?",
        message: `${roomName} · ${renter} · ${day} ${start}–${end}${Number(fee) ? ` · phí ${Number(fee).toLocaleString("vi-VN")}đ` : ""}.`,
        confirmLabel: "Đặt phòng",
      },
      save,
    );
  };

  return (
    <>
      <Button onClick={() => setOpen(true)} className="min-h-11">
        <Plus size={16} className="mr-1 inline" /> Đặt phòng
      </Button>
      {open ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <form onSubmit={submit} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Đặt phòng thuê</h2>
              <button type="button" aria-label="Đóng" onClick={() => setOpen(false)} className="text-slate-500">
                <X size={18} />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              <select className={inputClass} required value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                <option value="">Chọn phòng</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
              <input className={inputClass} required placeholder="Người thuê" value={renter} onChange={(e) => setRenter(e.target.value)} />
              <input className={inputClass} placeholder="Số điện thoại" value={phone} onChange={(e) => setPhone(e.target.value)} />
              <input type="date" required className={inputClass} value={day} onChange={(e) => setDay(e.target.value)} />
              <div className="grid grid-cols-2 gap-3">
                <label className="text-sm text-slate-600">
                  Bắt đầu
                  <input type="time" required className={`${inputClass} mt-1`} value={start} onChange={(e) => setStart(e.target.value)} />
                </label>
                <label className="text-sm text-slate-600">
                  Kết thúc
                  <input type="time" required className={`${inputClass} mt-1`} value={end} onChange={(e) => setEnd(e.target.value)} />
                </label>
              </div>
              <input type="number" min={0} className={inputClass} placeholder="Phí thuê (đ)" value={fee} onChange={(e) => setFee(e.target.value)} />
              <input className={inputClass} placeholder="Ghi chú" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
              <Button type="submit" disabled={!roomId}>Đặt phòng</Button>
            </div>
          </form>
          {confirm.dialog}
        </div>
      ) : null}
    </>
  );
}

/** Hoàn tất / hủy một lịch đặt đang `booked` (chỉ MA). Mọi đổi trạng thái đều hỏi xác nhận. */
export function MaRoomBookingStatusActions({ id, onChanged }: { id: string; onChanged: () => void }) {
  const confirm = useConfirmAction();
  const change = async (status: "done" | "cancelled") => {
    await apiUpdateRoomBookingStatus(id, status);
    onChanged();
  };
  return (
    <Card className="flex flex-wrap items-center gap-2 p-3">
      <button
        type="button"
        className={ctaOutline}
        onClick={() =>
          confirm.ask(
            { title: "Đánh dấu lịch đặt đã xong?", message: "Lịch chuyển sang Hoàn tất.", confirmLabel: "Đã xong" },
            () => change("done"),
          )
        }
      >
        Đã xong
      </button>
      <button
        type="button"
        className={ctaOutline}
        onClick={() =>
          confirm.ask(
            { title: "Hủy lịch đặt phòng?", message: "Lịch sẽ chuyển sang Đã hủy và không còn giữ phòng.", confirmLabel: "Hủy lịch", tone: "danger" },
            () => change("cancelled"),
          )
        }
      >
        Hủy lịch
      </button>
      {confirm.dialog}
    </Card>
  );
}
