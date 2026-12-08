import { copy, type Lang } from "@/lib/copy";
import type { AttendStatus, DebtStatus, LeadStage, StudentStatus, TaskPriority, TaskStatus } from "@/types";

export function leadStages(lang: Lang) {
  const s = copy[lang].status;
  return [
    { id: "new" as const, label: s.leadNew },
    { id: "contacted" as const, label: s.leadContacted },
    { id: "trial" as const, label: s.trial },
    { id: "won" as const, label: s.leadWon },
    { id: "lost" as const, label: s.leadLost },
  ];
}

export function leadStageLabel(stage: LeadStage, lang: Lang) {
  return leadStages(lang).find((s) => s.id === stage)?.label ?? stage;
}

/** Stage phễu — semantic, không brand. */
export function leadStageTone(stage: LeadStage): "ok" | "warn" | "danger" | "neutral" | "info" {
  if (stage === "won") return "ok";
  if (stage === "lost") return "neutral";
  if (stage === "trial") return "warn";
  if (stage === "new") return "info";
  return "neutral"; // contacted
}

export function studentStatusLabel(status: StudentStatus, lang: Lang) {
  const s = copy[lang].status;
  if (status === "active") return s.active;
  if (status === "trial") return s.trial;
  return s.paused;
}

export function attendLabel(status: AttendStatus, lang: Lang) {
  const s = copy[lang].status;
  if (status === "present") return s.present;
  if (status === "absent") return s.absent;
  return s.excused;
}

export function debtLabel(status: DebtStatus, lang: Lang) {
  const s = copy[lang].status;
  if (status === "paid") return s.paid;
  if (status === "partial") return s.partial;
  if (status === "overdue") return s.overdue;
  return s.unpaid;
}

export function roleLabel(role: string, lang: Lang, customName?: string) {
  const r = copy[lang].role;
  if (role === "boss") return r.boss;
  if (role === "owner") return r.owner;
  if (role === "reception") return r.reception;
  if (role === "marketing") return r.marketing;
  if (role === "accountant") return r.accountant;
  if (role === "teacher") return r.teacher;
  if (customName) return customName;
  return role;
}

export function sessionStatusLabel(status: string, lang: Lang) {
  const s = copy[lang].status;
  if (status === "upcoming") return s.upcoming;
  if (status === "ongoing") return s.ongoing;
  if (status === "completed") return s.completed;
  if (status === "cancelled") return s.cancelled;
  return status;
}

export function holdStatusLabel(status: string, lang: Lang) {
  const s = copy[lang].status;
  if (status === "pending") return s.holdPending;
  if (status === "approved") return s.holdApproved;
  if (status === "rejected") return s.holdRejected;
  return s.holdEnded;
}

export function taskStatuses(lang: Lang) {
  const t = copy[lang].task;
  return [
    { id: "todo" as const, label: t.todo },
    { id: "inprogress" as const, label: t.inprogress },
    { id: "verify" as const, label: t.verify },
    { id: "feedback" as const, label: t.feedback },
    { id: "done" as const, label: t.done },
  ];
}

export function taskStatusLabel(status: TaskStatus, lang: Lang) {
  return taskStatuses(lang).find((s) => s.id === status)?.label ?? status;
}

/** Nền/viền/chữ theo status — List select, Board header, drawer. */
export function taskStatusClass(status: TaskStatus) {
  if (status === "inprogress") return "border-sky-300 bg-sky-50 text-sky-700";
  if (status === "verify") return "border-[var(--brand-300)] bg-[var(--brand-50)] text-[var(--brand-700)]";
  if (status === "feedback") return "border-amber-300 bg-amber-50 text-amber-800";
  if (status === "done") return "border-green-300 bg-green-50 text-green-700";
  return "border-slate-300 bg-slate-50 text-slate-600";
}

export function taskPriorities(lang: Lang) {
  const t = copy[lang].task;
  return [
    { id: "low" as const, label: t.low },
    { id: "medium" as const, label: t.medium },
    { id: "high" as const, label: t.high },
  ];
}

export function taskPriorityLabel(priority: TaskPriority, lang: Lang) {
  return taskPriorities(lang).find((p) => p.id === priority)?.label ?? priority;
}

export function taskPriorityClass(priority: TaskPriority) {
  if (priority === "high") return "border-rose-300 bg-rose-50 text-rose-700";
  if (priority === "medium") return "border-amber-300 bg-amber-50 text-amber-800";
  return "border-slate-300 bg-slate-50 text-slate-600";
}

export function taskDueClass(status: TaskStatus, dueDay: string, today: string, soonDay: string) {
  if (status === "done") return "border-slate-200 bg-slate-50 text-slate-500";
  if (dueDay < today) return "border-rose-300 bg-rose-50 text-rose-700";
  if (dueDay <= soonDay) return "border-amber-300 bg-amber-50 text-amber-800";
  return "";
}
