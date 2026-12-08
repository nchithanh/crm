import { crmFetch } from "@/lib/api/crm-client";
import {
  type ClassShoot,
  type ShootBranch,
  type ShootMonth,
  type ShootStatus,
} from "@/lib/shoot-schedule-data";
import type { ShootInput } from "@/lib/shoot-schedule-store";

/** Mã cơ sở trên API (khớp `branches.code` của tenant MA). */
export const SHOOT_BRANCH_CODE: Record<ShootBranch, string> = {
  "Quận 10": "q10",
  "Phú Nhuận": "phu-nhuan",
  "Quận 3": "q3",
};

const CODE_TO_BRANCH = Object.fromEntries(
  Object.entries(SHOOT_BRANCH_CODE).map(([name, code]) => [code, name]),
) as Record<string, ShootBranch>;

type ApiShoot = {
  id: number;
  month: number;
  stt: number | null;
  teacher: string;
  class_name: string;
  course_id: number | null;
  course_code: string | null;
  course_name: string | null;
  date: string | null;
  time: string | null;
  branch_id: number | null;
  branch_code: string | null;
  status: ShootStatus;
  clip_url: string | null;
  song: string | null;
  music: string | null;
};

export function mapMaShoot(r: ApiShoot): ClassShoot {
  return {
    id: String(r.id),
    month: r.month as ShootMonth,
    stt: r.stt ?? undefined,
    teacher: r.teacher,
    className: r.class_name,
    courseId: r.course_id != null && r.course_id > 0 ? String(r.course_id) : undefined,
    courseCode: r.course_code ?? undefined,
    courseName: r.course_name ?? undefined,
    date: r.date ?? undefined,
    time: r.time ?? undefined,
    branch: r.branch_code ? CODE_TO_BRANCH[r.branch_code] : undefined,
    status: r.status,
    clipUrl: r.clip_url ?? undefined,
    song: r.song ?? undefined,
    music: r.music ?? undefined,
  };
}

/** Toàn bộ lịch quay của tenant (lọc theo tháng ở FE, khớp bản Dexie). */
export async function fetchMaShoots(): Promise<ClassShoot[]> {
  const res = await crmFetch<{ data: ApiShoot[] }>("/shoot-schedules");
  return (res.data ?? []).map(mapMaShoot);
}

/** Body khớp quy tắc `saveShoot`: không ngày → unscheduled, không giờ; có ngày → planned nếu đang unscheduled. */
function shootBody(input: ShootInput, fallbackMonth: ShootMonth) {
  const date = input.date || null;
  const courseRaw = input.courseId;
  const courseId =
    courseRaw === null || courseRaw === undefined || String(courseRaw).trim() === ""
      ? null
      : Number(courseRaw);
  return {
    month: fallbackMonth,
    teacher: input.teacher.trim(),
    class_name: input.className.trim(),
    course_id: courseId != null && Number.isFinite(courseId) && courseId > 0 ? courseId : null,
    date,
    time: date ? input.time || null : null,
    branch_code: input.branch ? SHOOT_BRANCH_CODE[input.branch] : null,
    status: date ? (input.status === "unscheduled" ? "planned" : input.status) : "unscheduled",
    clip_url: input.clipUrl?.trim() || null,
    song: input.song?.trim() || null,
    music: input.music?.trim() || null,
  };
}

export async function apiSaveShoot(id: string | null, input: ShootInput, fallbackMonth: ShootMonth): Promise<ClassShoot> {
  const payload = JSON.stringify(shootBody(input, fallbackMonth));
  const res = id
    ? await crmFetch<{ data: ApiShoot }>(`/shoot-schedules/${id}`, { method: "PATCH", body: payload })
    : await crmFetch<{ data: ApiShoot }>("/shoot-schedules", { method: "POST", body: payload });
  return mapMaShoot(res.data);
}

/** Đổi nhanh trạng thái. Chưa xếp ngày → bỏ ngày/giờ (khớp `setShootStatus`). */
export async function apiSetShootStatus(id: string, status: ShootStatus): Promise<ClassShoot> {
  const body = status === "unscheduled" ? { status, date: null } : { status };
  const res = await crmFetch<{ data: ApiShoot }>(`/shoot-schedules/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapMaShoot(res.data);
}

export async function apiDeleteShoot(id: string): Promise<void> {
  await crmFetch(`/shoot-schedules/${id}`, { method: "DELETE" });
}
