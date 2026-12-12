import { crmFetch } from "@/lib/api/crm-client";
import type { Level, TeacherStatus, User } from "@/types";

type ApiTeacher = {
  id: number;
  name: string;
  username: string;
  phone: string;
  avatar_color: string;
  role: string;
  status: string;
  branch_id: number;
  branch_ids?: number[];
  styles: string[];
  levels: string[];
  teacher_status: string;
  note: string;
};

/** API dùng `active | on_leave | inactive`, FE hiển thị `active | paused | left`. */
function apiToFeStatus(s: string): TeacherStatus {
  if (s === "on_leave") return "paused";
  if (s === "inactive") return "left";
  return "active";
}

function feToApiStatus(s?: TeacherStatus): "active" | "on_leave" | "inactive" {
  if (s === "paused") return "on_leave";
  if (s === "left") return "inactive";
  return "active";
}

function mapLevel(l: string): Level | null {
  return l === "begin" || l === "inter" || l === "advance" ? l : null;
}

function mapBranchIds(t: ApiTeacher): string[] {
  const fromArr = Array.isArray(t.branch_ids)
    ? t.branch_ids.map((id) => Number(id)).filter((id) => id > 0).map(String)
    : [];
  if (fromArr.length > 0) return [...new Set(fromArr)];
  return t.branch_id > 0 ? [String(t.branch_id)] : [];
}

export function mapMaTeacher(t: ApiTeacher): User {
  const branchIds = mapBranchIds(t);
  return {
    id: String(t.id),
    name: t.name,
    email: t.username,
    phone: t.phone || "",
    role: "teacher",
    pin: "",
    avatarColor: t.avatar_color || "#5d5cc4",
    branchId: t.branch_id > 0 ? String(t.branch_id) : branchIds[0],
    branchIds,
    styles: Array.isArray(t.styles) ? t.styles : [],
    levels: (Array.isArray(t.levels) ? t.levels : []).map(mapLevel).filter((x): x is Level => x !== null),
    teacherStatus: apiToFeStatus(t.teacher_status),
    note: t.note || "",
  };
}

export async function fetchMaTeachers(opts?: {
  branchId?: string;
  teacherStatus?: TeacherStatus;
  includeInactive?: boolean;
}): Promise<User[]> {
  const q = new URLSearchParams();
  if (opts?.branchId && opts.branchId !== "all") q.set("branch_id", opts.branchId);
  if (opts?.teacherStatus) q.set("teacher_status", feToApiStatus(opts.teacherStatus));
  if (opts?.includeInactive) q.set("all", "1");
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiTeacher[] }>(`/teachers${qs ? `?${qs}` : ""}`);
  return (res.data ?? []).map(mapMaTeacher);
}

export async function apiCreateTeacher(input: {
  name: string;
  username: string;
  password: string;
  phone: string;
  branchId: string;
  branchIds: string[];
  styles: string[];
  levels: Level[];
  teacherStatus?: TeacherStatus;
  note?: string;
}): Promise<User> {
  const branchIds = input.branchIds.map((id) => Number(id)).filter((id) => id > 0);
  const primary = Number(input.branchId) || branchIds[0] || 0;
  const res = await crmFetch<{ data: ApiTeacher }>("/teachers", {
    method: "POST",
    body: JSON.stringify({
      name: input.name.trim(),
      username: input.username.trim(),
      password: input.password,
      phone: input.phone.trim(),
      branch_id: primary,
      branch_ids: branchIds,
      styles: input.styles,
      levels: input.levels,
      teacher_status: feToApiStatus(input.teacherStatus),
      note: (input.note ?? "").trim(),
    }),
  });
  return mapMaTeacher(res.data);
}

export async function apiUpdateTeacher(input: {
  id: string;
  name: string;
  phone: string;
  branchId: string;
  branchIds: string[];
  styles: string[];
  levels: Level[];
  teacherStatus: TeacherStatus;
  note?: string;
}): Promise<User> {
  const branchIds = input.branchIds.map((id) => Number(id)).filter((id) => id > 0);
  const primary = Number(input.branchId) || branchIds[0] || 0;
  const res = await crmFetch<{ data: ApiTeacher }>(`/teachers/${input.id}`, {
    method: "PATCH",
    body: JSON.stringify({
      name: input.name.trim(),
      phone: input.phone.trim(),
      branch_id: primary,
      branch_ids: branchIds,
      styles: input.styles,
      levels: input.levels,
      teacher_status: feToApiStatus(input.teacherStatus),
      note: (input.note ?? "").trim(),
    }),
  });
  return mapMaTeacher(res.data);
}
