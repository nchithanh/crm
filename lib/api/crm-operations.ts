import { crmFetch } from "@/lib/api/crm-client";
import type { AttendStatus, Hold, RoomBooking } from "@/types";

type HoldStatus = Hold["status"];

/* ───────── Điểm danh tay (theo buổi) ───────── */

export type MaAttendanceRow = {
  studentId: string;
  name: string;
  /** null khi vai trò không được xem SĐT (giáo viên). */
  phone: string | null;
  studentStatus: string;
  subscriptionId: string;
  remainingSessions: number;
  status: AttendStatus | null;
  waived: boolean;
  onHold: boolean;
};

export type MaRoster = {
  classId: string;
  courseId: string;
  day: string;
  cancelled: boolean;
  students: MaAttendanceRow[];
};

type ApiRosterRow = {
  student_id: number;
  name: string;
  phone: string | null;
  student_status: string;
  subscription_id: number | null;
  remaining_sessions: number;
  status: AttendStatus | null;
  waived: boolean;
  on_hold: boolean;
};

type ApiRoster = {
  class: {
    id: number;
    course_id: number;
    day: string;
    status: string;
  };
  students: ApiRosterRow[];
};

export async function fetchMaRoster(classId: string): Promise<MaRoster> {
  const res = await crmFetch<{ data: ApiRoster }>(`/classes/${classId}/attendance`);
  const d = res.data;
  return {
    classId: String(d.class.id),
    courseId: String(d.class.course_id),
    day: d.class.day,
    cancelled: d.class.status === "cancelled",
    students: (d.students ?? []).map((r) => ({
      studentId: String(r.student_id),
      name: r.name,
      phone: r.phone,
      studentStatus: r.student_status,
      subscriptionId: r.subscription_id ? String(r.subscription_id) : "",
      remainingSessions: r.remaining_sessions ?? 0,
      status: r.status,
      waived: Boolean(r.waived),
      onHold: Boolean(r.on_hold),
    })),
  };
}

export async function apiMarkAttendance(classId: string, studentId: string, status: AttendStatus): Promise<void> {
  await crmFetch(`/classes/${classId}/attendance/${studentId}`, {
    method: "PUT",
    body: JSON.stringify({ status }),
  });
}

export async function apiClearAttendance(classId: string, studentId: string): Promise<void> {
  await crmFetch(`/classes/${classId}/attendance/${studentId}`, { method: "DELETE" });
}

/* ───────── Bảo lưu ───────── */

export type MaHold = Hold & {
  studentName: string;
  studentStatus: string;
  remainingSessions: number;
  courseId: string;
  courseName: string;
  packName: string;
  packMonths: number;
  hasHoldPackage: boolean;
  skippedSessions: number;
};

type ApiHold = {
  id: number;
  student_id: number;
  from_day: string;
  to_day: string;
  reason: string;
  status: HoldStatus;
  credits: number;
  needs_package: boolean;
  decided_by: number;
  decided_day: string | null;
  reject_reason: string;
  student_name: string;
  student_status: string;
  remaining_sessions: number;
  course_id: number;
  course_name: string;
  pack_name: string;
  pack_months: number;
  has_hold_package: boolean;
  skipped_sessions: number;
};

function mapHold(r: ApiHold): MaHold {
  return {
    id: String(r.id),
    studentId: String(r.student_id),
    fromDay: r.from_day,
    toDay: r.to_day,
    reason: r.reason,
    status: r.status,
    credits: r.credits,
    needsPackage: Boolean(r.needs_package),
    approverId: r.decided_by > 0 ? String(r.decided_by) : undefined,
    rejectReason: r.reject_reason || undefined,
    decidedDay: r.decided_day ?? undefined,
    studentName: r.student_name,
    studentStatus: r.student_status,
    remainingSessions: r.remaining_sessions,
    courseId: r.course_id > 0 ? String(r.course_id) : "",
    courseName: r.course_name,
    packName: r.pack_name,
    packMonths: r.pack_months,
    hasHoldPackage: Boolean(r.has_hold_package),
    skippedSessions: r.skipped_sessions,
  };
}

export async function fetchMaHolds(opts?: { status?: HoldStatus | "all" }): Promise<MaHold[]> {
  const q = new URLSearchParams();
  if (opts?.status && opts.status !== "all") q.set("status", opts.status);
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiHold[] }>(`/holds${qs ? `?${qs}` : ""}`);
  return (res.data ?? []).map(mapHold);
}

export async function apiRequestHold(input: {
  studentId: string;
  fromDay: string;
  toDay: string;
  reason: string;
}): Promise<MaHold> {
  const res = await crmFetch<{ data: ApiHold }>("/holds", {
    method: "POST",
    body: JSON.stringify({
      student_id: Number(input.studentId) || 0,
      from_day: input.fromDay,
      to_day: input.toDay,
      reason: input.reason.trim(),
    }),
  });
  return mapHold(res.data);
}

export async function apiDecideHold(
  id: string,
  action: "approve" | "reject" | "end",
  rejectReason = "",
): Promise<MaHold> {
  const body = action === "reject" ? JSON.stringify({ reject_reason: rejectReason.trim() }) : undefined;
  const res = await crmFetch<{ data: ApiHold }>(`/holds/${id}/${action}`, {
    method: "POST",
    body,
  });
  return mapHold(res.data);
}

/* ───────── Đặt phòng thuê ───────── */

export type MaRoomBooking = RoomBooking & {
  roomName: string;
  note: string;
};

type ApiRoomBooking = {
  id: number;
  room_id: number;
  room_name: string;
  renter: string;
  phone: string;
  day: string;
  start: string;
  end: string;
  fee: number;
  status: RoomBooking["status"];
  note: string;
};

function mapRoomBooking(r: ApiRoomBooking): MaRoomBooking {
  return {
    id: String(r.id),
    roomId: String(r.room_id),
    roomName: r.room_name,
    renter: r.renter,
    phone: r.phone || "",
    day: r.day,
    start: r.start,
    end: r.end,
    fee: r.fee ?? 0,
    status: r.status,
    note: r.note || "",
  };
}

export async function fetchMaRoomBookings(opts?: {
  roomId?: string;
  status?: RoomBooking["status"];
  from?: string;
  to?: string;
}): Promise<MaRoomBooking[]> {
  const q = new URLSearchParams();
  if (opts?.roomId && opts.roomId !== "all") q.set("room_id", opts.roomId);
  if (opts?.status) q.set("status", opts.status);
  if (opts?.from) q.set("from", opts.from);
  if (opts?.to) q.set("to", opts.to);
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiRoomBooking[] }>(`/room-bookings${qs ? `?${qs}` : ""}`);
  return (res.data ?? []).map(mapRoomBooking);
}

export async function apiCreateRoomBooking(input: {
  roomId: string;
  renter: string;
  phone: string;
  day: string;
  start: string;
  end: string;
  fee: number;
  note: string;
}): Promise<MaRoomBooking> {
  const res = await crmFetch<{ data: ApiRoomBooking }>("/room-bookings", {
    method: "POST",
    body: JSON.stringify({
      room_id: Number(input.roomId) || 0,
      renter: input.renter.trim(),
      phone: input.phone.trim(),
      day: input.day,
      start: input.start,
      end: input.end,
      fee: Math.max(0, Math.trunc(Number(input.fee) || 0)),
      note: input.note.trim() || null,
    }),
  });
  return mapRoomBooking(res.data);
}

export async function apiUpdateRoomBookingStatus(id: string, status: "done" | "cancelled"): Promise<MaRoomBooking> {
  const res = await crmFetch<{ data: ApiRoomBooking }>(`/room-bookings/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return mapRoomBooking(res.data);
}
