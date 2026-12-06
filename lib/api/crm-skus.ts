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

export async function apiCreateSku(input: {
  name: string;
  kind: MaSkuKind;
  sessions: number;
  months: number;
  price: number;
  deposit: number;
  note: string;
}): Promise<MaSku> {
  const res = await crmFetch<{ data: ApiSku }>("/skus", {
    method: "POST",
    body: JSON.stringify({
      name: input.name.trim(),
      kind: input.kind,
      sessions: Math.max(0, Math.trunc(Number(input.sessions) || 0)),
      months: Math.max(1, Math.trunc(Number(input.months) || 1)),
      price: Math.max(0, Math.trunc(Number(input.price) || 0)),
      deposit: Math.max(0, Math.trunc(Number(input.deposit) || 0)),
      note: input.note.trim(),
    }),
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
