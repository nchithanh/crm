import { crmFetch } from "@/lib/api/crm-client";
import { mapCrmRole, mapCrmRoles } from "@/lib/api/crm-auth";
import type { Role } from "@/types";

import { MATRIX_ROLES } from "@/lib/access-defaults";

/** 5 role hệ thống — thêm custom từ access store khi render dropdown. */
export const MA_CREATABLE_ROLES: Role[] = [...MATRIX_ROLES];

export type MaStaff = {
  id: string;
  name: string;
  username: string;
  role: Role;
  roles: Role[];
  status: "active" | "inactive";
  branchId: string;
  avatarColor: string;
};

type ApiStaff = {
  id: number;
  name: string;
  username: string;
  role: string;
  roles?: string[];
  status?: string;
  branch_id?: number;
  avatar_color?: string;
};

export function mapMaStaff(s: ApiStaff): MaStaff {
  const role = mapCrmRole(s.role);
  return {
    id: String(s.id),
    name: s.name,
    username: s.username,
    role,
    roles: mapCrmRoles(s.roles, s.role),
    status: s.status === "inactive" ? "inactive" : "active",
    branchId: s.branch_id && s.branch_id > 0 ? String(s.branch_id) : "",
    avatarColor: s.avatar_color?.trim() || "#6554C0",
  };
}

export async function fetchMaStaffAll(): Promise<MaStaff[]> {
  const res = await crmFetch<{ data: ApiStaff[] }>("/staff?all=1");
  return (res.data ?? []).map(mapMaStaff);
}

export async function apiCreateStaff(input: {
  username: string;
  password: string;
  name?: string;
  roles: Role[];
  primaryRole?: Role;
  branchId?: string;
}): Promise<MaStaff> {
  const roles = input.roles.length ? input.roles : (["reception"] as Role[]);
  const primary = input.primaryRole && roles.includes(input.primaryRole) ? input.primaryRole : roles[0];
  const res = await crmFetch<{ data: ApiStaff }>("/staff", {
    method: "POST",
    body: JSON.stringify({
      username: input.username,
      password: input.password,
      name: input.name ?? "",
      roles,
      primary_role: primary,
      branch_id: input.branchId ? Number(input.branchId) : 0,
    }),
  });
  return mapMaStaff(res.data);
}

export async function apiUpdateStaff(input: {
  id: string;
  name?: string;
  roles?: Role[];
  primaryRole?: Role;
  branchId?: string;
  status?: "active" | "inactive";
}): Promise<MaStaff> {
  const body: Record<string, string | number | string[]> = {};
  if (input.name !== undefined) body.name = input.name;
  if (input.roles !== undefined) {
    body.roles = input.roles;
    if (input.primaryRole) body.primary_role = input.primaryRole;
  }
  if (input.branchId !== undefined) body.branch_id = input.branchId ? Number(input.branchId) : 0;
  if (input.status !== undefined) body.status = input.status;

  const res = await crmFetch<{ data: ApiStaff }>(`/staff/${input.id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapMaStaff(res.data);
}

export async function apiUpdateStaffPassword(id: string, password: string): Promise<MaStaff> {
  const res = await crmFetch<{ data: ApiStaff }>(`/staff/${id}/password`, {
    method: "PATCH",
    body: JSON.stringify({ password }),
  });
  return mapMaStaff(res.data);
}

/** Soft-delete → inactive. */
export async function apiDeactivateStaff(id: string): Promise<MaStaff> {
  const res = await crmFetch<{ data: ApiStaff }>(`/staff/${id}`, { method: "DELETE" });
  return mapMaStaff(res.data);
}

export function staffShareText(input: {
  studio: string;
  name: string;
  username: string;
  password: string;
  roleLabel: string;
}): string {
  return [
    `Dolphin CRM — ${input.studio}`,
    `Tên: ${input.name}`,
    `Vai trò: ${input.roleLabel}`,
    `Username: ${input.username}`,
    `Mật khẩu: ${input.password}`,
  ].join("\n");
}

export async function shareStaffCredentials(text: string, title: string): Promise<"shared" | "copied" | "fail"> {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      await navigator.share({ title, text });
      return "shared";
    }
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") return "fail";
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "fail";
  }
}
