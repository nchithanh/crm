import { crmFetch } from "@/lib/api/crm-client";
import type { Level } from "@/types";

export type MaStudentStatus = "active" | "hold" | "paused" | "trial" | "inactive";

/** Trạng thái hiển thị: tính từ backend (view `v_student_states`). */
export type MaStudentComputedStatus =
  | "active"
  | "hold"
  | "expired"
  | "no_package"
  | "paused"
  | "trial"
  | "inactive";

export type MaStudent = {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  birthDay: string;
  branchId: string;
  level: Level;
  status: MaStudentStatus;
  /** Trạng thái tính toán (không lưu cứng). */
  computedStatus: MaStudentComputedStatus;
  /** Tổng buổi còn lại trong các gói đang dùng được. */
  activeRemainingSessions: number;
  parentName: string;
  parentPhone: string;
  joinedDay: string;
  note: string;
};

type ApiStudent = {
  id: number;
  code: string;
  name: string;
  phone: string;
  email: string;
  birth_day: string | null;
  branch_id: number;
  level: string;
  status: string;
  computed_status?: string;
  active_remaining_sessions?: number;
  parent_name: string;
  parent_phone: string;
  joined_day: string | null;
  note: string;
};

const COMPUTED: MaStudentComputedStatus[] = ["active", "hold", "expired", "no_package", "paused", "trial", "inactive"];

function toComputedStatus(v: string | undefined, fallback: MaStudentStatus): MaStudentComputedStatus {
  return COMPUTED.includes(v as MaStudentComputedStatus) ? (v as MaStudentComputedStatus) : (fallback === "hold" ? "hold" : "active");
}

export function mapMaStudent(r: ApiStudent): MaStudent {
  const level: Level = r.level === "inter" || r.level === "advance" ? r.level : "begin";
  const status: MaStudentStatus =
    r.status === "hold" || r.status === "paused" || r.status === "trial" || r.status === "inactive"
      ? r.status
      : "active";
  return {
    id: String(r.id),
    code: r.code,
    name: r.name,
    phone: r.phone || "",
    email: r.email || "",
    birthDay: r.birth_day ?? "",
    branchId: r.branch_id > 0 ? String(r.branch_id) : "",
    level,
    status,
    computedStatus: toComputedStatus(r.computed_status, status),
    activeRemainingSessions: Number(r.active_remaining_sessions ?? 0),
    parentName: r.parent_name || "",
    parentPhone: r.parent_phone || "",
    joinedDay: r.joined_day ?? "",
    note: r.note || "",
  };
}

export async function fetchMaStudents(opts?: {
  branchId?: string;
  status?: string;
  q?: string;
}): Promise<MaStudent[]> {
  const q = new URLSearchParams();
  if (opts?.branchId && opts.branchId !== "all") q.set("branch_id", opts.branchId);
  if (opts?.status && opts.status !== "all") q.set("status", opts.status);
  if (opts?.q?.trim()) q.set("q", opts.q.trim());
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiStudent[] }>(`/students${qs ? `?${qs}` : ""}`);
  return (res.data ?? []).map(mapMaStudent);
}

export async function apiCreateStudent(input: {
  name: string;
  phone: string;
  email: string;
  branchId: string;
  level: Level;
  status: MaStudentStatus;
  parentName: string;
  parentPhone: string;
  note: string;
}): Promise<MaStudent> {
  const res = await crmFetch<{ data: ApiStudent }>("/students", {
    method: "POST",
    body: JSON.stringify({
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: input.email.trim() || null,
      branch_id: Number(input.branchId) || 0,
      level: input.level,
      status: input.status,
      parent_name: input.parentName.trim(),
      parent_phone: input.parentPhone.trim(),
      note: input.note.trim() || null,
    }),
  });
  return mapMaStudent(res.data);
}

export async function apiUpdateStudent(
  id: string,
  input: Partial<{
    name: string;
    phone: string;
    email: string;
    branchId: string;
    level: Level;
    status: MaStudentStatus;
    parentName: string;
    parentPhone: string;
    note: string;
  }>,
): Promise<MaStudent> {
  const body: Record<string, unknown> = {};
  if (input.name !== undefined) body.name = input.name.trim();
  if (input.phone !== undefined) body.phone = input.phone.trim();
  if (input.email !== undefined) body.email = input.email.trim() || null;
  if (input.branchId !== undefined) body.branch_id = Number(input.branchId) || 0;
  if (input.level !== undefined) body.level = input.level;
  if (input.status !== undefined) body.status = input.status;
  if (input.parentName !== undefined) body.parent_name = input.parentName.trim();
  if (input.parentPhone !== undefined) body.parent_phone = input.parentPhone.trim();
  if (input.note !== undefined) body.note = input.note.trim() || null;

  const res = await crmFetch<{ data: ApiStudent }>(`/students/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapMaStudent(res.data);
}

/* ───────── Chi tiết học viên (drawer MA) ───────── */

export type MaStudentSubscription = {
  id: string;
  courseId: string;
  skuName: string;
  day: string;
  endDay: string;
  sessions: number;
  remainingSessions: number;
  finalPrice: number;
  status: string;
};

type ApiStudentSubscription = {
  id: number;
  course_id: number;
  sku: { id: number; code: string; name: string } | null;
  day: string | null;
  end_day: string | null;
  sessions: number;
  remaining_sessions: number;
  final_price: number;
  status: string;
};

/** `GET /students/{id}` — hồ sơ + gói học (teacher không có gói). */
export async function fetchMaStudentDetail(
  id: string,
): Promise<{ student: MaStudent; subscriptions: MaStudentSubscription[] }> {
  const res = await crmFetch<{ data: ApiStudent & { subscriptions?: ApiStudentSubscription[] } }>(
    `/students/${id}`,
  );
  const subscriptions = (res.data.subscriptions ?? []).map((s) => ({
    id: String(s.id),
    courseId: s.course_id > 0 ? String(s.course_id) : "",
    skuName: s.sku?.name ?? "—",
    day: s.day ?? "",
    endDay: s.end_day ?? "",
    sessions: s.sessions,
    remainingSessions: s.remaining_sessions,
    finalPrice: s.final_price,
    status: s.status,
  }));
  return { student: mapMaStudent(res.data), subscriptions };
}
