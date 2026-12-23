import type { AccessNavKey } from "@/lib/access-defaults";
import { ACCESS_NAV_KEYS, isBuiltinMatrixRole } from "@/lib/access-defaults";
import { getStoredAuthMode } from "@/lib/auth-mode";
import type { TabKey } from "@/lib/tabs";
import { taskAssigneeIds } from "@/lib/task-people";
import { useAccessStore } from "@/stores/access-store";
import type { CourseAccessKey, Role } from "@/types";

function normalizePath(pathname: string) {
  if (!pathname) return "/";
  if (pathname.length > 1 && pathname.endsWith("/")) return pathname.slice(0, -1);
  return pathname;
}

/** Login Ma Dance (API) — Tác vụ (+ boss: tạo tài khoản). */
export function isMaStudioMode() {
  return getStoredAuthMode() === "ma";
}

function isMaTasksPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/tasks" || path.startsWith("/tasks/") || path === "/tac-vu";
}

function isMaStaffPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/staff" || path.startsWith("/staff/");
}

function isMaAccessPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/settings/access" || path.startsWith("/settings/access/");
}

function isMaCoursesPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/courses" || path.startsWith("/courses/");
}

function isMaShootPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/shoot-schedule" || path.startsWith("/shoot-schedule/");
}

function isMaRoomsPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/rooms" || path.startsWith("/rooms/");
}

function isMaTeachersPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/teachers" || path.startsWith("/teachers/");
}

function isMaClassesPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/classes" || path.startsWith("/classes/");
}

function isMaSubscriptionsPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/subscriptions" || path.startsWith("/subscriptions/");
}

function isMaStudentsPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/students" || path.startsWith("/students/");
}

function isMaMidEnrollPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/mid-course-enroll" || path.startsWith("/mid-course-enroll/");
}

function isMaFinancePath(pathname: string): AccessNavKey | null {
  const path = normalizePath(pathname);
  if (path === "/finance" || path.startsWith("/finance/")) return "financeOverview";
  if (path === "/collect-fees" || path.startsWith("/collect-fees/")) return "collect";
  if (path === "/receivables" || path.startsWith("/receivables/") || path === "/cong-no") return "debts";
  if (path === "/revenue" || path.startsWith("/revenue/") || path === "/doanh-thu") return "revenue";
  if (path === "/collections" || path.startsWith("/collections/")) return "ledger";
  if (path === "/payment-accounts" || path.startsWith("/payment-accounts/")) return "payAccounts";
  return null;
}

function isMaOverviewPath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/" || path === "/overview";
}

function isMaSchedulePath(pathname: string) {
  const path = normalizePath(pathname);
  return path === "/schedule" || path.startsWith("/schedule/");
}

/** Path MA được phép theo role (hoặc union nhiều role). */
export function isMaAllowedPath(pathname: string, role?: Role | Role[]) {
  const roles = asRoles(role);
  const hasBoss = roles.includes("boss");
  if (isMaOverviewPath(pathname)) {
    return hasBoss || hasNavAny(roles, "overview");
  }
  if (isMaSchedulePath(pathname)) {
    return hasBoss || hasNavAny(roles, "schedule");
  }
  if (isMaTasksPath(pathname)) return true;
  if (isMaStaffPath(pathname) && hasBoss) return true;
  if (isMaAccessPath(pathname)) {
    return hasBoss || hasNavAny(roles, "access");
  }
  if (isMaCoursesPath(pathname)) {
    return hasBoss || hasNavAny(roles, "courses");
  }
  if (isMaShootPath(pathname)) return hasNavAny(roles, "shootSchedule");
  if (isMaRoomsPath(pathname)) {
    return hasBoss || hasNavAny(roles, "rooms");
  }
  if (isMaTeachersPath(pathname)) {
    return hasBoss || hasNavAny(roles, "teachers");
  }
  if (isMaClassesPath(pathname)) {
    return hasBoss || hasNavAny(roles, "classes");
  }
  if (isMaSubscriptionsPath(pathname)) {
    return hasBoss || hasNavAny(roles, "packages");
  }
  if (isMaStudentsPath(pathname)) {
    return hasBoss || hasNavAny(roles, "students");
  }
  if (isMaMidEnrollPath(pathname)) {
    return hasBoss || hasNavAny(roles, "midEnroll");
  }
  if (isMaGrowthPath(pathname)) {
    const key = isMaGrowthPath(pathname);
    return Boolean(key) && (hasBoss || hasNavAny(roles, key as AccessNavKey));
  }
  if (normalizePath(pathname) === "/receipt") {
    return hasBoss || hasNavAny(roles, "ledger") || hasNavAny(roles, "collect");
  }
  const financeKey = isMaFinancePath(pathname);
  if (financeKey) {
    return hasBoss || hasNavAny(roles, financeKey);
  }
  const opsKey = isMaOpsPath(pathname);
  if (opsKey) {
    return hasBoss || hasNavAny(roles, opsKey);
  }
  return false;
}

/** Vận hành MA: điểm danh tay, bảo lưu, đặt phòng (QR điểm danh chưa mở trong MA). */
function isMaOpsPath(pathname: string): AccessNavKey | null {
  const path = normalizePath(pathname);
  if (path === "/attendance" || path.startsWith("/attendance/") || path === "/diem-danh") return "attend";
  if (path === "/holds" || path.startsWith("/holds/") || path === "/bao-luu") return "holds";
  if (path === "/parking" || path.startsWith("/parking/")) return "parking";
  if (path === "/room-bookings" || path.startsWith("/room-bookings/") || path === "/dat-phong") return "bookings";
  return null;
}

function isMaGrowthPath(pathname: string): AccessNavKey | null {
  const path = normalizePath(pathname);
  if (path === "/promotion" || path.startsWith("/promotion/")) return "promotion";
  if (path === "/follow-up" || path.startsWith("/follow-up/") || path === "/cham-soc") return "care";
  if (path === "/campaigns" || path.startsWith("/campaigns/")) return "campaigns";
  return null;
}

/**
 * Base hiệu lực cho quyền cứng: builtin/boss = chính nó; custom MA = `custom_roles.base`.
 * Không đổi hành vi 5 role hệ thống.
 */
export function roleBase(role: Role | undefined): string | undefined {
  if (!role) return undefined;
  if (role === "boss") return "boss";
  if (isBuiltinMatrixRole(role)) return role;
  return useAccessStore.getState().baseOf(role) ?? undefined;
}

/** Chuẩn hóa 1 role hoặc mảng role (multi-role session). */
export function asRoles(roleOrRoles: Role | Role[] | undefined | null): Role[] {
  if (!roleOrRoles) return [];
  if (Array.isArray(roleOrRoles)) {
    const out: Role[] = [];
    for (const r of roleOrRoles) {
      if (r && !out.includes(r)) out.push(r);
    }
    return out;
  }
  return [roleOrRoles];
}

/** Roles hiệu lực của user đăng nhập (fallback `[role]`). */
export function userRoles(user: { role: Role; roles?: Role[] } | null | undefined): Role[] {
  if (!user) return [];
  if (user.roles?.length) return asRoles(user.roles);
  return user.role ? [user.role] : [];
}

function baseIn(roleOrRoles: Role | Role[] | undefined, allowed: string[]) {
  return asRoles(roleOrRoles).some((role) => {
    const base = roleBase(role);
    return Boolean(base && allowed.includes(base));
  });
}

/** Nav: true nếu bất kỳ role nào được mở (boss luôn true). */
export function hasNavAny(roleOrRoles: Role | Role[] | undefined, key: AccessNavKey) {
  const roles = asRoles(roleOrRoles);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().hasNav(r, key));
}

type RoleArg = Role | Role[] | undefined;

/** Xin bảo lưu (tạo phiếu) — khớp backend HoldService. */
export function canRequestHold(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "reception"]);
}

/** Đặt phòng thuê — khớp backend RoomBookingService. */
export function canBookRoom(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "reception"]);
}

/** Tạo / tắt bán SKU (gói bán). */
export function canManageSku(role: RoleArg) {
  return baseIn(role, ["boss", "owner"]);
}

/** Bán gói cho học viên và hủy subscription. */
export function canSellSubscription(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "reception"]);
}

export function canSeeContact(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "reception", "marketing"]);
}

export function canSeeMoney(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "reception", "accountant"]);
}

export function canApproveHold(role: RoleArg) {
  return baseIn(role, ["boss", "owner"]);
}

export function canEditSchedule(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "teacher"]);
}

export function canCollect(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "reception", "accountant"]);
}

export function canManageCatalog(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "reception"]);
}

/** Write khóa theo ma trận `courses.actions` (Boss luôn true). */
export function canCourseAction(role: RoleArg, key: CourseAccessKey) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().hasCourseAction(r, key));
}

/** Tạo task theo ma trận (Boss luôn true). */
export function canCreateTasks(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().hasTaskAction(r, "create"));
}

/** Tạo / xóa task theo ma trận (Boss luôn true). */
export function canManageTasks(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  const store = useAccessStore.getState();
  return roles.some((r) => store.hasTaskAction(r, "create") || store.hasTaskAction(r, "delete"));
}

/** Xem mọi tác vụ — Boss luôn; role khác theo ma trận Phạm vi xem. */
export function canSeeAllTasks(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().taskVisibility(r) === "all");
}

/** Tạo·sửa·xóa nhóm việc theo ma trận. */
export function canManageTaskParents(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().hasTaskAction(r, "manageParents"));
}

/** Người chịu trách nhiệm làm task (assignee). */
export function isTaskHandler(
  task: { assigneeId?: string; assigneeIds?: string[] },
  userId?: string,
) {
  if (!userId) return false;
  return taskAssigneeIds(task).includes(userId);
}

/** Người kiểm tra của task — luôn được sửa field (không thuộc ma trận). */
export function isTaskVerifier(task: { verifierId?: string }, userId?: string) {
  if (!userId) return false;
  return Boolean(task.verifierId && task.verifierId === userId);
}

/** Sửa nội dung field: Boss, verifier (cố định), hoặc role được Boss cấp `editFields`. */
export function canEditTaskFields(
  role: RoleArg,
  task: { verifierId?: string },
  userId?: string,
) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  if (isTaskVerifier(task, userId)) return true;
  return roles.some((r) => useAccessStore.getState().hasTaskAction(r, "editFields"));
}

export function canChangeTaskStatus(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().hasTaskAction(r, "changeStatus"));
}

export function canCommentTask(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().hasTaskAction(r, "comment"));
}

/**
 * Chạm task (xem scoped / đổi status trên task đang thấy):
 * xem all · người chịu trách nhiệm · verifier.
 * Không gồm create/delete — CTA tạo không được mở quyền đụng mọi task.
 */
export function canTouchTask(
  role: RoleArg,
  task: { assigneeId?: string; assigneeIds?: string[]; verifierId?: string },
  userId?: string,
) {
  if (canSeeAllTasks(role)) return true;
  if (!userId) return false;
  return isTaskHandler(task, userId) || isTaskVerifier(task, userId);
}

/** Done: Boss, verifier (cố định), hoặc role được cấp `markDone`. */
export function canMarkTaskDone(
  role: RoleArg,
  task: { verifierId?: string },
  userId?: string,
) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  if (isTaskVerifier(task, userId)) return true;
  return roles.some((r) => useAccessStore.getState().hasTaskAction(r, "markDone"));
}

export function canManagePaymentAccounts(role: RoleArg) {
  return baseIn(role, ["boss", "owner"]);
}

/** Thêm / sửa / xóa lịch quay — không áp dụng chế độ MA (xem `isMaStudioMode` ở trang). */
export function canManagePromotions(role: RoleArg) {
  return baseIn(role, ["boss", "owner", "marketing"]);
}

/** Sửa quà sau khi nhận — Boss luôn; role khác theo ma trận `gifts.edit`. */
export function canEditReceivedGift(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => Boolean(useAccessStore.getState().byRole[r]?.gifts?.edit));
}

export function canEditAccessMatrix(role: RoleArg) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().canEditMatrix(r));
}

/** Map path → nav key trong ma trận. null = luôn cho phép nếu đã đăng nhập (vd /menu). */
export function pathToNavKey(pathname: string): AccessNavKey | null {
  const path = normalizePath(pathname);
  if (path === "/" || path === "/overview") return "overview";
  if (path === "/schedule" || path.startsWith("/schedule/")) return "schedule";
  if (path === "/students" || path.startsWith("/students/")) return "students";
  if (path === "/courses" || path.startsWith("/courses/")) return "courses";
  if (path === "/classes" || path.startsWith("/classes/")) return "classes";
  if (path === "/teachers" || path.startsWith("/teachers/")) return "teachers";
  if (path === "/rooms" || path.startsWith("/rooms/")) return "rooms";
  if (path === "/subscriptions" || path.startsWith("/subscriptions/")) return "packages";
  if (path === "/mid-course-enroll" || path.startsWith("/mid-course-enroll/")) return "midEnroll";
  if (path === "/promotion" || path.startsWith("/promotion/")) return "promotion";
  if (path === "/follow-up" || path.startsWith("/follow-up/") || path === "/cham-soc") return "care";
  if (path === "/campaigns" || path.startsWith("/campaigns/")) return "campaigns";
  if (path === "/finance" || path.startsWith("/finance/")) return "financeOverview";
  if (path === "/collect-fees" || path.startsWith("/collect-fees/")) return "collect";
  if (path === "/receivables" || path.startsWith("/receivables/") || path === "/cong-no") return "debts";
  if (path === "/revenue" || path.startsWith("/revenue/") || path === "/doanh-thu") return "revenue";
  if (path === "/collections" || path.startsWith("/collections/")) return "ledger";
  if (path === "/payment-accounts" || path.startsWith("/payment-accounts/")) return "payAccounts";
  if (path === "/attendance" || path.startsWith("/attendance/") || path === "/diem-danh") return "attend";
  if (path === "/qr-attendance" || path.startsWith("/qr-attendance/") || path === "/diem-danh-qr") return "attendQr";
  if (path === "/holds" || path.startsWith("/holds/") || path === "/bao-luu") return "holds";
  if (path === "/parking" || path.startsWith("/parking/")) return "parking";
  if (path === "/tasks" || path.startsWith("/tasks/") || path === "/tac-vu") return "tasks";
  if (path === "/room-bookings" || path.startsWith("/room-bookings/") || path === "/dat-phong") return "bookings";
  if (path === "/shoot-schedule" || path.startsWith("/shoot-schedule/")) return "shootSchedule";
  if (path === "/dolphin-ai" || path.startsWith("/dolphin-ai/") || path === "/ai") return "ai";
  if (path === "/guide" || path.startsWith("/guide/")) return "guide";
  if (path === "/settings/access" || path.startsWith("/settings/access/")) return "access";
  if (path === "/receipt") return "ledger";
  return null;
}

export function hrefToNavKey(href: string): AccessNavKey | null {
  return pathToNavKey(href);
}

export function canAccessPath(role: RoleArg, pathname: string) {
  const roles = asRoles(role);
  if (!roles.length) return false;
  const path = normalizePath(pathname);
  if (path === "/login" || path === "/choose-vertical") return true;
  if (isMaStudioMode()) {
    if (path === "/menu") return true;
    return isMaAllowedPath(path, roles);
  }
  if (roles.includes("boss")) return true;
  if (path === "/menu") return true;
  if (isMaStaffPath(path)) return false;
  const key = pathToNavKey(path);
  if (!key) return true;
  return hasNavAny(roles, key);
}

export function canSeeNavHref(role: RoleArg, href: string) {
  const roles = asRoles(role);
  if (!roles.length) return false;
  if (isMaStudioMode()) return isMaAllowedPath(href, roles);
  if (isMaStaffPath(href)) return false;
  if (roles.includes("boss")) return true;
  const key = hrefToNavKey(href);
  if (!key) return true;
  return hasNavAny(roles, key);
}

export function canSeeTab(role: RoleArg, key: TabKey) {
  const roles = asRoles(role);
  if (roles.includes("boss")) return true;
  return roles.some((r) => useAccessStore.getState().hasTab(r, key));
}

/** Trang về khi role không vào được path hiện tại. */
export function homePathForRole(role: RoleArg) {
  const roles = asRoles(role);
  if (!roles.length) return "/login";
  if (isMaStudioMode()) {
    if (roles.includes("boss") || hasNavAny(roles, "overview")) return "/overview";
    if (hasNavAny(roles, "schedule")) return "/schedule";
    return "/tasks";
  }
  for (const key of ACCESS_NAV_KEYS) {
    if (key === "access") continue;
    if (!hasNavAny(roles, key)) continue;
    if (key === "overview") return "/overview";
    if (key === "schedule") return "/schedule";
    if (key === "students") return "/students";
    if (key === "tasks") return "/tasks";
    if (key === "care") return "/follow-up";
    if (key === "ai") return "/dolphin-ai";
  }
  return "/menu";
}
