import type { NavItemKey } from "@/lib/nav";
import type { TabKey } from "@/lib/tabs";
import { TAB_DEFS } from "@/lib/tabs";
import type {
  BuiltinRole,
  CourseAccess,
  CourseAccessKey,
  Role,
  RoleAccess,
  TaskAccess,
  TaskAccessKey,
  TaskVisibility,
} from "@/types";

/** 5 role hệ thống có cột ma trận (Boss luôn full, không lưu). Custom = optional theo merchant. */
export type MatrixRole = Exclude<BuiltinRole, "boss">;

export const MATRIX_ROLES: MatrixRole[] = ["owner", "reception", "teacher", "marketing", "accountant"];

export const ALL_ROLES: BuiltinRole[] = ["boss", "owner", "reception", "teacher", "marketing", "accountant"];

export function isBuiltinMatrixRole(role: string): role is MatrixRole {
  return (MATRIX_ROLES as string[]).includes(role);
}

/** Toàn bộ action keys (persist / helpers). */
export const TASK_ACCESS_KEYS: TaskAccessKey[] = [
  "create",
  "delete",
  "changeStatus",
  "comment",
  "markDone",
  "manageParents",
  "editFields",
];

/** CTA toàn studio — không gắn từng record. */
export const TASK_CTA_KEYS: TaskAccessKey[] = ["create", "delete", "manageParents"];

/** Quyền khi đã mở một task. */
export const TASK_RECORD_KEYS: TaskAccessKey[] = ["changeStatus", "comment", "markDone", "editFields"];

/** Write khóa / generate (nav `courses` = xem menu riêng). */
export const COURSE_ACCESS_KEYS: CourseAccessKey[] = [
  "create",
  "edit",
  "generate",
  "activate",
  "delete",
];

/** Mặc định: owner + reception full write (khớp hardcode cũ); role khác tắt. */
export function defaultCourseAccess(role: MatrixRole): CourseAccess {
  const on = role === "owner" || role === "reception";
  return {
    actions: {
      create: on,
      edit: on,
      generate: on,
      activate: on,
      delete: on,
    },
  };
}

export function mergeCourseAccess(row: CourseAccess | undefined, role: MatrixRole): CourseAccess {
  const base = defaultCourseAccess(role);
  if (!row) return base;
  return {
    actions: { ...base.actions, ...row.actions },
  };
}

/** Mặc định nhân sự / Admin: chỉ comment + đổi status; xem việc mình làm. Boss cấp thêm. */
export function defaultTaskAccess(_role: MatrixRole): TaskAccess {
  return {
    visibility: "mine" satisfies TaskVisibility,
    actions: {
      create: false,
      delete: false,
      changeStatus: true,
      comment: true,
      markDone: false,
      manageParents: false,
      editFields: false,
    },
  };
}

export function mergeTaskAccess(row: TaskAccess | undefined, role: MatrixRole): TaskAccess {
  const base = defaultTaskAccess(role);
  if (!row) return base;
  return {
    visibility: row.visibility === "all" ? "all" : "mine",
    actions: { ...base.actions, ...row.actions },
  };
}

/** Nav keys trong ma trận — gồm Phân quyền. */
export type AccessNavKey = NavItemKey | "access";

export const ACCESS_NAV_KEYS: AccessNavKey[] = [
  "overview",
  "schedule",
  "students",
  "courses",
  "classes",
  "teachers",
  "rooms",
  "packages",
  "midEnroll",
  "promotion",
  "care",
  "campaigns",
  "financeOverview",
  "collect",
  "debts",
  "revenue",
  "ledger",
  "payAccounts",
  "attend",
  "attendQr",
  "holds",
  "parking",
  "tasks",
  "bookings",
  "shootSchedule",
  "ai",
  "guide",
  "access",
];

const yes = true;
const no = false;

/** Mặc định menu theo role (Boss = tất cả true, không lưu). */
export const DEFAULT_NAV: Record<MatrixRole, Record<AccessNavKey, boolean>> = {
  owner: Object.fromEntries(ACCESS_NAV_KEYS.map((k) => [k, yes])) as Record<AccessNavKey, boolean>,
  reception: {
    overview: yes,
    schedule: yes,
    students: yes,
    courses: yes,
    classes: yes,
    teachers: yes,
    rooms: yes,
    packages: yes,
    midEnroll: yes,
    promotion: no,
    care: yes,
    campaigns: no,
    financeOverview: yes,
    collect: yes,
    debts: yes,
    revenue: no,
    ledger: no,
    payAccounts: no,
    attend: yes,
    attendQr: yes,
    holds: yes,
    parking: yes,
    tasks: yes,
    bookings: yes,
    shootSchedule: no,
    ai: yes,
    guide: yes,
    access: no,
  },
  teacher: {
    overview: yes,
    schedule: yes,
    students: yes,
    courses: yes,
    classes: yes,
    teachers: no,
    rooms: no,
    packages: no,
    midEnroll: no,
    promotion: no,
    care: no,
    campaigns: no,
    financeOverview: no,
    collect: no,
    debts: no,
    revenue: no,
    ledger: no,
    payAccounts: no,
    attend: yes,
    attendQr: yes,
    holds: no,
    parking: no,
    tasks: yes,
    bookings: no,
    shootSchedule: no,
    ai: yes,
    guide: yes,
    access: no,
  },
  marketing: {
    overview: yes,
    schedule: yes,
    students: yes,
    courses: yes,
    classes: yes,
    teachers: no,
    rooms: no,
    packages: no,
    midEnroll: no,
    promotion: yes,
    care: yes,
    campaigns: yes,
    financeOverview: no,
    shootSchedule: yes,
    collect: no,
    debts: no,
    revenue: no,
    ledger: no,
    payAccounts: no,
    attend: no,
    attendQr: no,
    holds: no,
    parking: no,
    tasks: yes,
    bookings: no,
    ai: yes,
    guide: yes,
    access: no,
  },
  accountant: {
    overview: yes,
    schedule: no,
    students: yes,
    courses: no,
    classes: no,
    teachers: no,
    rooms: no,
    packages: no,
    midEnroll: no,
    promotion: no,
    care: no,
    campaigns: no,
    financeOverview: yes,
    collect: yes,
    debts: yes,
    revenue: yes,
    ledger: yes,
    payAccounts: yes,
    attend: no,
    attendQr: no,
    holds: no,
    parking: no,
    tasks: yes,
    bookings: no,
    shootSchedule: no,
    ai: yes,
    guide: yes,
    access: no,
  },
};

function moneyRoles(role: MatrixRole) {
  return role === "owner" || role === "reception" || role === "accountant";
}

/** Mặc định tab trong trang. */
export function defaultTabsFor(role: MatrixRole): Record<TabKey, boolean> {
  const out = {} as Record<TabKey, boolean>;
  for (const def of TAB_DEFS) {
    if (def.group === "student") {
      if (def.localId === "money" || def.localId === "hold") {
        out[def.key] = moneyRoles(role);
      } else {
        out[def.key] = DEFAULT_NAV[role].students;
      }
    } else if (def.group === "room") {
      out[def.key] = DEFAULT_NAV[role].rooms;
    } else {
      out[def.key] = DEFAULT_NAV[role].courses;
    }
  }
  return out;
}

export function defaultRoleAccess(role: MatrixRole): RoleAccess {
  return {
    id: role,
    items: { ...DEFAULT_NAV[role] },
    tabs: { ...defaultTabsFor(role) },
    tasks: defaultTaskAccess(role),
    courses: defaultCourseAccess(role),
    gifts: { edit: role === "owner" },
  };
}

export function defaultAllRoleAccess(): RoleAccess[] {
  return MATRIX_ROLES.map(defaultRoleAccess);
}

/**
 * Merge row API/Dexie với default của `base` (builtin hoặc base của custom).
 * `id` giữ slug thật (có thể khác base khi custom).
 */
export function mergeWithDefaults(
  row: RoleAccess | undefined,
  baseRole: MatrixRole,
  id: string = baseRole,
): RoleAccess {
  const base = defaultRoleAccess(baseRole);
  if (!row) return { ...base, id };
  return {
    id,
    items: { ...base.items, ...row.items },
    tabs: { ...base.tabs, ...row.tabs },
    tasks: mergeTaskAccess(row.tasks, baseRole),
    courses: mergeCourseAccess(row.courses, baseRole),
    gifts: { edit: row.gifts?.edit ?? baseRole === "owner" },
  };
}
