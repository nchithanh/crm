import type { User } from "@/types";

/** Chi nhánh cụ thể của GV. Rỗng = mọi chi nhánh. */
export function teacherBranchIds(u: Pick<User, "branchId" | "branchIds">): string[] {
  if (u.branchIds && u.branchIds.length > 0) {
    return [...new Set(u.branchIds.filter(Boolean))];
  }
  return u.branchId ? [u.branchId] : [];
}

/** Khớp filter studio branch (`all` hoặc id). Rỗng branchIds = mọi CN. */
export function teacherMatchesBranch(
  u: Pick<User, "branchId" | "branchIds">,
  branchId: string,
): boolean {
  if (!branchId || branchId === "all") return true;
  const ids = teacherBranchIds(u);
  if (ids.length === 0) return true;
  return ids.includes(branchId);
}
