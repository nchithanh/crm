import { crmFetch } from "@/lib/api/crm-client";
import type { Room } from "@/types";

export type MaRoom = Room & {
  status: "active" | "inactive";
  sort: number;
};

type ApiRoom = {
  id: number;
  branch_id: number;
  name: string;
  capacity: number;
  floor: string;
  note: string;
  status: string;
  sort: number;
};

export function mapMaRoom(r: ApiRoom): MaRoom {
  return {
    id: String(r.id),
    name: r.name,
    branchId: r.branch_id > 0 ? String(r.branch_id) : "",
    capacity: r.capacity ?? 0,
    floor: r.floor || "",
    note: r.note || "",
    status: r.status === "inactive" ? "inactive" : "active",
    sort: r.sort ?? 0,
  };
}

export async function fetchMaRooms(opts?: { branchId?: string; includeInactive?: boolean }): Promise<MaRoom[]> {
  const q = new URLSearchParams();
  if (opts?.branchId && opts.branchId !== "all") q.set("branch_id", opts.branchId);
  if (opts?.includeInactive) q.set("all", "1");
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiRoom[] }>(`/rooms${qs ? `?${qs}` : ""}`);
  return (res.data ?? []).map(mapMaRoom);
}

export async function apiCreateRoom(input: {
  name: string;
  branchId: string;
  floor: string;
  capacity: number;
  note: string;
}): Promise<MaRoom> {
  const res = await crmFetch<{ data: ApiRoom }>("/rooms", {
    method: "POST",
    body: JSON.stringify({
      name: input.name.trim(),
      branch_id: Number(input.branchId) || 0,
      floor: input.floor.trim(),
      capacity: Math.max(0, Number(input.capacity) || 0),
      note: input.note.trim(),
    }),
  });
  return mapMaRoom(res.data);
}

export async function apiUpdateRoom(input: {
  id: string;
  name: string;
  branchId?: string;
  floor: string;
  capacity: number;
  note: string;
  status?: "active" | "inactive";
}): Promise<MaRoom> {
  const body: Record<string, unknown> = {
    name: input.name.trim(),
    floor: input.floor.trim(),
    capacity: Math.max(0, Number(input.capacity) || 0),
    note: input.note.trim(),
  };
  if (input.branchId !== undefined) body.branch_id = Number(input.branchId) || 0;
  if (input.status) body.status = input.status;
  const res = await crmFetch<{ data: ApiRoom }>(`/rooms/${input.id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapMaRoom(res.data);
}

export async function apiDeleteRoom(id: string): Promise<void> {
  await crmFetch(`/rooms/${id}`, { method: "DELETE" });
}
