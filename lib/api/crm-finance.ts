import { crmFetch } from "@/lib/api/crm-client";

export type MaInstallmentStatus = "pending" | "partial" | "paid" | "overdue" | "void";
export type MaPaymentMethod = "cash" | "transfer" | "card" | "ewallet";

export type MaInstallment = {
  id: string;
  studentId: string;
  studentName: string;
  subscriptionId: string;
  branchId: string;
  title: string;
  amount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate: string;
  status: MaInstallmentStatus;
  note: string;
  createdAt: string;
};

export type MaPayment = {
  id: string;
  receiptNo: string;
  installmentId: string;
  subscriptionId: string;
  studentId: string;
  studentName: string;
  branchId: string;
  paymentAccountId: string;
  amount: number;
  method: MaPaymentMethod;
  referenceCode: string;
  paidAt: string;
  status: "completed" | "void";
  note: string;
  collectedBy: string;
};

export type MaPaymentAccount = {
  id: string;
  branchId: string;
  label: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountHolder: string;
  isDefault: boolean;
  active: boolean;
};

export type MaPaymentRoute = {
  id: string;
  paymentAccountId: string;
  minAmount: number;
  maxAmount: number | null;
  priority: number;
  active: boolean;
};

type ApiInstallment = {
  id: number;
  student_id: number;
  student_name: string;
  subscription_id: number;
  branch_id: number;
  title: string;
  amount: number;
  paid?: number;
  paid_amount?: number;
  remaining?: number;
  remaining_amount?: number;
  due_day?: string | null;
  due_date?: string | null;
  status: string;
  note?: string | null;
  created_at?: string | null;
};

type ApiPayment = {
  id: number;
  receipt_no: string;
  installment_id: number;
  subscription_id?: number;
  student_id: number;
  student_name: string;
  branch_id: number;
  payment_account_id?: number;
  amount: number;
  method: string;
  bill_note?: string | null;
  reference_code?: string | null;
  day?: string | null;
  paid_at?: string | null;
  status?: string;
  note?: string | null;
  actor_id?: number;
  collected_by?: number;
};

type ApiPaymentAccount = {
  id: number;
  branch_id?: number;
  name?: string;
  label?: string;
  bank?: string;
  bank_name?: string;
  bank_code?: string;
  account_number: string;
  account_holder: string;
  is_default: boolean;
  active: boolean;
};

type ApiPaymentRoute = {
  id: number;
  branch_id?: number;
  account_id?: number;
  payment_account_id?: number;
  min_amount?: number;
  max_amount?: number | null;
  priority?: number;
  active?: boolean;
};

function todayYmd(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function mapInstallment(r: ApiInstallment): MaInstallment {
  const paid = r.paid ?? r.paid_amount ?? 0;
  const amount = r.amount ?? 0;
  const remaining = r.remaining ?? r.remaining_amount ?? Math.max(0, amount - paid);
  const dueDate = r.due_day ?? r.due_date ?? "";
  let status: MaInstallmentStatus = "pending";
  if (r.status === "paid" || r.status === "void" || r.status === "partial") {
    status = r.status;
  } else if (r.status === "overdue") {
    status = "overdue";
  } else if (remaining > 0 && dueDate && dueDate < todayYmd()) {
    status = "overdue";
  } else {
    status = "pending";
  }
  return {
    id: String(r.id),
    studentId: r.student_id > 0 ? String(r.student_id) : "",
    studentName: r.student_name || "",
    subscriptionId: r.subscription_id > 0 ? String(r.subscription_id) : "",
    branchId: r.branch_id > 0 ? String(r.branch_id) : "",
    title: r.title || "",
    amount,
    paidAmount: paid,
    remainingAmount: remaining,
    dueDate,
    status,
    note: r.note ?? "",
    createdAt: r.created_at ?? "",
  };
}

function mapPayment(r: ApiPayment): MaPayment {
  const method: MaPaymentMethod = r.method === "transfer" ? "transfer" : "cash";
  return {
    id: String(r.id),
    receiptNo: r.receipt_no || "",
    installmentId: r.installment_id > 0 ? String(r.installment_id) : "",
    subscriptionId: r.subscription_id && r.subscription_id > 0 ? String(r.subscription_id) : "",
    studentId: r.student_id > 0 ? String(r.student_id) : "",
    studentName: r.student_name || "",
    branchId: r.branch_id > 0 ? String(r.branch_id) : "",
    paymentAccountId: r.payment_account_id && r.payment_account_id > 0 ? String(r.payment_account_id) : "",
    amount: r.amount ?? 0,
    method,
    referenceCode: r.bill_note ?? r.reference_code ?? "",
    paidAt: r.day ?? r.paid_at ?? "",
    status: r.status === "void" ? "void" : "completed",
    note: r.note ?? "",
    collectedBy: String(r.actor_id ?? r.collected_by ?? ""),
  };
}

function mapPaymentAccount(r: ApiPaymentAccount): MaPaymentAccount {
  return {
    id: String(r.id),
    branchId: r.branch_id && r.branch_id > 0 ? String(r.branch_id) : "",
    label: r.name ?? r.label ?? "",
    bankName: r.bank ?? r.bank_name ?? "",
    bankCode: r.bank_code ?? "",
    accountNumber: r.account_number || "",
    accountHolder: r.account_holder || "",
    isDefault: Boolean(r.is_default),
    active: Boolean(r.active),
  };
}

function mapPaymentRoute(r: ApiPaymentRoute): MaPaymentRoute {
  return {
    id: String(r.id),
    paymentAccountId: String(r.account_id ?? r.payment_account_id ?? ""),
    minAmount: r.min_amount ?? 0,
    maxAmount: r.max_amount ?? null,
    priority: r.priority ?? 0,
    active: r.active !== false,
  };
}

function qs(params: Record<string, string | undefined>): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "" && v !== "all") sp.set(k, v);
  }
  const s = sp.toString();
  return s ? `?${s}` : "";
}

export async function fetchMaInstallments(opts?: {
  status?: string;
  branchId?: string;
  studentId?: string;
}): Promise<MaInstallment[]> {
  const mappedStatus =
    opts?.status === "pending" ? "open" : opts?.status === "overdue" ? undefined : opts?.status;
  const overdue = opts?.status === "overdue" ? "1" : undefined;
  const res = await crmFetch<{ data: ApiInstallment[] }>(
    `/installments${qs({ status: mappedStatus, overdue, branch_id: opts?.branchId, student_id: opts?.studentId })}`,
  );
  return (res.data ?? []).map(mapInstallment);
}

export async function apiCreateInstallment(input: {
  studentId?: string;
  studentName: string;
  branchId?: string;
  title: string;
  amount: number;
  dueDate?: string;
  note?: string;
}): Promise<MaInstallment> {
  const res = await crmFetch<{ data: ApiInstallment }>("/installments", {
    method: "POST",
    body: JSON.stringify({
      student_id: Number(input.studentId) || 0,
      student_name: input.studentName.trim(),
      branch_id: Number(input.branchId) || 0,
      title: input.title.trim(),
      amount: Math.max(1, Math.trunc(Number(input.amount) || 0)),
      due_day: input.dueDate || undefined,
      note: input.note?.trim() || null,
    }),
  });
  return mapInstallment(res.data);
}

export async function apiVoidInstallment(id: string): Promise<MaInstallment> {
  const res = await crmFetch<{ data: ApiInstallment }>(`/installments/${id}`, {
    method: "PATCH",
    body: JSON.stringify({ status: "void" }),
  });
  return mapInstallment(res.data);
}

export async function fetchMaPayments(opts?: {
  from?: string;
  to?: string;
  method?: string;
  branchId?: string;
  status?: string;
}): Promise<MaPayment[]> {
  const res = await crmFetch<{ data: ApiPayment[] }>(
    `/payments${qs({
      from: opts?.from,
      to: opts?.to,
      method: opts?.method,
      branch_id: opts?.branchId,
    })}`,
  );
  return (res.data ?? []).map(mapPayment);
}

export async function fetchMaPayment(id: string): Promise<MaPayment | null> {
  try {
    const res = await crmFetch<{ data: ApiPayment }>(`/payments/${id}`, { silentError: true });
    return res.data ? mapPayment(res.data) : null;
  } catch {
    return null;
  }
}

export async function apiRecordPayment(input: {
  installmentId?: string;
  studentId?: string;
  studentName?: string;
  branchId?: string;
  paymentAccountId?: string;
  amount: number;
  method: MaPaymentMethod;
  referenceCode?: string;
  paidAt?: string;
  note?: string;
}): Promise<MaPayment> {
  const method = input.method === "cash" ? "cash" : "transfer";
  const res = await crmFetch<{ data: ApiPayment }>("/payments", {
    method: "POST",
    body: JSON.stringify({
      installment_id: Number(input.installmentId) || 0,
      amount: Math.max(1, Math.trunc(Number(input.amount) || 0)),
      method,
      bill_note: input.referenceCode?.trim() || null,
      day: input.paidAt || undefined,
      note: input.note?.trim() || null,
    }),
  });
  return mapPayment(res.data);
}

export async function fetchMaPaymentAccounts(): Promise<MaPaymentAccount[]> {
  const res = await crmFetch<{ data: ApiPaymentAccount[] }>("/payment-accounts");
  return (res.data ?? []).map(mapPaymentAccount);
}

export async function apiCreatePaymentAccount(input: {
  branchId?: string;
  label: string;
  bankName: string;
  bankCode?: string;
  accountNumber: string;
  accountHolder: string;
  isDefault?: boolean;
  active?: boolean;
}): Promise<MaPaymentAccount> {
  const res = await crmFetch<{ data: ApiPaymentAccount }>("/payment-accounts", {
    method: "POST",
    body: JSON.stringify({
      name: input.label.trim(),
      bank: input.bankName.trim(),
      account_number: input.accountNumber.trim(),
      account_holder: input.accountHolder.trim(),
      is_default: Boolean(input.isDefault),
      active: input.active !== false,
    }),
  });
  return mapPaymentAccount(res.data);
}

export async function apiUpdatePaymentAccount(
  id: string,
  input: Partial<{
    branchId: string;
    label: string;
    bankName: string;
    bankCode: string;
    accountNumber: string;
    accountHolder: string;
    isDefault: boolean;
    active: boolean;
  }>,
): Promise<MaPaymentAccount> {
  const body: Record<string, unknown> = {};
  if (input.label !== undefined) body.name = input.label.trim();
  if (input.bankName !== undefined) body.bank = input.bankName.trim();
  if (input.accountNumber !== undefined) body.account_number = input.accountNumber.trim();
  if (input.accountHolder !== undefined) body.account_holder = input.accountHolder.trim();
  if (input.isDefault !== undefined) body.is_default = input.isDefault;
  if (input.active !== undefined) body.active = input.active;
  const res = await crmFetch<{ data: ApiPaymentAccount }>(`/payment-accounts/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapPaymentAccount(res.data);
}

export async function apiDeletePaymentAccount(id: string): Promise<void> {
  await crmFetch(`/payment-accounts/${id}`, { method: "DELETE" });
}

export async function fetchMaPaymentRoutes(): Promise<MaPaymentRoute[]> {
  const res = await crmFetch<{ data: ApiPaymentRoute[] }>("/payment-routes");
  return (res.data ?? []).map(mapPaymentRoute);
}

export async function apiCreatePaymentRoute(input: {
  paymentAccountId: string;
  minAmount: number;
  maxAmount: number | null;
  priority: number;
}): Promise<MaPaymentRoute> {
  const res = await crmFetch<{ data: ApiPaymentRoute }>("/payment-routes", {
    method: "POST",
    body: JSON.stringify({
      account_id: Number(input.paymentAccountId),
      min_amount: Math.max(0, Math.trunc(input.minAmount)),
      max_amount: input.maxAmount == null ? null : Math.trunc(input.maxAmount),
      priority: Math.trunc(input.priority),
    }),
  });
  return mapPaymentRoute(res.data);
}

export async function apiDeletePaymentRoute(id: string): Promise<void> {
  await crmFetch(`/payment-routes/${id}`, { method: "DELETE" });
}
