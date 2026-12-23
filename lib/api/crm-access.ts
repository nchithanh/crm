import { crmFetch, type CrmFetchInit } from "@/lib/api/crm-client";
import type { MatrixRole } from "@/lib/access-defaults";
import type { CustomRoleMeta, RoleAccess } from "@/types";

/** Hàng ma trận từ API — id = builtin hoặc slug custom. */
export type MaRoleAccessRow = RoleAccess;

export type MaAccessPayload = {
  data: RoleAccess[];
  custom_roles: CustomRoleMeta[];
};

/** GET /crm/{org}/access */
export async function fetchMaAccessMatrix(opts?: Pick<CrmFetchInit, "silentError">): Promise<MaAccessPayload> {
  const res = await crmFetch<MaAccessPayload>("/access", {
    silentError: opts?.silentError,
  });
  return {
    data: res.data ?? [],
    custom_roles: res.custom_roles ?? [],
  };
}

/** PUT /crm/{org}/access — Boss only. */
export async function putMaAccessMatrix(rows: RoleAccess[]): Promise<MaAccessPayload> {
  const res = await crmFetch<MaAccessPayload>("/access", {
    method: "PUT",
    body: JSON.stringify({
      data: rows.map((row) => ({
        id: row.id,
        items: row.items,
        tabs: row.tabs,
        tasks: row.tasks,
        courses: row.courses,
        gifts: row.gifts,
      })),
    }),
  });
  return {
    data: res.data ?? [],
    custom_roles: res.custom_roles ?? [],
  };
}

/** POST /crm/{org}/roles — Boss. */
export async function createMaCustomRole(input: {
  name: string;
  base: MatrixRole;
  id?: string;
}): Promise<CustomRoleMeta> {
  const res = await crmFetch<{ data: CustomRoleMeta }>("/roles", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return res.data;
}

/** PATCH /crm/{org}/roles/{id} — Boss. */
export async function renameMaCustomRole(id: string, name: string): Promise<CustomRoleMeta> {
  const res = await crmFetch<{ data: CustomRoleMeta }>(`/roles/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
  return res.data;
}

/** DELETE /crm/{org}/roles/{id} — Boss. */
export async function deleteMaCustomRole(id: string): Promise<void> {
  await crmFetch(`/roles/${encodeURIComponent(id)}`, { method: "DELETE" });
}
