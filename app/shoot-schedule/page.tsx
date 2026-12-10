"use client";

import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CalendarDays, ExternalLink, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { CalendarSkeleton } from "@/components/skeletons";
import { Badge, Button, Card, Field, inputClass } from "@/components/ui";
import { CrmDrawerShell, useOverlayClose } from "@/components/crm-overlay";
import { useConfirmAction } from "@/components/confirm-action";
import { isMaStudioMode } from "@/lib/access";
import { fill } from "@/lib/copy";
import { db } from "@/lib/db";
import { useI18n } from "@/lib/i18n";
import {
  SHOOT_BRANCHES,
  SHOOT_MONTHS,
  SHOOT_YEAR,
  type ClassShoot,
  type ShootBranch,
  type ShootMonth,
  type ShootStatus,
} from "@/lib/shoot-schedule-data";
import { ensureShootSeed, isValidShootDate } from "@/lib/shoot-schedule-store";
import { fetchMaCourses, type MaCourse } from "@/lib/api/crm-courses";
import { fetchMaShoots } from "@/lib/api/crm-shoot-schedule";
import { fetchMaTeachers } from "@/lib/api/crm-teachers";
import {
  SHOOT_CHANGED_EVENT,
  deleteShootAny,
  saveShootAny,
  setShootStatusAny,
} from "@/lib/shoot-schedule-ops";
import { cn } from "@/lib/utils";
import { useAccessStore } from "@/stores/access-store";
import { useAuthStore } from "@/stores/auth-store";
import type { User } from "@/types";

type Tab = "classes" | "schedule";
type BranchFilter = "all" | ShootBranch;
type StatusFilter = "all" | ShootStatus;
type DrawerState = { mode: "view" | "edit"; id: string } | { mode: "create" } | null;

/** Sắp theo ngày + giờ; dòng chưa xếp ngày xuống cuối theo STT. */
function compareShoot(a: ClassShoot, b: ClassShoot) {
  if (a.date && b.date) return a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? "");
  if (a.date) return -1;
  if (b.date) return 1;
  return (a.stt ?? 999) - (b.stt ?? 999);
}

const BADGE_TONE: Record<ShootStatus, "ok" | "danger" | "info" | "neutral"> = {
  planned: "info",
  done: "ok",
  cancelled: "danger",
  unscheduled: "neutral",
};

const CHIP_TONE: Record<ShootStatus, string> = {
  planned: "border-[var(--brand-200)] bg-[var(--brand-50)] text-[var(--brand-700)] hover:bg-[var(--brand-100)]",
  done: "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100",
  cancelled: "border-rose-200 bg-rose-50 text-rose-700 line-through hover:bg-rose-100",
  unscheduled: "border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100",
};

function ShootChip({ row, onSelect }: { row: ClassShoot; onSelect: (id: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(row.id)}
      title={`${row.time ?? ""} ${row.teacher}${row.className ? ` · ${row.className}` : ""}`.trim()}
      className={cn(
        "block w-full min-w-0 rounded-lg border px-1.5 py-1 text-left text-xs font-semibold transition",
        CHIP_TONE[row.status],
      )}
    >
      <span className="block truncate">
        {row.time ? <span className="tabular-nums">{row.time} </span> : null}
        {row.teacher}
      </span>
      {row.className ? <span className="block truncate font-medium opacity-80">{row.className}</span> : null}
    </button>
  );
}

/** Dạng lịch tháng (năm 2026): lưới 7 cột T2–CN; buổi chưa xếp ngày nằm trên lưới. */
function ScheduleBoard({
  month,
  rows,
  locale,
  unscheduledLabel,
  onSelect,
}: {
  month: ShootMonth;
  rows: ClassShoot[];
  locale: string;
  unscheduledLabel: string;
  onSelect: (id: string) => void;
}) {
  const byDate = new Map<string, ClassShoot[]>();
  for (const r of rows) {
    if (!r.date) continue;
    const list = byDate.get(r.date) ?? [];
    list.push(r);
    byDate.set(r.date, list);
  }
  for (const list of byDate.values()) list.sort((a, b) => (a.time ?? "").localeCompare(b.time ?? ""));

  const unscheduled = rows.filter((r) => !r.date).sort((a, b) => (a.stt ?? 999) - (b.stt ?? 999));

  // Thứ 2 = cột đầu (getDay: CN=0 → 6)
  const firstCol = (new Date(SHOOT_YEAR, month - 1, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(SHOOT_YEAR, month, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: firstCol }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  // 5/1/2026 là thứ 2 — dùng để lấy tên thứ theo locale.
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Date(2026, 0, 5 + i).toLocaleDateString(locale, { weekday: "short" }),
  );

  return (
    <div className="space-y-3">
      {unscheduled.length > 0 ? (
        <Card className="p-3">
          <p className="crm-kpi-label mb-2 text-slate-500">
            {unscheduledLabel} · {unscheduled.length.toLocaleString(locale)}
          </p>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3 lg:grid-cols-4">
            {unscheduled.map((r) => (
              <ShootChip key={r.id} row={r} onSelect={onSelect} />
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <div className="grid min-w-[46rem] grid-cols-7 border-b border-[var(--border)] bg-slate-50/80">
            {weekdays.map((w) => (
              <div key={w} className="px-2 py-2 text-center text-xs font-semibold text-slate-500">
                {w}
              </div>
            ))}
          </div>
          <div className="grid min-w-[46rem] grid-cols-7">
            {cells.map((d, i) => {
              if (d === null) {
                return <div key={`pad-${i}`} className="min-h-24 border-r border-b border-[var(--border)] bg-slate-50/50" />;
              }
              const iso = `${SHOOT_YEAR}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
              const items = byDate.get(iso) ?? [];
              return (
                <div key={iso} className="min-h-24 space-y-1 border-r border-b border-[var(--border)] p-1.5">
                  <p className="text-xs font-semibold text-slate-400 tabular-nums">{d}</p>
                  {items.map((r) => (
                    <ShootChip key={r.id} row={r} onSelect={onSelect} />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}

/** Form thêm / sửa buổi quay (dùng trong drawer). */
type ConfirmGuard = ReturnType<typeof useConfirmAction>;

function ShootForm({
  initial,
  defaultMonth,
  guard,
  onDone,
  onCancel,
}: {
  initial: ClassShoot | null;
  defaultMonth: ShootMonth;
  /** Popup xác nhận do `ShootDrawer` render (ngoài khung drawer). */
  guard: ConfirmGuard;
  onDone: (row: ClassShoot) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const maMode = isMaStudioMode();
  const [teacher, setTeacher] = useState(initial?.teacher ?? "");
  const [className, setClassName] = useState(initial?.className ?? "");
  const [courseId, setCourseId] = useState(initial?.courseId ?? "");
  const [date, setDate] = useState(initial?.date ?? "");
  const [time, setTime] = useState(initial?.time ?? "");
  const [branch, setBranch] = useState<ShootBranch | "">(initial?.branch ?? "");
  const [status, setStatus] = useState<ShootStatus>(initial?.status ?? (initial?.date ? "planned" : "unscheduled"));
  const [clipUrl, setClipUrl] = useState(initial?.clipUrl ?? "");
  const [song, setSong] = useState(initial?.song ?? "");
  const [music, setMusic] = useState(initial?.music ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [courses, setCourses] = useState<MaCourse[]>([]);
  const [teachers, setTeachers] = useState<User[]>([]);

  useEffect(() => {
    if (!maMode) return;
    let cancelled = false;
    void Promise.all([fetchMaCourses().catch(() => [] as MaCourse[]), fetchMaTeachers().catch(() => [] as User[])]).then(
      ([c, u]) => {
        if (cancelled) return;
        setCourses(c);
        setTeachers(u);
      },
    );
    return () => {
      cancelled = true;
    };
  }, [maMode]);

  function applyCourse(nextId: string) {
    setCourseId(nextId);
    if (!nextId) return;
    const course = courses.find((c) => c.id === nextId);
    if (!course) return;
    setClassName(course.name);
    const teacherName = teachers.find((u) => u.id === course.teacherId)?.name?.trim();
    if (teacherName) setTeacher(teacherName);
  }

  async function onSubmit() {
    if (busy) return;
    if (!teacher.trim()) {
      setError(t.shoot.errTeacher);
      return;
    }
    if (date && !isValidShootDate(date)) {
      setError(t.shoot.errDate);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const row = await saveShootAny(
        initial?.id ?? null,
        {
          teacher,
          className,
          courseId: maMode ? courseId || null : undefined,
          date: date || undefined,
          time: time || undefined,
          branch: branch || undefined,
          status,
          clipUrl,
          song,
          music,
        },
        defaultMonth,
      );
      onDone(row);
    } finally {
      setBusy(false);
    }
  }

  const statusOptions: ShootStatus[] = ["planned", "done", "cancelled", "unscheduled"];
  const statusText = (s: ShootStatus) =>
    s === "planned" ? t.shoot.statusPlanned : s === "done" ? t.shoot.statusDone : s === "cancelled" ? t.shoot.statusCancel : t.shoot.statusUnscheduled;

  /** Validate trước, rồi hỏi xác nhận; lưu thực hiện trong `onSubmit`. */
  function askSubmit() {
    if (!teacher.trim()) {
      setError(t.shoot.errTeacher);
      return;
    }
    if (date && !isValidShootDate(date)) {
      setError(t.shoot.errDate);
      return;
    }
    guard.ask(
      {
        title: initial?.id ? "Lưu thay đổi lịch quay?" : "Tạo lịch quay mới?",
        message: `${teacher.trim()}${className.trim() ? ` · ${className.trim()}` : ""}${date ? ` · ${date}` : " · chưa có ngày"}`,
        confirmLabel: t.shoot.save,
      },
      onSubmit,
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        askSubmit();
      }}
    >
      {maMode ? (
        <Field label={t.shoot.fCourse}>
          <select className={inputClass} value={courseId} onChange={(e) => applyCourse(e.target.value)}>
            <option value="">{t.shoot.fCourseNone}</option>
            {courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.code ? `${c.code} · ` : ""}
                {c.name}
                {c.studentCount > 0 ? ` (${c.studentCount})` : ""}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-slate-500">{t.shoot.fCourseHint}</p>
        </Field>
      ) : null}
      <Field label={`${t.shoot.fTeacher} *`}>
        <input className={inputClass} value={teacher} onChange={(e) => setTeacher(e.target.value)} />
      </Field>
      <Field label={t.shoot.fClass}>
        <input className={inputClass} value={className} onChange={(e) => setClassName(e.target.value)} />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.shoot.fDate}>
          <input
            type="date"
            className={inputClass}
            value={date}
            min={`${SHOOT_YEAR}-09-01`}
            max={`${SHOOT_YEAR}-12-31`}
            onChange={(e) => setDate(e.target.value)}
          />
        </Field>
        <Field label={t.shoot.fTime}>
          <input type="time" className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} disabled={!date} />
        </Field>
      </div>
      <p className="-mt-2 text-xs text-slate-500">{t.shoot.fDateHint}</p>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t.shoot.fBranch}>
          <select className={inputClass} value={branch} onChange={(e) => setBranch(e.target.value as ShootBranch | "")}>
            <option value="">{t.shoot.fBranchNone}</option>
            {SHOOT_BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t.shoot.fStatus}>
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as ShootStatus)}>
            {statusOptions.map((s) => (
              <option key={s} value={s}>
                {statusText(s)}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field label={t.shoot.fClip}>
        <input className={inputClass} value={clipUrl} onChange={(e) => setClipUrl(e.target.value)} placeholder="https://drive.google.com/…" />
      </Field>
      <Field label={t.shoot.fSong}>
        <input className={inputClass} value={song} onChange={(e) => setSong(e.target.value)} />
      </Field>
      <Field label={t.shoot.fMusic}>
        <input className={inputClass} value={music} onChange={(e) => setMusic(e.target.value)} />
      </Field>
      {error ? <p className="text-sm text-rose-600">{error}</p> : null}
      <div className="flex gap-2 pt-1">
        <Button type="submit" busy={busy} disabled={busy}>
          {t.shoot.save}
        </Button>
        <Button type="button" variant="ghost" onClick={onCancel}>
          {t.shoot.cancel}
        </Button>
      </div>
    </form>
  );
}

/**
 * Drawer tạo / xem / sửa. Được mount mỗi lần mở (page render có điều kiện),
 * nên `useOverlayClose` luôn bắt đầu với trạng thái đóng = false.
 */
function ShootDrawer({
  drawer,
  selected,
  canEdit,
  month,
  onOpen,
  onClose,
  onMonthChange,
  statusLabel,
  dateLabel,
}: {
  drawer: NonNullable<DrawerState>;
  selected: ClassShoot | null;
  canEdit: boolean;
  month: ShootMonth;
  onOpen: (next: DrawerState) => void;
  onClose: () => void;
  onMonthChange: (m: ShootMonth) => void;
  statusLabel: (s: ShootStatus) => string;
  dateLabel: (iso: string | undefined, long?: boolean) => string | null;
}) {
  const { t } = useI18n();
  const drawerClose = useOverlayClose(onClose);
  const guard = useConfirmAction();

  function askStatus(id: string, status: ShootStatus, label: string) {
    guard.ask(
      {
        title: `${label}?`,
        message: selected ? `${selected.teacher} · ${selected.className}` : undefined,
        confirmLabel: label,
      },
      () => setShootStatusAny(id, status),
    );
  }

  function askDelete(row: ClassShoot) {
    guard.ask(
      {
        title: "Xóa lịch quay?",
        message: `${row.teacher} · ${row.className} sẽ bị xóa khỏi lịch.`,
        confirmLabel: t.shoot.remove,
        tone: "danger",
      },
      async () => {
        await deleteShootAny(row.id);
        onClose();
      },
    );
  }

  return (
    <>
    <CrmDrawerShell leaving={drawerClose.leaving} onClose={drawerClose.requestClose} closeLabel={t.common.close}>
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
        <h2 className="text-base font-semibold">
          {drawer.mode === "create"
            ? t.shoot.formTitleAdd
            : drawer.mode === "edit"
              ? t.shoot.formTitleEdit
              : t.shoot.drawerTitle}
        </h2>
        <Button type="button" variant="ghost" onClick={drawerClose.requestClose}>
          {t.common.close}
        </Button>
      </div>

      <div className="overflow-y-auto p-4">
        {drawer.mode === "create" ? (
          <ShootForm
            initial={null}
            defaultMonth={month}
            guard={guard}
            onCancel={drawerClose.requestClose}
            onDone={(row) => {
              onMonthChange(row.month);
              onClose();
            }}
          />
        ) : null}

        {drawer.mode === "edit" && selected ? (
          <ShootForm
            initial={selected}
            defaultMonth={selected.month}
            guard={guard}
            onCancel={() => onOpen({ mode: "view", id: selected.id })}
            onDone={() => onOpen({ mode: "view", id: selected.id })}
          />
        ) : null}

        {drawer.mode === "view" && selected ? (
          <div className="space-y-4">
            <div>
              <p className="crm-kpi-label text-slate-500">{t.shoot.colTeacher}</p>
              <p className="crm-kpi-title mt-0.5 text-[var(--foreground)]">{selected.teacher}</p>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-slate-500">{t.shoot.colClass}</dt>
                <dd className="mt-0.5 font-medium">{selected.className || t.shoot.dash}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.shoot.fCourse}</dt>
                <dd className="mt-0.5 font-medium">
                  {selected.courseName || selected.courseCode
                    ? `${selected.courseCode ? `${selected.courseCode} · ` : ""}${selected.courseName ?? ""}`.trim()
                    : t.shoot.fCourseNone}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.shoot.colBranch}</dt>
                <dd className="mt-0.5 font-medium">{selected.branch ?? t.shoot.dash}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.shoot.colDate}</dt>
                <dd className="mt-0.5 font-medium">{dateLabel(selected.date, true) ?? t.shoot.statusUnscheduled}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.shoot.colTime}</dt>
                <dd className="mt-0.5 font-medium tabular-nums">{selected.time ?? t.shoot.dash}</dd>
              </div>
              <div>
                <dt className="text-slate-500">{t.shoot.colStatus}</dt>
                <dd className="mt-0.5">
                  <Badge tone={BADGE_TONE[selected.status]}>{statusLabel(selected.status)}</Badge>
                </dd>
              </div>
            </dl>

            <div className="space-y-2 border-t border-[var(--border)] pt-4 text-sm">
              <p>
                <span className="text-slate-500">{t.shoot.drawerSong}: </span>
                {selected.song ? <span>{selected.song}</span> : <span className="text-slate-400">{t.shoot.notUpdated}</span>}
              </p>
              <p>
                <span className="text-slate-500">{t.shoot.drawerMusic}: </span>
                {selected.music ? <span>{selected.music}</span> : <span className="text-slate-400">{t.shoot.notUpdated}</span>}
              </p>
            </div>

            {selected.clipUrl ? (
              <a
                href={selected.clipUrl}
                target="_blank"
                rel="noreferrer"
                className="crm-btn-elev inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand-500)] px-4 text-sm font-semibold text-white hover:bg-[var(--brand-600)]"
              >
                <ExternalLink className="size-4" aria-hidden />
                {t.shoot.openClip}
              </a>
            ) : (
              <p className="text-sm text-slate-400">{t.shoot.noClip}</p>
            )}

            {canEdit ? (
              <div className="space-y-3 border-t border-[var(--border)] pt-4">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!selected.date || selected.status === "done"}
                    onClick={() => askStatus(selected.id, "done", t.shoot.setDone)}
                  >
                    {t.shoot.setDone}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!selected.date || selected.status === "cancelled"}
                    onClick={() => askStatus(selected.id, "cancelled", t.shoot.setCancel)}
                  >
                    {t.shoot.setCancel}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={!selected.date}
                    onClick={() => askStatus(selected.id, "unscheduled", t.shoot.setUnscheduled)}
                  >
                    {t.shoot.setUnscheduled}
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" onClick={() => onOpen({ mode: "edit", id: selected.id })}>
                    <Pencil className="size-4" aria-hidden />
                    {t.shoot.edit}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    className="text-rose-600 hover:bg-rose-50"
                    onClick={() => askDelete(selected)}
                  >
                    <Trash2 className="size-4" aria-hidden />
                    {t.shoot.remove}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </CrmDrawerShell>
    {guard.dialog}
    </>
  );
}

export default function ShootSchedulePage() {
  const { lang, t } = useI18n();
  const locale = lang === "en" ? "en-US" : "vi-VN";
  const role = useAuthStore((s) => s.user?.role);
  const maMode = isMaStudioMode();
  // Quyền đọc/sửa theo ma trận (menu `shootSchedule`); boss luôn true. Subscribe để đổi ma trận cập nhật ngay.
  const canEdit = useAccessStore((s) => s.hasNav(role, "shootSchedule"));

  const [tab, setTab] = useState<Tab>("classes");
  const [month, setMonth] = useState<ShootMonth>(12);
  const [branch, setBranch] = useState<BranchFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [drawer, setDrawer] = useState<DrawerState>(null);

  const [maShoots, setMaShoots] = useState<ClassShoot[]>([]);
  const [maLoading, setMaLoading] = useState(maMode);
  const [maReload, setMaReload] = useState(0);

  useEffect(() => {
    if (!maMode) void ensureShootSeed();
  }, [maMode]);

  useEffect(() => {
    const bump = () => setMaReload((n) => n + 1);
    window.addEventListener(SHOOT_CHANGED_EVENT, bump);
    return () => window.removeEventListener(SHOOT_CHANGED_EVENT, bump);
  }, []);

  useEffect(() => {
    if (!maMode) {
      setMaLoading(false);
      return;
    }
    let alive = true;
    setMaLoading(true);
    void fetchMaShoots()
      .then((rows) => {
        if (alive) setMaShoots(rows);
      })
      .catch(() => {
        if (alive) setMaShoots([]);
      })
      .finally(() => {
        if (alive) setMaLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [maMode, maReload]);

  const demoShoots = useLiveQuery(() => (maMode ? [] : db.shootSchedules.toArray()), [maMode]) ?? [];
  const allShoots = maMode ? maShoots : demoShoots;

  const monthRows = useMemo(
    () => allShoots.filter((r) => r.month === month).sort(compareShoot),
    [allShoots, month],
  );

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return monthRows.filter((r) => {
      if (branch !== "all" && r.branch !== branch) return false;
      if (status !== "all" && r.status !== status) return false;
      if (q && !`${r.teacher} ${r.className}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [monthRows, branch, status, query]);

  const kpi = useMemo(
    () => ({
      total: monthRows.length,
      scheduled: monthRows.filter((r) => r.date).length,
      done: monthRows.filter((r) => r.status === "done").length,
      cancelled: monthRows.filter((r) => r.status === "cancelled").length,
    }),
    [monthRows],
  );

  const selected = drawer && drawer.mode !== "create" ? allShoots.find((r) => r.id === drawer.id) ?? null : null;

  function openDrawer(next: DrawerState) {
    setDrawer(next);
  }

  function closeDrawer() {
    setDrawer(null);
  }

  function statusLabel(s: ShootStatus) {
    if (s === "planned") return t.shoot.statusPlanned;
    if (s === "done") return t.shoot.statusDone;
    if (s === "cancelled") return t.shoot.statusCancel;
    return t.shoot.statusUnscheduled;
  }

  function dateLabel(iso: string | undefined, long = false) {
    if (!iso) return null;
    return new Date(`${iso}T00:00:00`).toLocaleDateString(
      locale,
      long
        ? { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" }
        : { weekday: "short", day: "2-digit", month: "2-digit" },
    );
  }

  const kpiCards = [
    { label: t.shoot.kpiTotal, value: kpi.total, tone: "text-[var(--foreground)]" },
    { label: t.shoot.kpiScheduled, value: kpi.scheduled, tone: "text-[var(--brand-600)]" },
    { label: t.shoot.kpiDone, value: kpi.done, tone: "text-emerald-600" },
    { label: t.shoot.kpiCancel, value: kpi.cancelled, tone: "text-rose-600" },
  ];

  if (maMode && maLoading && allShoots.length === 0) {
    return <CalendarSkeleton />;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="crm-page-title">{t.shoot.title}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">{t.shoot.lead}</p>
        </div>
        {canEdit ? (
          <Button type="button" onClick={() => openDrawer({ mode: "create" })}>
            <Plus className="size-4" aria-hidden />
            {t.shoot.add}
          </Button>
        ) : null}
      </div>
      {!canEdit ? (
        <p className="text-sm text-slate-500">{maMode ? t.shoot.maReadOnly : t.shoot.readOnly}</p>
      ) : null}

      <div role="tablist" aria-label={t.shoot.title} className="flex flex-wrap gap-2">
        {(
          [
            { id: "classes", label: t.shoot.tabClasses },
            { id: "schedule", label: t.shoot.tabSchedule },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => setTab(item.id)}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition",
              tab === item.id
                ? "bg-[var(--brand-500)] text-white crm-btn-elev"
                : "bg-white text-slate-600 ring-1 ring-[var(--border)] hover:bg-[var(--brand-50)]",
            )}
          >
            {item.id === "schedule" ? <CalendarDays className="size-4" aria-hidden /> : null}
            {item.label}
          </button>
        ))}
      </div>

      <div key="board" className="crm-tab-panel space-y-3">
        <div role="group" aria-label={t.shoot.title} className="flex flex-wrap gap-2">
          {SHOOT_MONTHS.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={month === m}
              onClick={() => setMonth(m)}
              className={cn(
                "h-9 rounded-xl px-3.5 text-sm font-semibold tabular-nums transition",
                month === m
                  ? "bg-[var(--brand-100)] text-[var(--brand-700)] ring-1 ring-[var(--brand-300)]"
                  : "bg-white text-slate-600 ring-1 ring-[var(--border)] hover:bg-[var(--brand-50)]",
              )}
            >
              {fill(t.shoot.month, { n: m.toString().padStart(2, "0") })}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {kpiCards.map((k) => (
            <Card key={k.label} className="p-3">
              <p className="crm-kpi-label text-slate-500">{k.label}</p>
              <p className={cn("crm-kpi-value mt-1", k.tone)}>{k.value.toLocaleString(locale)}</p>
            </Card>
          ))}
        </div>

        <div className="grid gap-2 md:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="relative min-w-0">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
            <input
              className={cn(inputClass, "pl-9")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.shoot.search}
              aria-label={t.shoot.search}
            />
          </div>
          <select className={inputClass} value={branch} onChange={(e) => setBranch(e.target.value as BranchFilter)} aria-label={t.shoot.branch}>
            <option value="all">{t.shoot.allBranches}</option>
            {SHOOT_BRANCHES.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} aria-label={t.shoot.status}>
            <option value="all">{t.shoot.allStatus}</option>
            <option value="planned">{t.shoot.statusPlanned}</option>
            <option value="done">{t.shoot.statusDone}</option>
            <option value="cancelled">{t.shoot.statusCancel}</option>
            <option value="unscheduled">{t.shoot.statusUnscheduled}</option>
          </select>
        </div>

        {tab === "schedule" ? (
          <ScheduleBoard
            month={month}
            rows={rows}
            locale={locale}
            unscheduledLabel={t.shoot.statusUnscheduled}
            onSelect={(id) => openDrawer({ mode: "view", id })}
          />
        ) : (
          <Card className="overflow-hidden">
            {rows.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">{t.shoot.empty}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[46rem] text-left text-sm">
                  <thead className="border-b border-[var(--border)] bg-slate-50/80 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="px-4 py-2.5">{t.shoot.colDate}</th>
                      <th className="px-4 py-2.5">{t.shoot.colTime}</th>
                      <th className="px-4 py-2.5">{t.shoot.colTeacher}</th>
                      <th className="px-4 py-2.5">{t.shoot.colClass}</th>
                      <th className="px-4 py-2.5">{t.shoot.colBranch}</th>
                      <th className="px-4 py-2.5">{t.shoot.colStatus}</th>
                      <th className="px-4 py-2.5">{t.shoot.colClip}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr
                        key={r.id}
                        tabIndex={0}
                        onClick={() => openDrawer({ mode: "view", id: r.id })}
                        onKeyDown={(e) => {
                          if (e.target !== e.currentTarget) return;
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openDrawer({ mode: "view", id: r.id });
                          }
                        }}
                        className="cursor-pointer border-b border-[var(--border)] last:border-0 hover:bg-[var(--brand-50)]/50 focus-visible:bg-[var(--brand-50)]/50 focus-visible:outline-none"
                      >
                        <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-[var(--foreground)]">
                          {dateLabel(r.date) ?? <span className="text-slate-400">{t.shoot.statusUnscheduled}</span>}
                        </td>
                        <td className="px-4 py-2.5 tabular-nums text-slate-600">{r.time ?? t.shoot.dash}</td>
                        <td className="px-4 py-2.5">
                          <button
                            type="button"
                            onClick={() => openDrawer({ mode: "view", id: r.id })}
                            className="font-semibold text-[var(--foreground)] hover:text-[var(--brand-600)] hover:underline"
                          >
                            {r.teacher}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600">{r.className || t.shoot.dash}</td>
                        <td className="px-4 py-2.5 text-slate-600">{r.branch ?? t.shoot.dash}</td>
                        <td className="px-4 py-2.5">
                          <Badge tone={BADGE_TONE[r.status]}>{statusLabel(r.status)}</Badge>
                        </td>
                        <td className="px-4 py-2.5">
                          {r.clipUrl ? (
                            <a
                              href={r.clipUrl}
                              target="_blank"
                              rel="noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 font-semibold text-[var(--brand-600)] hover:underline"
                            >
                              <ExternalLink className="size-3.5" aria-hidden />
                              {t.shoot.openClip}
                            </a>
                          ) : (
                            <span className="text-slate-400">{t.shoot.noClip}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </div>

      {drawer !== null && (drawer.mode === "create" || selected !== null) ? (
        <ShootDrawer
          drawer={drawer}
          selected={selected}
          canEdit={canEdit}
          month={month}
          onOpen={openDrawer}
          onClose={closeDrawer}
          onMonthChange={setMonth}
          statusLabel={statusLabel}
          dateLabel={dateLabel}
        />
      ) : null}
    </div>
  );
}
