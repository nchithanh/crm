import { isMaStudioMode } from "@/lib/access";
import { apiDeleteShoot, apiSaveShoot, apiSetShootStatus } from "@/lib/api/crm-shoot-schedule";
import type { ShootStatus, ShootMonth } from "@/lib/shoot-schedule-data";
import {
  deleteShoot,
  saveShoot,
  setShootStatus,
  type ShootInput,
} from "@/lib/shoot-schedule-store";

/** Báo trang lịch quay tải lại dữ liệu sau thao tác ghi qua API (MA). */
export const SHOOT_CHANGED_EVENT = "dolphin:shoot-schedule-changed";

function notifyChanged() {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(SHOOT_CHANGED_EVENT));
}

/** Demo: Dexie. MA: API `/shoot-schedules`. */
export async function saveShootAny(id: string | null, input: ShootInput, fallbackMonth: ShootMonth) {
  if (!isMaStudioMode()) return saveShoot(id, input, fallbackMonth);
  const row = await apiSaveShoot(id, input, fallbackMonth);
  notifyChanged();
  return row;
}

export async function setShootStatusAny(id: string, status: ShootStatus) {
  if (!isMaStudioMode()) return setShootStatus(id, status);
  await apiSetShootStatus(id, status);
  notifyChanged();
}

export async function deleteShootAny(id: string) {
  if (!isMaStudioMode()) return deleteShoot(id);
  await apiDeleteShoot(id);
  notifyChanged();
}
