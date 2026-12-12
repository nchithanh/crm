"use client";

import { useSearchParams } from "next/navigation";
import { EntityRef } from "@/components/entity-ref";
import { setOpenParam } from "@/lib/open-param";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { PageListSkeleton } from "@/components/skeletons";
import { Badge, Button, inputClass } from "@/components/ui";
import { MaHoldRequestButton } from "@/components/ma-operations-actions";
import { canApproveHold, canRequestHold, isMaStudioMode } from "@/lib/access";
import { fill } from "@/lib/copy";
import { useI18n } from "@/lib/i18n";
import { holdStatusLabel } from "@/lib/labels";
import { useHoldsData, type HoldView } from "@/lib/ops/use-holds-data";
import { initials, localDayKey } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { Hold } from "@/types";
import { useConfirmAction } from "@/components/confirm-action";

type Tab = "pending" | "active" | "expired" | "all";

function bucket(hold: Hold, today: string): Exclude<Tab, "all"> {
  if (hold.status === "pending") return "pending";
  if (hold.status === "approved" && hold.toDay >= today) return "active";
  return "expired";
}

export default function HoldsPage() {
  const { lang, t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const manager = canApproveHold(user?.roles?.length ? user.roles : user?.role);
  const ma = isMaStudioMode();
  const { views, loading, decide, reload } = useHoldsData();
  const [tab, setTab] = useState<Tab>("pending");
  const searchParams = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(() => searchParams.get("open"));
  function closeOpen() {
    setOpenId(null);
    setOpenParam(null);
  }
  const [rejectReason, setRejectReason] = useState("");
  const [message, setMessage] = useState("");
  const guard = useConfirmAction();
  const today = localDayKey();
  const open: HoldView | null = views.find((v) => v.hold.id === openId) ?? null;

  const tabs: { id: Tab; label: string }[] = [
    { id: "pending", label: t.hold.tabPending },
    { id: "active", label: t.hold.tabActive },
    { id: "expired", label: t.hold.tabExpired },
    { id: "all", label: t.hold.tabAll },
  ];

  const rows = views
    .filter((v) => tab === "all" || bucket(v.hold, today) === tab)
    .sort((a, b) => b.hold.fromDay.localeCompare(a.hold.fromDay));

  if (ma && loading && views.length === 0) {
    return <PageListSkeleton />;
  }

  /** Lỗi từ `decide` được throw để hiện trong popup xác nhận. */
  function askApprove() {
    if (!open) return;
    guard.ask(
      {
        title: "Duyệt yêu cầu bảo lưu?",
        message: `${open.studentName} · ${open.hold.fromDay} → ${open.hold.toDay}`,
        confirmLabel: t.hold.approve,
      },
      approve,
    );
  }

  function askReject() {
    if (!open) return;
    guard.ask(
      {
        title: "Từ chối yêu cầu bảo lưu?",
        message: `${open.studentName} · ${open.hold.fromDay} → ${open.hold.toDay}${rejectReason.trim() ? ` · Lý do: ${rejectReason.trim()}` : ""}`,
        confirmLabel: t.hold.reject,
        tone: "danger",
      },
      reject,
    );
  }

  function askFinishEarly() {
    if (!open) return;
    guard.ask(
      {
        title: "Kết thúc bảo lưu sớm?",
        message: `${open.studentName} · ${open.hold.fromDay} → ${open.hold.toDay}`,
        confirmLabel: t.hold.endEarly,
        tone: "danger",
      },
      finishEarly,
    );
  }

  async function approve() {
    if (!open) return;
    const err = await decide(open.hold.id, "approve");
    if (err) throw new Error(err);
    setMessage("");
    setTab("active");
  }

  async function reject() {
    if (!open) return;
    const err = await decide(open.hold.id, "reject", rejectReason);
    if (err) throw new Error(err);
    setMessage("");
    setRejectReason("");
    setTab("expired");
  }

  async function finishEarly() {
    if (!open) return;
    const err = await decide(open.hold.id, "end");
    if (err) throw new Error(err);
    setMessage("");
    setTab("expired");
  }

  return (
    <>
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="crm-page-title">{t.hold.title}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.hold.lead}</p>
        </div>
        {ma && canRequestHold(user?.roles?.length ? user.roles : user?.role) ? <MaHoldRequestButton onCreated={reload} /> : null}
      </div>
      {message ? <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm text-rose-700">{message}</p> : null}
      <div className="mt-4 flex gap-2 overflow-x-auto">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={tab === item.id
              ? "h-9 shrink-0 rounded-xl border border-transparent bg-[var(--brand-50)] px-4 text-sm font-semibold text-[var(--brand-600)]"
              : "h-9 shrink-0 rounded-xl border border-[var(--border)] bg-white px-4 text-sm font-semibold text-[var(--muted)]"}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <ul key={tab} className="crm-tab-panel mt-4 space-y-3">
        {rows.length === 0 ? <li className="rounded-xl bg-white px-4 py-8 text-center text-sm text-[var(--muted)]">{t.hold.empty}</li> : null}
        {rows.map((v) => {
          const h = v.hold;
          return (
            <li key={h.id}>
              <button
                type="button"
                className="flex w-full items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--card)] px-4 py-4 text-left"
                onClick={() => { setOpenId(h.id); setOpenParam(h.id); setMessage(""); setRejectReason(h.rejectReason ?? ""); }}
              >
                <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: v.avatarColor }}>
                  {initials(v.studentName || "?")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold text-[var(--foreground)]">{v.studentName}</span>
                  <span className="mt-0.5 block truncate text-sm text-[var(--muted)]">{v.packName || "—"} · {h.fromDay} → {h.toDay}</span>
                </span>
                <Badge tone={h.status === "pending" ? "warn" : h.status === "approved" ? "ok" : h.status === "rejected" ? "danger" : "neutral"}>
                  {holdStatusLabel(h.status, lang)}
                </Badge>
                <ChevronRight size={18} className="shrink-0 text-[var(--muted)]" />
              </button>
            </li>
          );
        })}
      </ul>
      {open ? (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40">
          <button className="absolute inset-0" aria-label={t.common.close} onClick={closeOpen} />
          <aside className="relative h-full w-[80%] max-w-md overflow-y-auto bg-white p-5">
            {(() => {
              const h = open.hold;
              const living = h.status === "approved" && h.toDay >= today;
              return (
                <>
                  <h2 className="crm-page-title">{open.studentName}</h2>
                  <p className="text-sm text-slate-500">{open.packName} · {fill(t.drawer.sessionsLeft, { n: open.remainingSessions })}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    Học viên <EntityRef id={h.studentId} href={`/students?open=${h.studentId}`} /> · Phiếu <EntityRef id={h.id} />
                    {open.courseName ? <span>· {open.courseName}</span> : null}
                  </p>
                  <Badge tone={h.status === "pending" ? "warn" : h.status === "approved" ? "info" : "neutral"}>{holdStatusLabel(h.status, lang)}</Badge>
                  <h3 className="mt-4 text-sm font-semibold">{t.hold.reason}</h3>
                  <p className="mt-1 text-sm">{h.reason}</p>
                  <h3 className="mt-4 text-sm font-semibold">{t.hold.window}</h3>
                  <p className="mt-1 text-sm">{h.fromDay} → {h.toDay}</p>
                  <h3 className="mt-4 text-sm font-semibold">{t.hold.rules}</h3>
                  <ul className="mt-1 space-y-1 text-sm">
                    <li className={open.bought ? "text-green-700" : "text-rose-700"}>{open.bought ? t.hold.boughtOk : t.hold.boughtNeed}</li>
                    <li>{t.hold.freeze}</li>
                    <li>{fill(t.hold.keepSeat, { class: open.courseName || "—" })}</li>
                    <li>{open.skippedSessions > 0 ? fill(t.hold.skippedN, { n: open.skippedSessions }) : t.hold.skippedOk}</li>
                  </ul>
                  {h.rejectReason ? <p className="mt-3 text-sm text-rose-700">{t.hold.rejectReason}: {h.rejectReason}</p> : null}
                  {manager && h.status === "pending" ? (
                    <div className="mt-4 space-y-2">
                      <Button className="min-h-12 w-full" onClick={askApprove}>{t.hold.approve}</Button>
                      <input className={inputClass} placeholder={t.hold.rejectReason} value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
                      <Button className="min-h-12 w-full" variant="outline" onClick={askReject}>{t.hold.reject}</Button>
                    </div>
                  ) : null}
                  {manager && living ? <Button className="mt-4 min-h-12 w-full" variant="outline" onClick={askFinishEarly}>{t.hold.endEarly}</Button> : null}
                  {!manager ? <p className="mt-4 text-sm text-slate-500">{t.hold.managerOnly}</p> : null}
                </>
              );
            })()}
          </aside>
        </div>
      ) : null}
    </div>
    {guard.dialog}
    </>
  );
}
