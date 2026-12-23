import { crmFetch } from "@/lib/api/crm-client";

export type MaSubscriptionStatus = "pending" | "active" | "expired" | "cancelled";

export type MaSubscription = {
  id: string;
  studentId: string;
  studentName: string;
  courseId: string;
  termId: string | null;
  branchId: string;
  sku: { id: string; code: string; name: string; kind: string } | null;
  day: string;
  endDay: string;
  sessions: number;
  remainingSessions: number;
  listPrice: number;
  discountAmount: number;
  finalPrice: number;
  promotionName: string;
  status: MaSubscriptionStatus;
  activateBy: string | null;
  activatedAt: string | null;
  note: string;
};

type ApiSubscription = {
  id: number;
  student_id: number;
  student_name: string;
  course_id: number;
  term_id?: number | null;
  branch_id: number;
  sku: { id: number; code: string; name: string; kind: string } | null;
  day: string | null;
  end_day: string | null;
  sessions: number;
  remaining_sessions: number;
  list_price: number;
  discount_amount: number;
  final_price: number;
  promotion_name: string | null;
  status: string;
  activate_by?: string | null;
  activated_at?: string | null;
  note: string;
  pending?: boolean;
};

function mapSubscriptionStatus(raw: string, pending?: boolean): MaSubscriptionStatus {
  if (raw === "pending" || pending) return "pending";
  if (raw === "cancelled") return "cancelled";
  if (raw === "expired") return "expired";
  return "active";
}

export function mapMaSubscription(r: ApiSubscription): MaSubscription {
  return {
    id: String(r.id),
    studentId: r.student_id > 0 ? String(r.student_id) : "",
    studentName: r.student_name,
    courseId: r.course_id > 0 ? String(r.course_id) : "",
    termId: r.term_id != null && r.term_id > 0 ? String(r.term_id) : null,
    branchId: r.branch_id > 0 ? String(r.branch_id) : "",
    sku: r.sku ? { id: String(r.sku.id), code: r.sku.code, name: r.sku.name, kind: r.sku.kind } : null,
    day: r.day ?? "",
    endDay: r.end_day ?? "",
    sessions: r.sessions ?? 0,
    remainingSessions: r.remaining_sessions ?? 0,
    listPrice: r.list_price ?? 0,
    discountAmount: r.discount_amount ?? 0,
    finalPrice: r.final_price ?? 0,
    promotionName: r.promotion_name || "",
    status: mapSubscriptionStatus(r.status, r.pending),
    activateBy: r.activate_by || null,
    activatedAt: r.activated_at || null,
    note: r.note || "",
  };
}

export async function fetchMaSubscriptions(opts?: {
  status?: MaSubscriptionStatus;
}): Promise<MaSubscription[]> {
  const q = opts?.status ? `?status=${opts.status}` : "";
  const res = await crmFetch<{ data: ApiSubscription[] }>(`/subscriptions${q}`);
  return (res.data ?? []).map(mapMaSubscription);
}

export async function apiCreateSubscription(input: {
  skuId: string;
  courseId: string;
  studentId?: string;
  studentName: string;
  day: string;
  discountAmount: number;
  promotionName: string;
  note: string;
  termId?: string;
  pending?: boolean;
  promotionId?: string;
  codes?: string[];
  pointsToSpend?: number;
}): Promise<MaSubscription> {
  const body: Record<string, unknown> = {
    sku_id: Number(input.skuId),
    course_id: Number(input.courseId) || 0,
    student_id: Number(input.studentId) || 0,
    student_name: input.studentName.trim(),
    day: input.day || undefined,
    discount_amount: Math.max(0, Math.trunc(Number(input.discountAmount) || 0)),
    promotion_name: input.promotionName.trim() || null,
    note: input.note.trim() || null,
  };
  if (input.promotionId) body.promotion_id = Number(input.promotionId);
  if (input.codes?.length) body.codes = input.codes;
  if (input.pointsToSpend) body.points_to_spend = input.pointsToSpend;
  if (input.termId) body.term_id = Number(input.termId);
  if (input.pending !== undefined) body.pending = input.pending;

  const res = await crmFetch<{ data: ApiSubscription }>("/subscriptions", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return mapMaSubscription(res.data);
}

export async function apiActivateSubscription(id: string, termId: string): Promise<MaSubscription> {
  const res = await crmFetch<{ data: ApiSubscription }>(`/subscriptions/${id}/activate`, {
    method: "POST",
    body: JSON.stringify({ term_id: Number(termId) }),
  });
  return mapMaSubscription(res.data);
}

export async function apiCancelSubscription(id: string): Promise<MaSubscription> {
  const res = await crmFetch<{ data: ApiSubscription }>(`/subscriptions/${id}/cancel`, { method: "POST" });
  return mapMaSubscription(res.data);
}

export async function apiEnrollMidCourse(input: {
  studentId: string;
  courseId: string;
  skuId: string;
  termId?: string;
  discountAmount?: number;
  promotionName?: string;
  note?: string;
  promotionId?: string;
  codes?: string[];
  pointsToSpend?: number;
}): Promise<{
  subscription: MaSubscription;
  joinFromIndex: number;
  grantedSessions: number;
  proratedPrice: number;
  termSessionsLeft: number;
}> {
  const body: Record<string, unknown> = {
    student_id: Number(input.studentId),
    course_id: Number(input.courseId),
    sku_id: Number(input.skuId),
    discount_amount: Math.max(0, Math.trunc(Number(input.discountAmount) || 0)),
    promotion_name: input.promotionName?.trim() || null,
    note: input.note?.trim() || null,
  };
  if (input.promotionId) body.promotion_id = Number(input.promotionId);
  if (input.codes?.length) body.codes = input.codes;
  if (input.pointsToSpend) body.points_to_spend = input.pointsToSpend;
  if (input.termId) body.term_id = Number(input.termId);

  const res = await crmFetch<{
    data: ApiSubscription;
    meta: {
      join_from_index: number;
      granted_sessions: number;
      prorated_price: number;
      term_sessions_left?: number;
    };
  }>("/subscriptions/mid-course", {
    method: "POST",
    body: JSON.stringify(body),
  });
  return {
    subscription: mapMaSubscription(res.data),
    joinFromIndex: res.meta?.join_from_index ?? 1,
    grantedSessions: res.meta?.granted_sessions ?? res.data.sessions,
    proratedPrice: res.meta?.prorated_price ?? res.data.list_price,
    termSessionsLeft: res.meta?.term_sessions_left ?? 0,
  };
}