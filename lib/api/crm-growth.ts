import { crmApiBaseUrl } from "@/lib/api/config";
import { crmFetch } from "@/lib/api/crm-client";

export type MaCollaborator = { id: string; name: string; phone: string; status: string; note: string };
export type MaCampaign = {
  id: string;
  title: string;
  channel: string;
  externalUrl: string;
  slug: string;
  headline: string;
  subhead: string;
  status: string;
  ctvKind: string | null;
  ctvId: string | null;
  ctvName: string;
  clickCount: number;
  formViewCount: number;
  leadCount: number;
  note: string;
};
export type MaLead = {
  id: string;
  name: string;
  phone: string;
  email: string;
  source: string;
  stage: string;
  interest: string;
  ownerId: string;
  day: string;
  note: string;
  nextAction: string;
  reminderDay: string;
  convertedStudentId: string | null;
  campaignId: string | null;
  linkSlug: string;
  ctvName: string;
  activities: { id: string; day: string; kind: string; text: string }[];
};
export type MaGiftItem = { id: string; name: string; status: string; note: string };
export type MaPromotion = {
  id: string;
  name: string;
  startDay: string;
  endDay: string;
  benefit: string;
  benefitValue: number;
  codeMode: string;
  active: boolean;
  giftItemId: string | null;
  giftParkingSessions: number;
  giftHoldSessions: number;
  note: string;
  codes: { code: string; maxUses: number | null; used: number }[];
};
export type MaPointSettings = { graceDays: number; earnPointsPer100k: number; redeemVndPerPoint: number };
export type MaQuote = {
  listPrice: number;
  discount: number;
  payable: number;
  extraSessions: number;
  pointsSpent: number;
  promotionName: string | null;
  giftItemName: string;
  giftParkingSessions: number;
  giftHoldSessions: number;
  pointBalance: number;
};
export type MaSubGift = {
  subscriptionId: string;
  giftItemName: string;
  parkingRemaining: number;
  holdRemaining: number;
  pointsSpent: number;
  pointsEarned: number;
};

function sid(n: number | null | undefined) {
  return n && n > 0 ? String(n) : "";
}

export async function fetchMaCollaborators(): Promise<MaCollaborator[]> {
  const res = await crmFetch<{ data: Array<Record<string, unknown>> }>("/collaborators");
  return (res.data ?? []).map((r) => ({
    id: String(r.id),
    name: String(r.name ?? ""),
    phone: String(r.phone ?? ""),
    status: String(r.status ?? ""),
    note: String(r.note ?? ""),
  }));
}

export async function apiSaveCollaborator(input: { id?: string; name: string; phone?: string; status?: string }) {
  const path = input.id ? `/collaborators/${input.id}` : "/collaborators";
  const res = await crmFetch<{ data: Record<string, unknown> }>(path, {
    method: input.id ? "PATCH" : "POST",
    body: JSON.stringify({ name: input.name, phone: input.phone ?? "", status: input.status ?? "active" }),
  });
  return res.data;
}

export async function fetchMaCampaignStaff(): Promise<{ id: string; name: string; role: string }[]> {
  const res = await crmFetch<{ data: Array<{ id: number; name: string; role: string }> }>("/campaign-staff");
  return (res.data ?? []).map((r) => ({ id: String(r.id), name: r.name, role: r.role }));
}

export async function fetchMaCampaigns(): Promise<MaCampaign[]> {
  const res = await crmFetch<{ data: Array<Record<string, unknown>> }>("/campaigns");
  return (res.data ?? []).map(mapCampaign);
}

function mapCampaign(r: Record<string, unknown>): MaCampaign {
  return {
    id: String(r.id),
    title: String(r.title ?? ""),
    channel: String(r.channel ?? "other"),
    externalUrl: String(r.external_url ?? ""),
    slug: String(r.slug ?? ""),
    headline: String(r.headline ?? ""),
    subhead: String(r.subhead ?? ""),
    status: String(r.status ?? ""),
    ctvKind: (r.ctv_kind as string) || null,
    ctvId: r.ctv_id ? String(r.ctv_id) : null,
    ctvName: String(r.ctv_name ?? ""),
    clickCount: Number(r.click_count ?? 0),
    formViewCount: Number(r.form_view_count ?? 0),
    leadCount: Number(r.lead_count ?? 0),
    note: String(r.note ?? ""),
  };
}

export async function apiSaveCampaign(input: Record<string, unknown> & { id?: string }) {
  const path = input.id ? `/campaigns/${input.id}` : "/campaigns";
  const res = await crmFetch<{ data: Record<string, unknown> }>(path, {
    method: input.id ? "PATCH" : "POST",
    body: JSON.stringify(input),
  });
  return mapCampaign(res.data);
}

export async function apiSetCampaignStatus(id: string, pause: boolean) {
  const res = await crmFetch<{ data: Record<string, unknown> }>(`/campaigns/${id}/${pause ? "pause" : "resume"}`, {
    method: "POST",
  });
  return mapCampaign(res.data);
}

export async function fetchMaLeads(q?: string): Promise<MaLead[]> {
  const qs = q ? `?q=${encodeURIComponent(q)}` : "";
  const res = await crmFetch<{ data: Array<Record<string, unknown>> }>(`/leads${qs}`);
  return (res.data ?? []).map(mapLead);
}

function mapLead(r: Record<string, unknown>): MaLead {
  const activities = Array.isArray(r.activities) ? r.activities : [];
  return {
    id: String(r.id),
    name: String(r.name ?? ""),
    phone: String(r.phone ?? ""),
    email: String(r.email ?? ""),
    source: String(r.source ?? ""),
    stage: String(r.stage ?? "new"),
    interest: String(r.interest ?? ""),
    ownerId: sid(Number(r.owner_id ?? 0)),
    day: String(r.day ?? ""),
    note: String(r.note ?? ""),
    nextAction: String(r.next_action ?? ""),
    reminderDay: String(r.reminder_day ?? ""),
    convertedStudentId: r.converted_student_id ? String(r.converted_student_id) : null,
    campaignId: r.campaign_id ? String(r.campaign_id) : null,
    linkSlug: String(r.link_slug ?? ""),
    ctvName: String(r.ctv_name ?? ""),
    activities: activities.map((a) => {
      const row = a as Record<string, unknown>;
      return { id: String(row.id), day: String(row.day ?? ""), kind: String(row.kind ?? ""), text: String(row.text ?? "") };
    }),
  };
}

export async function apiCreateLead(input: { name: string; phone: string; email?: string; source?: string }) {
  const res = await crmFetch<{ data: Record<string, unknown> }>("/leads", {
    method: "POST",
    body: JSON.stringify(input),
  });
  return mapLead(res.data);
}

export async function apiUpdateLead(id: string, input: Record<string, unknown>) {
  const res = await crmFetch<{ data: Record<string, unknown> }>(`/leads/${id}`, {
    method: "PATCH",
    body: JSON.stringify(input),
  });
  return mapLead(res.data);
}

export async function apiConvertLead(id: string, branchId: string) {
  const res = await crmFetch<{ data: Record<string, unknown> }>(`/leads/${id}/convert`, {
    method: "POST",
    body: JSON.stringify({ branch_id: Number(branchId) || 0 }),
  });
  return mapLead(res.data);
}

export async function fetchMaGiftItems(all = false): Promise<MaGiftItem[]> {
  const res = await crmFetch<{ data: Array<Record<string, unknown>> }>(`/gift-items${all ? "?all=1" : ""}`);
  return (res.data ?? []).map((r) => ({
    id: String(r.id),
    name: String(r.name ?? ""),
    status: String(r.status ?? ""),
    note: String(r.note ?? ""),
  }));
}

export async function apiSaveGiftItem(input: { id?: string; name: string; status?: string }) {
  const path = input.id ? `/gift-items/${input.id}` : "/gift-items";
  await crmFetch(path, {
    method: input.id ? "PATCH" : "POST",
    body: JSON.stringify({ name: input.name, status: input.status ?? "active" }),
  });
}

export async function fetchMaPromotions(): Promise<MaPromotion[]> {
  const res = await crmFetch<{ data: Array<Record<string, unknown>> }>("/promotions");
  return (res.data ?? []).map((r) => ({
    id: String(r.id),
    name: String(r.name ?? ""),
    startDay: String(r.start_day ?? ""),
    endDay: String(r.end_day ?? ""),
    benefit: String(r.benefit ?? "amount"),
    benefitValue: Number(r.benefit_value ?? 0),
    codeMode: String(r.code_mode ?? "none"),
    active: Boolean(r.active),
    giftItemId: r.gift_item_id ? String(r.gift_item_id) : null,
    giftParkingSessions: Number(r.gift_parking_sessions ?? 0),
    giftHoldSessions: Number(r.gift_hold_sessions ?? 0),
    note: String(r.note ?? ""),
    codes: Array.isArray(r.codes)
      ? (r.codes as Array<Record<string, unknown>>).map((c) => ({
          code: String(c.code ?? ""),
          maxUses: c.max_uses == null ? null : Number(c.max_uses),
          used: Number(c.used ?? 0),
        }))
      : [],
  }));
}

export async function apiSavePromotion(input: Record<string, unknown> & { id?: string }) {
  const path = input.id ? `/promotions/${input.id}` : "/promotions";
  await crmFetch(path, { method: input.id ? "PATCH" : "POST", body: JSON.stringify(input) });
}

export async function fetchMaPointSettings(): Promise<MaPointSettings> {
  const res = await crmFetch<{ data: Record<string, number> }>("/point-settings");
  return {
    graceDays: Number(res.data.grace_days ?? 3),
    earnPointsPer100k: Number(res.data.earn_points_per_100k ?? 0),
    redeemVndPerPoint: Number(res.data.redeem_vnd_per_point ?? 0),
  };
}

export async function apiSavePointSettings(input: MaPointSettings) {
  await crmFetch("/point-settings", {
    method: "PUT",
    body: JSON.stringify({
      grace_days: input.graceDays,
      earn_points_per_100k: input.earnPointsPer100k,
      redeem_vnd_per_point: input.redeemVndPerPoint,
    }),
  });
}

export async function apiQuotePromotion(input: Record<string, unknown>): Promise<MaQuote> {
  const res = await crmFetch<{ data: Record<string, unknown> }>("/promotions/quote", {
    method: "POST",
    body: JSON.stringify(input),
  });
  const d = res.data;
  return {
    listPrice: Number(d.list_price ?? 0),
    discount: Number(d.discount ?? 0),
    payable: Number(d.payable ?? 0),
    extraSessions: Number(d.extra_sessions ?? 0),
    pointsSpent: Number(d.points_spent ?? 0),
    promotionName: (d.promotion_name as string) || null,
    giftItemName: String(d.gift_item_name ?? ""),
    giftParkingSessions: Number(d.gift_parking_sessions ?? 0),
    giftHoldSessions: Number(d.gift_hold_sessions ?? 0),
    pointBalance: Number(d.point_balance ?? 0),
  };
}

export async function fetchMaSubGift(subscriptionId: string): Promise<MaSubGift | null> {
  const res = await crmFetch<{ data: Record<string, unknown> | null }>(`/subscriptions/${subscriptionId}/gifts`);
  if (!res.data) return null;
  return {
    subscriptionId: String(res.data.subscription_id),
    giftItemName: String(res.data.gift_item_name ?? ""),
    parkingRemaining: Number(res.data.parking_remaining ?? 0),
    holdRemaining: Number(res.data.hold_remaining ?? 0),
    pointsSpent: Number(res.data.points_spent ?? 0),
    pointsEarned: Number(res.data.points_earned ?? 0),
  };
}

export async function apiUpdateSubGift(subscriptionId: string, input: Record<string, unknown>) {
  await crmFetch(`/subscriptions/${subscriptionId}/gifts`, { method: "PATCH", body: JSON.stringify(input) });
}

export async function fetchMaParkingLogs(): Promise<Array<{ id: string; studentId: string; day: string; sessions: number }>> {
  const res = await crmFetch<{ data: Array<Record<string, unknown>> }>("/parking");
  return (res.data ?? []).map((r) => ({
    id: String(r.id),
    studentId: String(r.student_id),
    day: String(r.day ?? ""),
    sessions: Number(r.sessions ?? 0),
  }));
}

export async function apiDeductParking(studentId: string, sessions = 1) {
  await crmFetch("/parking", {
    method: "POST",
    body: JSON.stringify({ student_id: Number(studentId), sessions }),
  });
}

export async function fetchMaParkingWallet(studentId: string) {
  const res = await crmFetch<{ data: { parking_remaining: number; hold_remaining: number } }>(`/students/${studentId}/parking`);
  return res.data;
}

export function crmPublicOrgCode() {
  return (process.env.NEXT_PUBLIC_CRM_ORG_CODE ?? "crm-madance").trim() || "crm-madance";
}

export async function fetchPublicCta(slug: string) {
  try {
    const url = `${crmApiBaseUrl()}/crm/public/${crmPublicOrgCode()}/cta/${encodeURIComponent(slug)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) return null;
    const body = (await res.json()) as { data?: Record<string, unknown> };
    return body.data ?? null;
  } catch {
    return null;
  }
}

export async function trackPublicCta(slug: string, kind: "click" | "form_view") {
  try {
    const url = `${crmApiBaseUrl()}/crm/public/${crmPublicOrgCode()}/cta/${encodeURIComponent(slug)}/track`;
    await fetch(url, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify({ kind }),
    });
  } catch {
    /* landing vẫn mở form */
  }
}

export async function submitPublicCta(slug: string, input: { name: string; phone: string; email?: string }) {
  const url = `${crmApiBaseUrl()}/crm/public/${crmPublicOrgCode()}/cta/${encodeURIComponent(slug)}/lead`;
  const res = await fetch(url, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = (await res.json().catch(() => ({}))) as { message?: string };
  if (!res.ok) return { ok: false as const, message: body.message || "fail" };
  return { ok: true as const };
}
