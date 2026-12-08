import { db } from "@/lib/db";
import {
  CLASS_SHOOTS_SEED,
  SHOOT_YEAR,
  type ClassShoot,
  type ShootBranch,
  type ShootMonth,
  type ShootStatus,
} from "@/lib/shoot-schedule-data";

/** Đã seed dữ liệu Excel một lần cho DB hiện tại (không seed lại khi user xóa hết). */
const SEED_KEY = "shootSchedule:seed:v1";

export type ShootInput = {
  teacher: string;
  className: string;
  /** MA: id khóa CRM; null/"" = bỏ gắn. Demo có thể bỏ qua. */
  courseId?: string | null;
  date?: string;
  time?: string;
  branch?: ShootBranch;
  status: ShootStatus;
  clipUrl?: string;
  song?: string;
  music?: string;
};

export function monthOfDate(date: string): ShootMonth {
  return Number(date.slice(5, 7)) as ShootMonth;
}

/** Ngày hợp lệ cho lịch quay: năm 2026, tháng 09–12. */
export function isValidShootDate(date: string) {
  if (!date.startsWith(`${SHOOT_YEAR}-`)) return false;
  const m = monthOfDate(date);
  return m >= 9 && m <= 12;
}

function newShootId() {
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function ensureShootSeed() {
  const done = await db.meta.get(SEED_KEY);
  if (done?.value === "1") return;
  await db.transaction("rw", db.shootSchedules, db.meta, async () => {
    const count = await db.shootSchedules.count();
    if (count === 0) await db.shootSchedules.bulkPut(CLASS_SHOOTS_SEED);
    await db.meta.put({ key: SEED_KEY, value: "1" });
  });
}

/**
 * Thêm mới (id = null) hoặc sửa. Có ngày → trạng thái `unscheduled` tự đổi thành `planned`.
 * Không ngày → luôn `unscheduled`. `fallbackMonth` dùng khi chưa có ngày.
 */
export async function saveShoot(id: string | null, input: ShootInput, fallbackMonth: ShootMonth) {
  const prev = id ? await db.shootSchedules.get(id) : undefined;
  const date = input.date || undefined;
  const status: ShootStatus = date
    ? input.status === "unscheduled"
      ? "planned"
      : input.status
    : "unscheduled";
  const courseId = input.courseId?.trim() || undefined;
  const row: ClassShoot = {
    id: id ?? newShootId(),
    month: date ? monthOfDate(date) : fallbackMonth,
    teacher: input.teacher.trim(),
    className: input.className.trim(),
    courseId,
    date,
    time: date ? input.time || undefined : undefined,
    branch: input.branch || undefined,
    status,
    clipUrl: input.clipUrl?.trim() || undefined,
    song: input.song?.trim() || undefined,
    music: input.music?.trim() || undefined,
  };
  if (prev?.stt !== undefined) row.stt = prev.stt;
  await db.shootSchedules.put(row);
  return row;
}

/** Đổi nhanh trạng thái. Chưa xếp ngày → xóa ngày/giờ. Đã quay/hủy cần có ngày. */
export async function setShootStatus(id: string, status: ShootStatus) {
  const prev = await db.shootSchedules.get(id);
  if (!prev) return;
  if (status === "unscheduled") {
    await db.shootSchedules.put({ ...prev, status, date: undefined, time: undefined, month: prev.month });
    return;
  }
  if (!prev.date) return;
  await db.shootSchedules.update(id, { status });
}

export async function deleteShoot(id: string) {
  await db.shootSchedules.delete(id);
}
