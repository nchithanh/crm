"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useConfirmAction } from "@/components/confirm-action";
import { Badge, Button, Card, Field, inputClass } from "@/components/ui";
import { canManageSku, canSellSubscription } from "@/lib/access";
import { useMaCatalogData } from "@/lib/hooks/use-ma-catalog-data";
import { useI18n } from "@/lib/i18n";
import { apiCreateSku, apiSetSkuStatus, fetchMaSkus, type MaSku, type MaSkuKind } from "@/lib/api/crm-skus";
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

  const courseName = useMemo(() => new Map(courses.map((c) => [c.id, c.name])), [courses]);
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
        <h2 className="text-base font-bold">{m.skuTitle}</h2>
        {canSku ? <SkuCreateForm onCreated={reload} /> : null}
        <div className="mt-3 grid gap-3 md:grid-cols-3">
          {skus.map((s) => (
            <Card key={s.id} className="p-4">
              <p className="text-sm text-slate-500">
                {s.kind === "hold" ? m.kindHold : m.kindCourse} · {s.sessions} {t.pages.sessions} · {s.months} {t.pages.monthUnit}
              </p>
              <h3 className="text-lg font-bold">{s.name}</h3>
              <p className="mt-1 text-xs text-slate-400">{s.code}</p>
              <p className="mt-2 text-2xl font-bold text-[var(--brand-600)]">{formatVnd(s.price)}</p>
              <div className="mt-2 flex items-center justify-between gap-2">
                <Badge tone={s.status === "active" ? "ok" : "neutral"}>
                  {s.status === "active" ? m.skuActive : m.skuInactive}
                </Badge>
                {canSku ? (
                  <Button
                    variant="outline"
                    type="button"
                    disabled={busy}
                    onClick={() => {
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
                            await reload();
                          } finally {
                            setBusy(false);
                          }
                        },
                      );
                    }}
                  >
                    {s.status === "active" ? m.skuStop : m.skuResume}
                  </Button>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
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

function SkuCreateForm({ onCreated }: { onCreated: () => Promise<void> }) {
  const { t } = useI18n();
  const m = t.pages.subMa;
  const [name, setName] = useState("");
  const [kind, setKind] = useState<MaSkuKind>("course");
  const [sessions, setSessions] = useState("8");
  const [months, setMonths] = useState("1");
  const [price, setPrice] = useState("");
  const [deposit, setDeposit] = useState("");
  const [activationWindow, setActivationWindow] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const confirm = useConfirmAction();

  return (
    <Card className="mt-4 p-4">
      <h3 className="font-semibold">{m.skuNew}</h3>
      <form
        className="mt-3 grid gap-3 md:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          confirm.ask(
            {
              title: "Tạo gói mới?",
              message: `${name.trim()} · ${kind === "hold" ? m.kindHold : m.kindCourse} · ${Number(sessions) || 0} buổi · ${Number(months) || 1} tháng · ${formatVnd(Number(price) || 0)}`,
              confirmLabel: m.skuNew,
            },
            async () => {
              setBusy(true);
              try {
                await apiCreateSku({
                  name,
                  kind,
                  sessions: Number(sessions) || 0,
                  months: Number(months) || 1,
                  price: Number(price) || 0,
                  deposit: Number(deposit) || 0,
                  activationWindowDays: activationWindow ? Number(activationWindow) : null,
                  note,
                });
                setName("");
                setPrice("");
                setDeposit("");
                setNote("");
                await onCreated();
              } finally {
                setBusy(false);
              }
            },
          );
        }}
      >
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
        <div className="flex items-end">
          <Button type="submit" disabled={busy || !name.trim()}>{m.skuNew}</Button>
        </div>
      </form>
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
  const [note, setNote] = useState("");
  const [localError, setLocalError] = useState("");
  const confirm = useConfirmAction();

  const sku = skus.find((s) => s.id === skuId);
  const discountNum = Math.max(0, Math.trunc(Number(discount) || 0));
  const listPrice = sku?.price ?? 0;
  const payable = Math.max(0, listPrice - discountNum);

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
          confirm.ask(
            {
              title: "Bán gói cho học viên?",
              message: `${studentName.trim()} · ${sku.name} · thanh toán ${formatVnd(payable)}${discountNum ? ` (đã giảm ${formatVnd(discountNum)})` : ""}. Gói sẽ được ghi vào hồ sơ học viên.`,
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
                  discountAmount: discountNum,
                  promotionName: promoName,
                  note,
                });
                setStudentId("");
                setStudentName("");
                setDiscount("");
                setPromoName("");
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
        <div className="grid gap-3 md:grid-cols-4 md:items-end">
          <Field label={m.discount}>
            <input className={inputClass} type="number" min={0} value={discount} onChange={(e) => setDiscount(e.target.value)} />
          </Field>
          <Field label={m.promoName}>
            <input className={inputClass} value={promoName} onChange={(e) => setPromoName(e.target.value)} />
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
