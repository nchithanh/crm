"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MaQuoteSummary, MaSellPromoFields } from "@/components/ma-sell-promo-fields";
import type { MaQuote } from "@/lib/api/crm-growth";
import { Package, PauseCircle, X } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useConfirmAction } from "@/components/confirm-action";
import { CrmDrawerShell, useOverlayClose } from "@/components/crm-overlay";
import { Badge, Button, Card, Field, IconTile, inputClass } from "@/components/ui";
import { canManageSku, canSellSubscription } from "@/lib/access";
import { useMaCatalogData } from "@/lib/hooks/use-ma-catalog-data";
import { useI18n } from "@/lib/i18n";
import { apiCreateSku, apiSetSkuStatus, apiUpdateSku, fetchMaSkus, type MaSku, type MaSkuKind, type MaSkuWrite } from "@/lib/api/crm-skus";
import { fetchMaStudents, type MaStudent } from "@/lib/api/crm-students";
import { fetchMaCourseSeries, type MaSeriesTerm } from "@/lib/api/crm-courses";
import {
  apiActivateSubscription,
  apiCancelSubscription,
  apiCreateSubscription,
  fetchMaSubscriptions,
  type MaSubscription,
} from "@/lib/api/crm-subscriptions";
import { useAuthStore } from "@/stores/auth-store";
import { formatVnd, localDayKey } from "@/lib/utils";
import { notifySuccess } from "@/stores/success-popup-store";

function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Lỗi không xác định";
}

/** Subscription + SKU qua API MA (`/skus`, `/subscriptions`). */
export function MaSubscriptionsView() {
  const { t } = useI18n();
  const m = t.pages.subMa;
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canSku = canManageSku(role);
  const canSell = canSellSubscription(role);
  const { courses } = useMaCatalogData();

  const [skus, setSkus] = useState<MaSku[]>([]);
  const [subs, setSubs] = useState<MaSubscription[]>([]);
  const [students, setStudents] = useState<MaStudent[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const confirm = useConfirmAction();
  const [cancelTarget, setCancelTarget] = useState<MaSubscription | null>(null);
  const [cancelBusy, setCancelBusy] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [activateTarget, setActivateTarget] = useState<MaSubscription | null>(null);
  const [activateTerms, setActivateTerms] = useState<MaSeriesTerm[]>([]);
  const [activateTermId, setActivateTermId] = useState("");
  const [activateBusy, setActivateBusy] = useState(false);
  const [activateError, setActivateError] = useState("");
  const [skuPanel, setSkuPanel] = useState<
    { mode: "create" } | { mode: "view" | "edit"; sku: MaSku } | null
  >(null);
  const [showInactive, setShowInactive] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [s, u, st] = await Promise.all([
        fetchMaSkus({ includeInactive: canSku }),
        fetchMaSubscriptions(),
        fetchMaStudents().catch(() => [] as MaStudent[]),
      ]);
      setSkus(s);
      setSubs(u);
      setStudents(st);
    } catch (e) {
      setError(errorText(e));
    }
  }, [canSku]);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    setSkuPanel((panel) => {
      if (!panel || panel.mode === "create") return panel;
      const next = skus.find((s) => s.id === panel.sku.id);
      return next ? { ...panel, sku: next } : null;
    });
  }, [skus]);

  const courseName = useMemo(() => new Map(courses.map((c) => [c.id, c.name])), [courses]);
  const visibleSkus = useMemo(
    () => (canSku && showInactive ? skus : skus.filter((s) => s.status === "active")),
    [canSku, showInactive, skus],
  );
  const statusLabel: Record<string, string> = {
    active: m.statusActive,
    pending: m.statusPending,
    expired: m.statusExpired,
    cancelled: m.statusCancelled,
  };

  function openActivate(row: MaSubscription) {
    setActivateError("");
    setActivateTarget(row);
    setActivateTermId(row.termId ?? "");
    setActivateTerms([]);
    if (!row.courseId) return;
    void fetchMaCourseSeries(row.courseId)
      .then((terms) => {
        setActivateTerms(terms);
        const current = terms.find((t) => t.isCurrent) ?? terms[terms.length - 1];
        if (!row.termId && current) setActivateTermId(current.id);
      })
      .catch((e) => setActivateError(errorText(e)));
  }

  return (
    <div>
      <h1 className="crm-page-title">{t.nav.packages}</h1>
      <p className="mt-1 text-sm text-slate-500">{m.lead}</p>
      {!canSell && !canSku ? <p className="mt-2 text-sm text-slate-500">{m.readOnly}</p> : null}

      <section className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold">{m.skuTitle}</h2>
          {canSku ? (
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input
                  type="checkbox"
                  checked={showInactive}
                  onChange={(e) => setShowInactive(e.target.checked)}
                />
                {m.skuShowInactive}
              </label>
              <Button type="button" onClick={() => setSkuPanel({ mode: "create" })}>
                {m.skuAdd}
              </Button>
            </div>
          ) : null}
        </div>
        {visibleSkus.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">{m.skuEmptyActive}</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100 overflow-hidden rounded-xl border border-[var(--border)] bg-white">
            {visibleSkus.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--brand-50)]"
                  onClick={() => setSkuPanel({ mode: "view", sku: s })}
                >
                  <span className="min-w-0 truncate font-semibold text-slate-900">{s.name}</span>
                  <span className="flex shrink-0 items-center gap-3">
                    <span className="tabular-nums font-semibold text-[var(--brand-600)]">{formatVnd(s.price)}</span>
                    <Badge tone={s.status === "active" ? "ok" : "neutral"}>
                      {s.status === "active" ? m.skuActive : m.skuInactive}
                    </Badge>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      {canSell ? (
        <section className="mt-8">
          <h2 className="text-base font-bold">{m.sellTitle}</h2>
          <SellForm
            skus={skus.filter((s) => s.status === "active")}
            courses={courses.map((c) => ({ id: c.id, name: c.name }))}
            students={students}
            busy={busy}
            onBusy={setBusy}
            onError={setError}
            onDone={(text) => {
              notifySuccess(text);
              void reload();
            }}
          />
        </section>
      ) : null}

      {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}
      {confirm.dialog}
      {skuPanel ? (
        <SkuDrawer
          panel={skuPanel}
          canSku={canSku}
          busy={busy}
          onClose={() => setSkuPanel(null)}
          onEdit={() => {
            if (skuPanel.mode === "create") return;
            setSkuPanel({ mode: "edit", sku: skuPanel.sku });
          }}
          onBackToView={() => {
            if (skuPanel.mode === "edit") setSkuPanel({ mode: "view", sku: skuPanel.sku });
            else setSkuPanel(null);
          }}
          onSaved={async () => {
            await reload();
            setSkuPanel(null);
          }}
          onToggleStatus={() => {
            if (skuPanel.mode === "create") return;
            const s = skuPanel.sku;
            const stop = s.status === "active";
            confirm.ask(
              {
                title: `${stop ? m.skuStop : m.skuResume}: ${s.name}?`,
                message: stop
                  ? "Gói sẽ không hiện trong form bán gói. Các gói đã bán không thay đổi."
                  : "Gói sẽ hiện lại trong form bán gói.",
                confirmLabel: stop ? m.skuStop : m.skuResume,
                tone: stop ? "danger" : "primary",
              },
              async () => {
                setBusy(true);
                try {
                  await apiSetSkuStatus(s.id, stop ? "inactive" : "active");
                  notifySuccess(`${stop ? m.skuStop : m.skuResume}: ${s.name}`);
                  await reload();
                } finally {
                  setBusy(false);
                }
              },
            );
          }}
        />
      ) : null}

      <section className="mt-8">
        <h2 className="text-base font-bold">{m.listTitle}</h2>
        {subs.length === 0 ? <p className="mt-3 text-sm text-slate-500">{m.empty}</p> : null}
        <div className="mt-3 overflow-auto rounded-xl border border-[var(--border)] bg-white">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="bg-slate-50 text-left">
              <tr>
                {[m.colStudent, m.colCourse, m.colSku, m.colDay, m.colEnd, m.colLeft, m.colFinal, m.colStatus, ""].map((h, i) => (
                  <th key={`${h}-${i}`} className="px-3 py-3 font-semibold text-slate-600">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {subs.map((row) => (
                <tr key={row.id} className="border-t border-slate-100">
                  <td className="px-3 py-3 font-semibold">{row.studentName}</td>
                  <td className="px-3 py-3">{courseName.get(row.courseId) ?? (row.courseId || "—")}</td>
                  <td className="px-3 py-3 text-slate-600">{row.sku?.name ?? "—"}</td>
                  <td className="px-3 py-3 tabular-nums">{row.day}</td>
                  <td className="px-3 py-3 tabular-nums">{row.endDay}</td>
                  <td className="px-3 py-3 tabular-nums">{row.remainingSessions}/{row.sessions}</td>
                  <td className="px-3 py-3 tabular-nums">{formatVnd(row.finalPrice)}</td>
                  <td className="px-3 py-3">
                    <Badge
                      tone={
                        row.status === "active"
                          ? "ok"
                          : row.status === "pending"
                            ? "warn"
                            : row.status === "cancelled"
                              ? "danger"
                              : "neutral"
                      }
                    >
                      {statusLabel[row.status] ?? row.status}
                    </Badge>
                    {row.status === "pending" && row.activateBy ? (
                      <p className="mt-1 text-xs text-slate-500">
                        {m.activateBy}: {row.activateBy}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-3 py-3 text-right whitespace-nowrap">
                    <div className="flex flex-wrap justify-end gap-2">
                      {canSell && row.status === "pending" ? (
                        <Button
                          type="button"
                          className="whitespace-nowrap"
                          disabled={busy}
                          onClick={() => openActivate(row)}
                        >
                          {m.activate}
                        </Button>
                      ) : null}
                      {canSell && (row.status === "active" || row.status === "pending") ? (
                        <Button
                          variant="outline"
                          type="button"
                          className="whitespace-nowrap"
                          disabled={busy}
                          onClick={() => {
                            setCancelError("");
                            setCancelTarget(row);
                          }}
                        >
                          {m.cancel}
                        </Button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {activateTarget ? (
        <ConfirmDialog
          title={m.activateTitle}
          tone="primary"
          confirmLabel={m.activate}
          busy={activateBusy}
          error={activateError}
          message={
            <>
              <p className="font-semibold text-slate-900">
                {activateTarget.studentName} · {activateTarget.sku?.name ?? "—"}
              </p>
              <label className="mt-3 block text-sm font-semibold text-slate-700">
                {m.activatePickTerm}
                <select
                  className={`${inputClass} mt-1`}
                  value={activateTermId}
                  onChange={(e) => setActivateTermId(e.target.value)}
                >
                  <option value="">{t.common.choose}</option>
                  {activateTerms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.seriesTerm != null ? `Kỳ ${term.seriesTerm}` : term.name}
                      {term.startDay ? ` · ${term.startDay}` : ""}
                    </option>
                  ))}
                </select>
              </label>
            </>
          }
          onConfirm={() => {
            if (!activateTermId) {
              setActivateError(m.activatePickTerm);
              return;
            }
            const target = activateTarget;
            setActivateBusy(true);
            setActivateError("");
            apiActivateSubscription(target.id, activateTermId)
              .then(() => {
                setActivateTarget(null);
                notifySuccess(`${m.activate}: ${target.studentName}`);
                return reload();
              })
              .catch((e) => setActivateError(errorText(e)))
              .finally(() => setActivateBusy(false));
          }}
          onCancel={() => {
            setActivateError("");
            setActivateTarget(null);
          }}
        />
      ) : null}
      {cancelTarget ? (
        <ConfirmDialog
          title={m.cancelTitle}
          tone="danger"
          confirmLabel={m.cancel}
          busy={cancelBusy}
          error={cancelError}
          message={
            <>
              <p className="font-semibold text-slate-900">{cancelTarget.studentName} · {cancelTarget.sku?.name ?? "—"}</p>
              <dl className="mt-2 grid max-w-xs grid-cols-2 gap-1 text-sm">
                <dt className="text-slate-500">{m.cancelSessionsLeft}</dt>
                <dd className="text-right tabular-nums">{cancelTarget.remainingSessions}/{cancelTarget.sessions}</dd>
                <dt className="text-slate-500">{m.colFinal}</dt>
                <dd className="text-right tabular-nums">{formatVnd(cancelTarget.finalPrice)}</dd>
              </dl>
              <ul className="mt-3 list-disc space-y-1 pl-5">
                <li>{m.cancelEffectStatus}</li>
                <li>{m.cancelEffectVoid}</li>
                <li>{m.cancelEffectNoRefund}</li>
              </ul>
            </>
          }
          onConfirm={() => {
            const target = cancelTarget;
            setCancelBusy(true);
            setCancelError("");
            apiCancelSubscription(target.id)
              .then(() => {
                setCancelTarget(null);
                notifySuccess(`${m.cancelDone}: ${target.studentName}`);
                return reload();
              })
              .catch((e) => setCancelError(errorText(e)))
              .finally(() => setCancelBusy(false));
          }}
          onCancel={() => {
            setCancelError("");
            setCancelTarget(null);
          }}
        />
      ) : null}
    </div>
  );
}

function skuToWrite(sku: MaSku): MaSkuWrite {
  return {
    name: sku.name,
    kind: sku.kind,
    sessions: sku.sessions,
    months: sku.months,
    price: sku.price,
    deposit: sku.deposit,
    activationWindowDays: sku.activationWindowDays,
    note: sku.note,
  };
}

function SkuDrawer({
  panel,
  canSku,
  busy,
  onClose,
  onEdit,
  onBackToView,
  onSaved,
  onToggleStatus,
}: {
  panel: { mode: "create" } | { mode: "view" | "edit"; sku: MaSku };
  canSku: boolean;
  busy: boolean;
  onClose: () => void;
  onEdit: () => void;
  onBackToView: () => void;
  onSaved: () => Promise<void>;
  onToggleStatus: () => void;
}) {
  const { t } = useI18n();
  const m = t.pages.subMa;
  const { leaving, requestClose } = useOverlayClose(onClose);
  const sku = panel.mode === "create" ? null : panel.sku;
  const title =
    panel.mode === "create" ? m.skuNew : sku?.name ?? m.skuTitle;
  const KindIcon = sku?.kind === "hold" ? PauseCircle : Package;

  return (
    <CrmDrawerShell leaving={leaving} onClose={requestClose} closeLabel={t.common.close}>
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <IconTile size="md">
            {panel.mode === "create" ? <Package size={20} /> : <KindIcon size={20} />}
          </IconTile>
          <div className="min-w-0">
            <h2 className="truncate text-base font-bold text-slate-900">{title}</h2>
            {sku ? (
              <p className="mt-0.5 font-mono text-xs text-slate-400">{sku.code}</p>
            ) : (
              <p className="mt-0.5 text-xs text-slate-500">{m.skuTitle}</p>
            )}
            {sku ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="info">{sku.kind === "hold" ? m.kindHold : m.kindCourse}</Badge>
                <Badge tone={sku.status === "active" ? "ok" : "neutral"}>
                  {sku.status === "active" ? m.skuActive : m.skuInactive}
                </Badge>
                {panel.mode === "edit" ? <Badge>{m.skuEdit}</Badge> : null}
              </div>
            ) : null}
          </div>
        </div>
        <button type="button" className="rounded-xl p-2 text-slate-500 hover:bg-slate-100" aria-label={t.common.close} onClick={requestClose}>
          <X size={18} />
        </button>
      </div>
      <div className="flex-1 overflow-auto bg-[var(--brand-50)]/40 px-4 py-4">
        {panel.mode === "view" && sku ? (
          <SkuDetailBody sku={sku} />
        ) : (
          <SkuWriteForm
            mode={panel.mode === "edit" ? "edit" : "create"}
            sku={sku ?? undefined}
            plain
            onCancel={onBackToView}
            onSaved={onSaved}
          />
        )}
      </div>
      {panel.mode === "view" && canSku && sku ? (
        <div className="flex flex-wrap gap-2 border-t border-[var(--border)] bg-white px-4 py-3">
          <Button type="button" onClick={onEdit}>{m.skuEdit}</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={onToggleStatus}>
            {sku.status === "active" ? m.skuStop : m.skuResume}
          </Button>
        </div>
      ) : null}
    </CrmDrawerShell>
  );
}

function SkuStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-[var(--border)] bg-white p-3.5">
      <p className="text-xs text-slate-400">{label}</p>
      <p className="mt-1 text-base font-bold tabular-nums text-slate-900">{value}</p>
    </div>
  );
}

function SkuDetailBody({ sku }: { sku: MaSku }) {
  const { t } = useI18n();
  const m = t.pages.subMa;
  const windowLabel =
    sku.activationWindowDays != null
      ? `${sku.activationWindowDays} ${m.skuDaysUnit}`
      : m.skuNoActivationWindow;

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--brand-50)] p-4">
        <p className="text-xs font-semibold text-[var(--brand-600)]">{m.skuPriceShort}</p>
        <p className="mt-1 text-3xl font-bold tabular-nums text-[var(--brand-700)]">{formatVnd(sku.price)}</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <SkuStat label={m.skuSessions} value={String(sku.sessions)} />
        <SkuStat label={m.skuMonths} value={`${sku.months} ${t.pages.monthUnit}`} />
        <SkuStat label={m.skuDepositShort} value={formatVnd(sku.deposit)} />
        <SkuStat label={m.skuActivationShort} value={windowLabel} />
      </div>
      {sku.note ? (
        <div className="rounded-2xl border border-[var(--border)] bg-white p-4 text-sm">
          <p className="text-xs text-slate-400">{t.money.note}</p>
          <p className="mt-1 whitespace-pre-line text-slate-700">{sku.note}</p>
        </div>
      ) : null}
    </div>
  );
}

function SkuWriteForm({
  mode,
  sku,
  plain,
  onCancel,
  onSaved,
}: {
  mode: "create" | "edit";
  sku?: MaSku;
  plain?: boolean;
  onCancel: () => void;
  onSaved: () => Promise<void>;
}) {
  const { t } = useI18n();
  const m = t.pages.subMa;
  const seed = sku ? skuToWrite(sku) : null;
  const [name, setName] = useState(seed?.name ?? "");
  const [kind, setKind] = useState<MaSkuKind>(seed?.kind ?? "course");
  const [sessions, setSessions] = useState(String(seed?.sessions ?? 8));
  const [months, setMonths] = useState(String(seed?.months ?? 1));
  const [price, setPrice] = useState(seed ? String(seed.price) : "");
  const [deposit, setDeposit] = useState(seed && seed.deposit ? String(seed.deposit) : "");
  const [activationWindow, setActivationWindow] = useState(
    seed?.activationWindowDays != null ? String(seed.activationWindowDays) : "",
  );
  const [note, setNote] = useState(seed?.note ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const confirm = useConfirmAction();

  useEffect(() => {
    if (!sku) return;
    const next = skuToWrite(sku);
    setName(next.name);
    setKind(next.kind);
    setSessions(String(next.sessions));
    setMonths(String(next.months));
    setPrice(String(next.price));
    setDeposit(next.deposit ? String(next.deposit) : "");
    setActivationWindow(next.activationWindowDays != null ? String(next.activationWindowDays) : "");
    setNote(next.note);
    setError("");
  }, [sku]);

  const fields = (
      <form
        className={plain ? "grid gap-3" : "mt-3 grid gap-3 md:grid-cols-4"}
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          const payload: MaSkuWrite = {
            name,
            kind,
            sessions: Number(sessions) || 0,
            months: Number(months) || 1,
            price: Number(price) || 0,
            deposit: Number(deposit) || 0,
            activationWindowDays: activationWindow ? Number(activationWindow) : null,
            note,
          };
          confirm.ask(
            {
              title: mode === "edit" ? m.skuEditTitle : "Tạo gói mới?",
              message:
                mode === "edit"
                  ? `${name.trim()} · ${kind === "hold" ? m.kindHold : m.kindCourse} · ${payload.sessions} buổi · ${payload.months} tháng · ${formatVnd(payload.price)}. ${m.skuEditNote}`
                  : `${name.trim()} · ${kind === "hold" ? m.kindHold : m.kindCourse} · ${payload.sessions} buổi · ${payload.months} tháng · ${formatVnd(payload.price)}`,
              confirmLabel: mode === "edit" ? m.skuSave : m.skuNew,
              tone: "primary",
            },
            async () => {
              setBusy(true);
              setError("");
              try {
                if (mode === "edit" && sku) await apiUpdateSku(sku.id, payload);
                else await apiCreateSku(payload);
                notifySuccess(mode === "edit" ? `${m.skuSave}: ${name.trim()}` : `${m.skuNew}: ${name.trim()}`);
                await onSaved();
              } catch (err) {
                setError(errorText(err));
              } finally {
                setBusy(false);
              }
            },
          );
        }}
      >
        {plain ? (
          <>
            <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-white p-4">
              <h3 className="text-sm font-bold text-slate-800">{m.skuGroupInfo}</h3>
              <Field label={m.skuName}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label={m.skuKind}>
                <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as MaSkuKind)}>
                  <option value="course">{m.kindCourse}</option>
                  <option value="hold">{m.kindHold}</option>
                </select>
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label={m.skuSessions}><input className={inputClass} type="number" min={0} value={sessions} onChange={(e) => setSessions(e.target.value)} /></Field>
                <Field label={m.skuMonths}><input className={inputClass} type="number" min={1} value={months} onChange={(e) => setMonths(e.target.value)} /></Field>
              </div>
            </section>
            <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-white p-4">
              <h3 className="text-sm font-bold text-slate-800">{m.skuGroupPrice}</h3>
              <div className="grid grid-cols-2 gap-3">
                <Field label={m.skuPrice}><input className={inputClass} type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
                <Field label={m.skuDeposit}><input className={inputClass} type="number" min={0} value={deposit} onChange={(e) => setDeposit(e.target.value)} /></Field>
              </div>
            </section>
            <section className="space-y-3 rounded-2xl border border-[var(--border)] bg-white p-4">
              <h3 className="text-sm font-bold text-slate-800">{m.skuGroupWindow}</h3>
              <Field label={m.skuActivationWindow}>
                <input
                  className={inputClass}
                  type="number"
                  min={1}
                  placeholder="—"
                  value={activationWindow}
                  onChange={(e) => setActivationWindow(e.target.value)}
                />
              </Field>
              <Field label={t.money.note}><input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
            </section>
          </>
        ) : (
          <>
            <Field label={m.skuName}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label={m.skuKind}>
              <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as MaSkuKind)}>
                <option value="course">{m.kindCourse}</option>
                <option value="hold">{m.kindHold}</option>
              </select>
            </Field>
            <Field label={m.skuSessions}><input className={inputClass} type="number" min={0} value={sessions} onChange={(e) => setSessions(e.target.value)} /></Field>
            <Field label={m.skuMonths}><input className={inputClass} type="number" min={1} value={months} onChange={(e) => setMonths(e.target.value)} /></Field>
            <Field label={m.skuPrice}><input className={inputClass} type="number" min={0} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>
            <Field label={m.skuDeposit}><input className={inputClass} type="number" min={0} value={deposit} onChange={(e) => setDeposit(e.target.value)} /></Field>
            <Field label={m.skuActivationWindow}>
              <input
                className={inputClass}
                type="number"
                min={1}
                placeholder="—"
                value={activationWindow}
                onChange={(e) => setActivationWindow(e.target.value)}
              />
            </Field>
            <Field label={t.money.note}><input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
          </>
        )}
        <div className={plain ? "flex flex-wrap gap-2" : "flex items-end gap-2 md:col-span-4"}>
          <Button type="submit" disabled={busy || !name.trim()}>{mode === "edit" ? m.skuSave : m.skuNew}</Button>
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>{t.confirmDialog.back}</Button>
        </div>
      </form>
  );

  if (plain) {
    return (
      <div>
        {fields}
        {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
        {confirm.dialog}
      </div>
    );
  }

  return (
    <Card className="mt-4 p-4">
      <h3 className="font-semibold">{mode === "edit" ? m.skuEdit : m.skuNew}</h3>
      {fields}
      {error ? <p className="mt-2 text-sm text-rose-700">{error}</p> : null}
      {confirm.dialog}
    </Card>
  );
}

function SellForm({
  skus,
  courses,
  students,
  busy,
  onBusy,
  onError,
  onDone,
}: {
  skus: MaSku[];
  courses: { id: string; name: string }[];
  students: MaStudent[];
  busy: boolean;
  onBusy: (v: boolean) => void;
  onError: (v: string) => void;
  onDone: (text: string) => void;
}) {
  const { t } = useI18n();
  const m = t.pages.subMa;
  const [skuId, setSkuId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [studentName, setStudentName] = useState("");
  const [day, setDay] = useState(() => localDayKey());
  const [discount, setDiscount] = useState("");
  const [promoName, setPromoName] = useState("");
  const [promotionId, setPromotionId] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [points, setPoints] = useState("");
  const [quote, setQuote] = useState<MaQuote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const confirm = useConfirmAction();
  const onQuote = useCallback((next: MaQuote | null, err: string) => {
    setQuote(next);
    setQuoteError(err);
  }, []);

  const sku = skus.find((s) => s.id === skuId);
  const discountNum = Math.max(0, Math.trunc(Number(discount) || 0));
  const listPrice = sku?.price ?? 0;
  const payable = quote ? quote.payable : Math.max(0, listPrice - discountNum);
  const pointsNum = Math.max(0, Math.trunc(Number(points) || 0));
  const codes = promoCode.trim() ? [promoCode.trim().toUpperCase()] : [];

  return (
    <Card className="mt-3 p-4">
      <form
        className="grid gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setLocalError("");
          onError("");
          if (!sku) return setLocalError(m.needSku);
          if (!studentName.trim()) return setLocalError(m.needName);
          if (sku.kind === "course" && !courseId) return setLocalError(m.needCourse);
          if (quoteError) return setLocalError(quoteError);
          confirm.ask(
            {
              title: "Bán gói cho học viên?",
              message: `${studentName.trim()} · ${sku.name} · thanh toán ${formatVnd(payable)}${quote?.discount || discountNum ? ` (đã giảm ${formatVnd(quote?.discount ?? discountNum)})` : ""}. Gói sẽ được ghi vào hồ sơ học viên.`,
              confirmLabel: m.sell,
            },
            async () => {
              onBusy(true);
              try {
                const created = await apiCreateSubscription({
                  skuId: sku.id,
                  courseId,
                  studentId: studentId || undefined,
                  studentName,
                  day,
                  discountAmount: quote ? 0 : discountNum,
                  promotionName: quote?.promotionName || promoName,
                  promotionId: promotionId || undefined,
                  codes,
                  pointsToSpend: pointsNum || undefined,
                  note,
                });
                setStudentId("");
                setStudentName("");
                setDiscount("");
                setPromoName("");
                setPromotionId("");
                setPromoCode("");
                setPoints("");
                setQuote(null);
                setNote("");
                const suffix =
                  created.status === "pending" ? ` · ${m.sellPendingNote}` : "";
                onDone(`${m.sell}: ${studentName.trim()} · ${sku.name}${suffix}`);
              } finally {
                onBusy(false);
              }
            },
          );
        }}
      >
        <div className="grid gap-3 md:grid-cols-4 md:items-end">
          <Field label={m.studentName}>
            {students.length > 0 ? (
              <select
                className={inputClass}
                value={studentId}
                onChange={(e) => {
                  const id = e.target.value;
                  setStudentId(id);
                  const found = students.find((s) => s.id === id);
                  setStudentName(found ? found.name : "");
                }}
              >
                <option value="">{t.common.choose}</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </select>
            ) : (
              <input className={inputClass} value={studentName} onChange={(e) => setStudentName(e.target.value)} />
            )}
          </Field>
          <Field label={t.pages.pack}>
            <select className={inputClass} value={skuId} onChange={(e) => setSkuId(e.target.value)}>
              <option value="">{t.common.choose}</option>
              {skus.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </Field>
          <Field label={t.common.course}>
            <select className={inputClass} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
              <option value="">{t.common.choose}</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </Field>
          <Field label={m.sellDay}>
            <input className={inputClass} type="date" value={day} onChange={(e) => setDay(e.target.value)} />
          </Field>
        </div>
        <MaSellPromoFields
          studentId={studentId}
          courseId={courseId}
          listPrice={listPrice}
          promotionId={promotionId}
          code={promoCode}
          points={points}
          onPromotionId={setPromotionId}
          onCode={setPromoCode}
          onPoints={setPoints}
          onQuote={onQuote}
        />
        <MaQuoteSummary quote={quote} error={quoteError} />
        <div className="grid gap-3 md:grid-cols-4 md:items-end">
          <Field label={m.discount}>
            <input className={inputClass} type="number" min={0} value={discount} disabled={Boolean(promotionId) || pointsNum > 0} onChange={(e) => setDiscount(e.target.value)} />
          </Field>
          <Field label={m.promoName}>
            <input className={inputClass} value={promoName} disabled={Boolean(promotionId)} onChange={(e) => setPromoName(e.target.value)} />
          </Field>
          <Field label={t.money.note}>
            <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button className="min-h-12 w-full" type="submit" disabled={busy || !sku}>
            {m.sell} · {formatVnd(payable)}
          </Button>
        </div>
        {sku ? (
          <dl className="grid max-w-sm grid-cols-2 gap-1 text-sm">
            <dt className="text-slate-500">{m.listPrice}</dt>
            <dd className="text-right tabular-nums">{formatVnd(listPrice)}</dd>
            <dt className="font-semibold">{m.payable}</dt>
            <dd className="text-right font-bold tabular-nums">{formatVnd(payable)}</dd>
          </dl>
        ) : null}
        {localError ? <p className="text-sm text-rose-700">{localError}</p> : null}
      </form>
      {confirm.dialog}
    </Card>
  );
}
