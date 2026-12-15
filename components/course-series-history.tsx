"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Badge } from "@/components/ui";
import {
  fetchMaCourseClasses,
  fetchMaCourseSeries,
  type MaSeriesTerm,
} from "@/lib/api/crm-courses";
import { fill } from "@/lib/copy";
import { useI18n } from "@/lib/i18n";
import { cn, localDayKey } from "@/lib/utils";
import type { StudioClass } from "@/types";

type TermPhase = "past" | "current" | "upcoming";

/** Phase theo lịch: đã qua / đang học / sắp tới (chưa generate → sắp tới). */
export function termPhase(term: MaSeriesTerm, today: string): TermPhase {
  if (!term.classesGenerated) return "upcoming";
  if (term.startDay && term.startDay > today) return "upcoming";
  if (term.endDay && term.endDay < today) return "past";
  if (term.startDay && term.startDay <= today && (!term.endDay || term.endDay >= today)) {
    return "current";
  }
  // Đã generate, thiếu end: còn buổi sắp/đang → đang học; không thì đã qua.
  if (term.upcomingCount + term.ongoingCount > 0) return "current";
  if (term.classCount > 0 && term.completedCount + term.cancelledCount >= term.classCount) {
    return "past";
  }
  return term.isCurrent ? "current" : "past";
}

export function CourseSeriesHistory({
  courseId,
  refreshKey = 0,
  /** Nhúng trong card «Kỳ» — bỏ khung/h2 ngoài. */
  embedded = false,
}: {
  courseId: string;
  refreshKey?: number;
  embedded?: boolean;
}) {
  const { t } = useI18n();
  const [terms, setTerms] = useState<MaSeriesTerm[] | null>(null);
  const [error, setError] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [classesByTerm, setClassesByTerm] = useState<
    Record<string, StudioClass[] | "loading" | "error">
  >({});
  const today = localDayKey();

  const ensureClasses = useCallback(
    (termId: string, generated: boolean) => {
      if (!generated) return;
      setClassesByTerm((prev) => {
        if (prev[termId] !== undefined) return prev;
        void fetchMaCourseClasses(courseId, { termId })
          .then((cls) => setClassesByTerm((p) => ({ ...p, [termId]: cls })))
          .catch(() => setClassesByTerm((p) => ({ ...p, [termId]: "error" })));
        return { ...prev, [termId]: "loading" };
      });
    },
    [courseId],
  );

  const load = useCallback(async () => {
    setError("");
    setClassesByTerm({});
    try {
      const rows = await fetchMaCourseSeries(courseId);
      setTerms(rows);
      const day = localDayKey();
      const focus =
        rows.find((r) => termPhase(r, day) === "current") ??
        rows.find((r) => r.isCurrent) ??
        rows[0];
      setOpenId(focus?.id ?? null);
      if (focus) void ensureClasses(focus.id, focus.classesGenerated);
    } catch (e) {
      setTerms([]);
      setError(e instanceof Error ? e.message : t.common.fail);
    }
  }, [courseId, ensureClasses, t.common.fail]);

  useEffect(() => {
    void load();
  }, [load, refreshKey]);

  if (terms === null) {
    if (embedded) {
      return <p className="mt-4 border-t border-[var(--border)] pt-4 text-sm text-slate-500">{t.common.loading}</p>;
    }
    return (
      <section className="mt-3 rounded-2xl border border-[var(--border)] bg-white px-4 py-4 text-sm text-slate-500">
        {t.common.loading}
      </section>
    );
  }
  if (error) {
    if (embedded) {
      return <p className="mt-4 border-t border-[var(--border)] pt-4 text-sm text-rose-600">{error}</p>;
    }
    return (
      <section className="mt-3 rounded-2xl border border-[var(--border)] bg-white px-4 py-4 text-sm text-rose-600">
        {error}
      </section>
    );
  }
  if (terms.length === 0) return null;

  const phaseLabel = (phase: TermPhase) =>
    phase === "past"
      ? t.catalog.seriesPhasePast
      : phase === "upcoming"
        ? t.catalog.seriesPhaseUpcoming
        : t.catalog.seriesPhaseCurrent;

  const phaseTone = (phase: TermPhase): "neutral" | "info" | "warn" =>
    phase === "past" ? "neutral" : phase === "upcoming" ? "warn" : "info";

  const body = (
    <>
      <div
        className={cn(
          "flex flex-wrap items-baseline justify-between gap-2",
          embedded && "mt-4 border-t border-[var(--border)] pt-4",
        )}
      >
        {embedded ? (
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            {t.catalog.seriesHistory}
          </h3>
        ) : (
          <h2 className="crm-section-title">{t.catalog.seriesHistory}</h2>
        )}
        <p className="text-xs text-slate-400">
          {fill(t.catalog.seriesHistoryCount, { n: terms.length })}
        </p>
      </div>

      <ol className="mt-3 space-y-2">
        {terms.map((term) => {
          const phase = termPhase(term, today);
          const open = openId === term.id;
          const schedule = [term.startDay || "—", term.endDay ? `→ ${term.endDay}` : null]
            .filter(Boolean)
            .join(" ");
          const statusBits = [
            term.completedCount > 0
              ? fill(t.catalog.seriesClassCompleted, { n: term.completedCount })
              : null,
            term.upcomingCount + term.ongoingCount > 0
              ? fill(t.catalog.seriesClassUpcoming, {
                  n: term.upcomingCount + term.ongoingCount,
                })
              : null,
            term.cancelledCount > 0
              ? fill(t.catalog.seriesClassCancelled, { n: term.cancelledCount })
              : null,
          ].filter(Boolean);

          return (
            <li
              key={term.id}
              className={cn(
                "rounded-xl border border-[var(--border)]",
                phase === "current" && "border-[var(--brand-300)] bg-[var(--brand-50)]",
                phase === "past" && "bg-slate-50/80 opacity-90",
                phase === "upcoming" && "bg-white",
              )}
            >
              <div className="flex flex-wrap items-start gap-2 px-3 py-3">
                <button
                  type="button"
                  className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-black/5"
                  aria-expanded={open}
                  aria-label={t.catalog.seriesToggleClasses}
                  onClick={() => {
                    if (open) {
                      setOpenId(null);
                      return;
                    }
                    setOpenId(term.id);
                    void ensureClasses(term.id, term.classesGenerated);
                  }}
                >
                  <ChevronDown
                    size={16}
                    className={cn("transition-transform", open ? "rotate-0" : "-rotate-90")}
                  />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        "text-sm font-bold",
                        phase === "past" ? "text-slate-600" : "text-slate-900",
                      )}
                    >
                      {term.seriesTerm != null
                        ? fill(t.catalog.seriesTerm, { n: term.seriesTerm })
                        : term.name}
                    </span>
                    <Badge tone={phaseTone(phase)}>{phaseLabel(phase)}</Badge>
                    {!term.classesGenerated ? (
                      <Badge tone="warn">{t.catalog.genNeedBadge}</Badge>
                    ) : (
                      <Badge tone="ok">
                        {fill(t.catalog.seriesClassTotal, { n: term.classCount })}
                      </Badge>
                    )}
                    {!term.active ? (
                      <Badge tone="warn">{t.pages.pausedCourse}</Badge>
                    ) : null}
                  </div>
                  <p className="mt-1 text-xs tabular-nums text-slate-500">
                    {schedule}
                    {statusBits.length > 0 ? ` · ${statusBits.join(" · ")}` : ""}
                  </p>
                </div>
              </div>

              {open ? (
                <div className="border-t border-[var(--border)] px-3 py-3">
                  {!term.classesGenerated ? (
                    <p className="text-sm text-slate-500">{t.catalog.seriesNoClasses}</p>
                  ) : classesByTerm[term.id] === "loading" || classesByTerm[term.id] === undefined ? (
                    <p className="text-sm text-slate-500">{t.common.loading}</p>
                  ) : classesByTerm[term.id] === "error" ? (
                    <p className="text-sm text-rose-600">{t.common.fail}</p>
                  ) : (classesByTerm[term.id] as StudioClass[]).length === 0 ? (
                    <p className="text-sm text-slate-500">{t.catalog.seriesNoClasses}</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {(classesByTerm[term.id] as StudioClass[]).map((c) => (
                        <li
                          key={c.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white/80 px-2.5 py-2 text-sm"
                        >
                          <span className="tabular-nums text-slate-800">
                            <span className="font-semibold text-slate-500">#{c.index}</span>
                            <span className="mx-1.5 text-slate-300">·</span>
                            {c.day} · {c.start}–{c.end}
                          </span>
                          <Badge
                            tone={
                              c.status === "cancelled"
                                ? "danger"
                                : c.status === "completed"
                                  ? "neutral"
                                  : "ok"
                            }
                          >
                            {c.status}
                          </Badge>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </>
  );

  if (embedded) return <div>{body}</div>;
  return (
    <section className="mt-3 rounded-2xl border border-[var(--border)] bg-white p-4 md:p-5">
      {body}
    </section>
  );
}
