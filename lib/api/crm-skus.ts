import { crmFetch } from "@/lib/api/crm-client";

export type MaSkuKind = "course" | "hold";

export type MaSku = {
  id: string;
  code: string;
  name: string;
  kind: MaSkuKind;
  sessions: number;
  months: number;
  price: number;
  deposit: number;
  /** Số ngày được phép kích hoạt sau khi bán (null = không giới hạn / TODO BE). */
  activationWindowDays: number | null;
  status: "active" | "inactive";
  sort: number;
  note: string;
};

type ApiSku = {
  id: number;
  code: string;
  name: string;
  kind: string;
  sessions: number;
  months: number;
  price: number;
  deposit: number;
  activation_window_days?: number | null;
  status: string;
  sort: number;
  note: string;
};

export function mapMaSku(r: ApiSku): MaSku {
  return {
    id: String(r.id),
    code: r.code,
    name: r.name,
    kind: r.kind === "hold" ? "hold" : "course",
    sessions: r.sessions ?? 0,
    months: r.months ?? 1,
    price: r.price ?? 0,
    deposit: r.deposit ?? 0,
    activationWindowDays:
      r.activation_window_days != null && r.activation_window_days > 0
        ? Number(r.activation_window_days)
        : null,
    status: r.status === "inactive" ? "inactive" : "active",
    sort: r.sort ?? 0,
    note: r.note || "",
  };
}

export async function fetchMaSkus(opts?: { includeInactive?: boolean }): Promise<MaSku[]> {
  const q = opts?.includeInactive ? "?all=1" : "";
  const res = await crmFetch<{ data: ApiSku[] }>(`/skus${q}`);
  return (res.data ?? []).map(mapMaSku);
}

export type MaSkuWrite = {
  name: string;
  kind: MaSkuKind;
  sessions: number;
  months: number;
  price: number;
  deposit: number;
  activationWindowDays?: number | null;
  note: string;
};

function skuWriteBody(input: MaSkuWrite, opts?: { clearEmptyWindow?: boolean }): Record<string, unknown> {
  const body: Record<string, unknown> = {
    name: input.name.trim(),
    kind: input.kind,
    sessions: Math.max(0, Math.trunc(Number(input.sessions) || 0)),
    months: Math.max(1, Math.trunc(Number(input.months) || 1)),
    price: Math.max(0, Math.trunc(Number(input.price) || 0)),
    deposit: Math.max(0, Math.trunc(Number(input.deposit) || 0)),
    note: input.note.trim(),
  };
  if (input.activationWindowDays != null && input.activationWindowDays > 0) {
    body.activation_window_days = Math.trunc(input.activationWindowDays);
  } else if (opts?.clearEmptyWindow) {
    body.activation_window_days = null;
  }
  return body;
}

export async function apiCreateSku(input: MaSkuWrite): Promise<MaSku> {
  const res = await crmFetch<{ data: ApiSku }>("/skus", {
    method: "POST",
    body: JSON.stringify(skuWriteBody(input)),
  });
  return mapMaSku(res.data);
}

export async function apiUpdateSku(id: string, input: MaSkuWrite): Promise<MaSku> {
  const res = await crmFetch<{ data: ApiSku }>(`/skus/${id}`, {
    method: "PATCH",
    body: JSON.stringify(skuWriteBody(input, { clearEmptyWindow: true })),
  });
  return mapMaSku(res.data);
}

export async function apiSetSkuStatus(id: string, status: "active" | "inactive"): Promise<MaSku> {
  const res = await crmFetch<{ data: ApiSku }>(`/skus/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  return mapMaSku(res.data);
}
