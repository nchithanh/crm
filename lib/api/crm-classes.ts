import { crmFetch } from "@/lib/api/crm-client";
import { mapMaClass } from "@/lib/api/crm-courses";
import type { ClassStatus, StudioClass } from "@/types";

type ApiClass = Parameters<typeof mapMaClass>[0];

export async function fetchMaClasses(opts?: {
  branchId?: string;
  courseId?: string;
  teacherId?: string;
  roomId?: string;
  status?: ClassStatus;
  from?: string;
  to?: string;
}): Promise<StudioClass[]> {
  const q = new URLSearchParams();
  if (opts?.branchId && opts.branchId !== "all") q.set("branch_id", opts.branchId);
  if (opts?.courseId && opts.courseId !== "all") q.set("course_id", opts.courseId);
  if (opts?.teacherId && opts.teacherId !== "all") q.set("teacher_id", opts.teacherId);
  if (opts?.roomId && opts.roomId !== "all") q.set("room_id", opts.roomId);
  if (opts?.status) q.set("status", opts.status);
  if (opts?.from) q.set("from", opts.from);
  if (opts?.to) q.set("to", opts.to);
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiClass[] }>(`/classes${qs ? `?${qs}` : ""}`);
  return (res.data ?? []).map(mapMaClass);
}

export async function fetchMaClass(id: string): Promise<StudioClass> {
  const res = await crmFetch<{ data: ApiClass }>(`/classes/${id}`);
  return mapMaClass(res.data);
}

export async function apiUpdateClass(
  id: string,
  patch: {
    name?: string;
    day?: string;
    start?: string;
    end?: string;
    teacherId?: string;
    roomId?: string;
    status?: ClassStatus;
    capacity?: number;
    note?: string;
  },
): Promise<StudioClass> {
  const body: Record<string, unknown> = {};
  if (patch.name !== undefined) body.name = patch.name;
  if (patch.day !== undefined) body.day = patch.day;
  if (patch.start !== undefined) body.start = patch.start;
  if (patch.end !== undefined) body.end = patch.end;
  if (patch.teacherId !== undefined) body.teacher_id = Number(patch.teacherId) || 0;
  if (patch.roomId !== undefined) body.room_id = Number(patch.roomId) || 0;
  if (patch.status !== undefined) body.status = patch.status;
  if (patch.capacity !== undefined) body.capacity = Math.max(0, Number(patch.capacity) || 0);
  if (patch.note !== undefined) body.note = patch.note;

  const res = await crmFetch<{ data: ApiClass }>(`/classes/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapMaClass(res.data);
}

export async function apiDeleteClass(id: string): Promise<void> {
  await crmFetch(`/classes/${id}`, { method: "DELETE" });
}
