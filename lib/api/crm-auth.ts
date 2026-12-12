import { crmApiBaseUrl } from "@/lib/api/config";
import type { Role } from "@/types";

export type CrmLoginResponse = {
  access_token: string;
  expires_in: number;
  user: {
    id: number;
    name: string;
    username: string;
    phone?: string;
    avatar_color?: string;
    role: string;
    roles?: string[];
  };
  organization: {
    id: number;
    code: string;
    name: string;
  };
};

const CRM_ROLES: Role[] = ["boss", "owner", "reception", "teacher", "marketing", "accountant"];

export function mapCrmRole(role: string): Role {
  const r = role.trim();
  if (!r) return "owner";
  const lower = r.toLowerCase();
  if (CRM_ROLES.includes(lower as Role)) return lower as Role;
  if (lower === "manager") return "owner";
  if (lower === "cashier") return "reception";
  // Custom merchant role — giữ nguyên id slug.
  return r;
}

export function mapCrmRoles(roles: string[] | undefined, primary: string): Role[] {
  const list = (roles?.length ? roles : [primary])
    .map((r) => mapCrmRole(r))
    .filter(Boolean);
  const uniq: Role[] = [];
  for (const r of list) {
    if (!uniq.includes(r)) uniq.push(r);
  }
  const p = mapCrmRole(primary);
  if (uniq.includes(p)) {
    return [p, ...uniq.filter((r) => r !== p)];
  }
  return uniq.length ? uniq : [p];
}

/** POST /crm/login — lỗi mạng hoặc non-OK → throw Error(message | bad-credentials). */
export async function crmLogin(username: string, password: string): Promise<CrmLoginResponse> {
  const url = `${crmApiBaseUrl()}/crm/login`;
  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ username: username.trim(), password }),
    });
  } catch {
    throw new Error("network");
  }

  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    if (res.status === 401) throw new Error("bad-credentials");
    const msg =
      body && typeof body === "object" && "message" in body && typeof (body as { message: unknown }).message === "string"
        ? (body as { message: string }).message
        : "fail";
    throw new Error(msg || "fail");
  }

  return body as CrmLoginResponse;
}
