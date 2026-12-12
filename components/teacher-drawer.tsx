"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X } from "lucide-react";
import { Badge, Button, Field, inputClass } from "@/components/ui";
import { CrmDrawerShell, useOverlayClose } from "@/components/crm-overlay";
import { useConfirmAction } from "@/components/confirm-action";
import { EntityRef } from "@/components/entity-ref";
import { DrawerSkeleton } from "@/components/skeletons";
import { canManageCatalog, isMaStudioMode } from "@/lib/access";
import {
  clearTeacherAbsence,
  markTeacherAbsence,
  suggestBackupTeachers,
} from "@/lib/actions";
import { fill } from "@/lib/copy";
import { db } from "@/lib/db";
import { useI18n } from "@/lib/i18n";
import { levelLabel } from "@/lib/rules";
import { dayFromOffset, initials, localDayKey } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { Branch, Course, Room, StudioClass, TeacherStatus, User } from "@/types";

const tabIds = ["overview", "info", "schedule", "workload", "backup"] as const;
type TabId = (typeof tabIds)[number];

function weekBounds(base = new Date()) {
  const d = new Date(base);
  d.setHours(12, 0, 0, 0);
  const wd = d.getDay();
  const mondayOffset = wd === 0 ? -6 : 1 - wd;
  const start = new Date(d);
  start.setDate(d.getDate() + mondayOffset);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return { from: localDayKey(start), to: localDayKey(end) };
}

function statusTone(status: TeacherStatus): "ok" | "warn" | "neutral" {
  if (status === "active") return "ok";
  if (status === "paused") return "warn";
  return "neutral";
}

export type TeacherDrawerMaProps = {
  teachers: User[];
  branches: Branch[];
  classes: StudioClass[];
  courses: Course[];
  rooms: Room[];
};

export function TeacherDrawer({
  teacherId,
  onClose,
  onEdit,
  maData,
}: {
  teacherId: string;
  onClose: () => void;
  onEdit?: (id: string) => void;
  maData?: TeacherDrawerMaProps;
}) {
  const { t } = useI18n();
  const { leaving, requestClose } = useOverlayClose(onClose);
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const maMode = isMaStudioMode();
  const canEdit = maMode ? (role === "boss" || role === "owner") : canManageCatalog(role);

  const demoTeacher = useLiveQuery(() => (maMode ? undefined : db.users.get(teacherId)), [teacherId, maMode]);
  const demoUsers = useLiveQuery(() => (maMode ? [] : db.users.toArray()), [maMode]) ?? [];
  const demoBranches = useLiveQuery(() => (maMode ? [] : db.branches.toArray()), [maMode]) ?? [];
  const demoClasses = useLiveQuery(() => (maMode ? [] : db.classes.toArray()), [maMode]) ?? [];
  const demoCourses = useLiveQuery(() => (maMode ? [] : db.courses.toArray()), [maMode]) ?? [];
  const demoRooms = useLiveQuery(() => (maMode ? [] : db.rooms.toArray()), [maMode]) ?? [];
  const demoSessions = useLiveQuery(
    () => (maMode ? [] : db.classes.where("teacherId").equals(teacherId).toArray()),
    [teacherId, maMode],
  ) ?? [];
  const absences = useLiveQuery(
    () => (maMode ? [] : db.teacherAbsences.where("teacherId").equals(teacherId).toArray()),
    [teacherId, maMode],
  ) ?? [];

  const users = maMode ? (maData?.teachers ?? []) : demoUsers;
  const teacher = maMode ? (users.find((u) => u.id === teacherId) ?? null) : demoTeacher;
  const branches = maMode ? (maData?.branches ?? []) : demoBranches;
  const classes = maMode ? (maData?.classes ?? []) : demoClasses;
  const courses = maMode ? (maData?.courses ?? []) : demoCourses;
  const rooms = maMode ? (maData?.rooms ?? []) : demoRooms;
  const sessions = maMode ? classes.filter((c) => c.teacherId === teacherId) : demoSessions;
  const [tab, setTab] = useState<TabId>("overview");
  const show = (id: TabId) => tab === "overview" || tab === id;
  const [absenceDay, setAbsenceDay] = useState(dayFromOffset(1));
  const [absenceNote, setAbsenceNote] = useState("");
  const [absenceMsg, setAbsenceMsg] = useState("");
  const guard = useConfirmAction();
  const [showBackup, setShowBackup] = useState(false);

  useEffect(() => {
    setTab("overview");
  }, [teacherId]);

  const week = weekBounds();
  const monthKey = localDayKey().slice(0, 7);
  const weekSessions = useMemo(
    () => sessions.filter((s) => s.day >= week.from && s.day <= week.to && s.status !== "cancelled").sort((a, b) => a.day.localeCompare(b.day) || a.start.localeCompare(b.start)),
    [sessions, week.from, week.to],
  );
  const monthCount = sessions.filter((s) => s.day.startsWith(monthKey) && s.status !== "cancelled").length;
  const teachingClasses = classes.filter((c) => c.teacherId === teacherId);
  const needCover = useMemo(() => {
    const days = new Set(absences.map((a) => a.day));
    const paused = (teacher?.teacherStatus ?? "active") === "paused";
    return sessions
      .filter((s) => s.status !== "cancelled" && s.day >= localDayKey() && (days.has(s.day) || paused))
      .sort((a, b) => a.day.localeCompare(b.day));
  }, [sessions, absences, teacher?.teacherStatus]);

  useEffect(() => {
    if ((teacher?.teacherStatus ?? "active") === "paused" || needCover.length > 0) {
      setShowBackup(true);
    }
  }, [teacher?.teacherStatus, needCover.length]);

  if (teacher === undefined) {
    return (
      <CrmDrawerShell leaving={leaving} onClose={requestClose} closeLabel={t.common.close}>
        <DrawerSkeleton />
      </CrmDrawerShell>
    );
  }
  if (!teacher || teacher.role !== "teacher") return null;

  const status = teacher.teacherStatus ?? "active";
  const teacherBranches = (teacher.branchIds?.length
    ? teacher.branchIds
    : teacher.branchId
      ? [teacher.branchId]
      : []
  )
    .map((id) => branches.find((b) => b.id === id))
    .filter((b): b is (typeof branches)[number] => Boolean(b));
  const backups = showBackup ? suggestBackupTeachers(teacher, users, teacher.id) : [];
  const overloaded = weekSessions.length > 10;

  /** Chọn ngày trước; popup xác nhận; lỗi lưu throw về popup. */
  function askSaveAbsence() {
    setAbsenceMsg("");
    if (!absenceDay) {
      setAbsenceMsg(t.teachers.needFields);
      return;
    }
    guard.ask(
      {
        title: "Đánh dấu giáo viên nghỉ?",
        message: `${teacher?.name ?? "Giáo viên"} nghỉ ngày ${absenceDay}${absenceNote.trim() ? ` · ${absenceNote.trim()}` : ""}. Sau khi lưu, hệ thống gợi ý giáo viên dạy thay.`,
        confirmLabel: t.teachers.markAbsence,
      },
      saveAbsence,
    );
  }

  async function saveAbsence() {
    const code = await markTeacherAbsence({ teacherId, day: absenceDay, note: absenceNote });
    if (code) throw new Error(t.teachers.needFields);
    setAbsenceNote("");
    setAbsenceMsg(t.teachers.absenceSaved);
    setShowBackup(true);
  }

  function askClearAbsence(a: { id: string; day: string }) {
    guard.ask(
      {
        title: "Bỏ ghi nhận nghỉ?",
        message: `Ngày ${a.day} sẽ không còn được đánh dấu nghỉ.`,
        confirmLabel: t.teachers.clearAbsence,
        tone: "danger",
      },
      () => clearTeacherAbsence(a.id),
    );
  }

  return (
    <>
    <CrmDrawerShell leaving={leaving} onClose={requestClose} closeLabel={t.common.close}>
        <header className="border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white" style={{ background: teacher.avatarColor }}>
              {initials(teacher.name)}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="text-lg font-bold text-slate-900">{teacher.name}</h2>
                <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100" aria-label={t.common.close} onClick={requestClose}>
                  <X size={18} />
                </button>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">{teacher.phone}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                <Badge tone={statusTone(status)}>{t.teachers.status[status]}</Badge>
                {teacherBranches.map((b) => (
                  <Badge key={b.id} tone="info">{b.name}</Badge>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {canEdit && onEdit ? (
              <Button type="button" onClick={() => onEdit(teacher.id)}>{t.catalog.edit}</Button>
            ) : null}
            <Link href="/schedule" className="crm-outline inline-flex h-10 items-center rounded-xl border-[1.5px] border-[var(--brand-500)] bg-white px-3.5 text-sm font-semibold text-[var(--brand-500)]">
              {t.teachers.viewSchedule}
            </Link>
            <Button type="button" variant="ghost" onClick={onClose}>{t.common.close}</Button>
          </div>
          <div className="mt-4 flex gap-1 overflow-x-auto border-b border-[var(--border)]" role="tablist">
            {tabIds.map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={tab === id ? "shrink-0 -mb-px border-b-2 border-[var(--brand-500)] px-2.5 py-2 text-sm font-semibold text-[var(--foreground)]" : "shrink-0 -mb-px border-b-2 border-transparent px-2.5 py-2 text-sm font-semibold text-[var(--foreground)]"}
              >
                {t.teachers.tabs[id]}
              </button>
            ))}
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
          <div key={tab} className={`crm-tab-panel${tab === "overview" ? " space-y-8" : ""}`}>
          {show("info") ? (
            <section className="space-y-4 text-sm">
              {tab === "overview" ? <h2 className="crm-section-title">{t.teachers.tabs.info}</h2> : null}
              <dl className="grid grid-cols-2 gap-3">
                <div><dt className="text-slate-400">{t.catalog.phone}</dt><dd className="font-medium text-slate-800">{teacher.phone}</dd></div>
                <div><dt className="text-slate-400">Email</dt><dd className="font-medium text-slate-800">{teacher.email}</dd></div>
                <div><dt className="text-slate-400">{t.common.branch}</dt><dd className="font-medium text-slate-800">{teacherBranches.length ? teacherBranches.map((b) => b.name).join(", ") : "—"}</dd></div>
                <div><dt className="text-slate-400">{t.common.status}</dt><dd className="font-medium text-slate-800">{t.teachers.status[status]}</dd></div>
              </dl>
              <div>
                <p className="text-slate-400">{t.teachers.styles}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  {(teacher.styles ?? []).map((s) => <Badge key={s} tone="info">{s}</Badge>)}
                  {(teacher.levels ?? []).map((l) => <Badge key={l}>{levelLabel(l)}</Badge>)}
                  {!teacher.styles?.length && !teacher.levels?.length ? <span className="text-slate-500">—</span> : null}
                </div>
              </div>
              {teacher.note ? (
                <div>
                  <p className="text-slate-400">{t.teachers.note}</p>
                  <p className="mt-1 text-slate-700">{teacher.note}</p>
                </div>
              ) : null}
              <div>
                <p className="text-slate-400">{t.teachers.classes}</p>
                <ul className="mt-1 space-y-1">
                  {teachingClasses.length === 0 ? <li className="text-slate-500">—</li> : null}
                  {teachingClasses.map((c) => (
                    <li key={c.id} className="flex items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-3 py-2">
                      <span className="font-medium text-slate-800">{c.name}</span>
                      <EntityRef id={c.id} href={maMode ? `/classes?open=${c.id}` : null} />
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          ) : null}

          {show("schedule") ? (
            <section className="space-y-2 text-sm">
              {tab === "overview" ? <h2 className="crm-section-title">{t.teachers.tabs.schedule}</h2> : null}
              <p className="text-slate-500">{t.teachers.weekSessions}</p>
              {weekSessions.length === 0 ? <p className="text-slate-500">{t.teachers.noSessions}</p> : null}
              {weekSessions.map((s) => {
                const course = courses.find((c) => c.id === s.courseId);
                const room = rooms.find((r) => r.id === s.roomId);
                const b = branches.find((x) => x.id === s.branchId);
                return (
                  <div key={s.id} className="rounded-xl border border-[var(--border)] px-3 py-2.5">
                    <p className="font-semibold text-slate-900">{course?.name ?? s.courseId}</p>
                    <p className="mt-0.5 text-slate-600">{s.day} · {s.start}–{s.end}</p>
                    <p className="text-xs text-slate-400">{room?.name ?? "—"} · {b?.name ?? "—"} · {fill(t.teachers.capacity, { n: room?.capacity ?? 0 })}</p>
                  </div>
                );
              })}
              <Link href="/schedule" className="mt-3 inline-flex text-sm font-semibold text-[var(--brand-600)] hover:underline">
                {t.teachers.viewSchedule}
              </Link>
            </section>
          ) : null}

          {show("workload") ? (
            <section className="space-y-4 text-sm">
              {tab === "overview" ? <h2 className="crm-section-title">{t.teachers.tabs.workload}</h2> : null}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <p className="text-slate-400">{t.teachers.weekLoad}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{weekSessions.length}</p>
                </div>
                <div className="rounded-xl border border-[var(--border)] p-3">
                  <p className="text-slate-400">{t.teachers.monthLoad}</p>
                  <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">{monthCount}</p>
                </div>
              </div>
              <div>
                <div className="mb-1 flex justify-between text-xs text-slate-500">
                  <span>{t.teachers.weekLoad}</span>
                  <span>{weekSessions.length}/12</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={overloaded ? "h-full bg-rose-500" : "h-full bg-[var(--brand-500)]"}
                    style={{ width: `${Math.min(100, (weekSessions.length / 12) * 100)}%` }}
                  />
                </div>
              </div>
              {overloaded ? <p className="rounded-xl bg-rose-50 px-3 py-2 text-rose-700">{t.teachers.overload}</p> : null}
              <p className="text-slate-500">{fill(t.teachers.classCount, { n: teachingClasses.length })}</p>
            </section>
          ) : null}

          {show("backup") ? (
            <section className="space-y-4 text-sm">
              {tab === "overview" ? <h2 className="crm-section-title">{t.teachers.tabs.backup}</h2> : null}
              {canEdit ? (
                <div className="space-y-2 rounded-xl border border-[var(--border)] p-3">
                  <p className="font-semibold text-slate-800">{t.teachers.markAbsence}</p>
                  <Field label={t.schedule.day}>
                    <input type="date" className={inputClass} value={absenceDay} onChange={(e) => setAbsenceDay(e.target.value)} />
                  </Field>
                  <Field label={t.teachers.note}>
                    <input className={inputClass} value={absenceNote} onChange={(e) => setAbsenceNote(e.target.value)} placeholder={t.teachers.absenceNotePh} />
                  </Field>
                  {absenceMsg ? <p className="text-sm text-slate-600">{absenceMsg}</p> : null}
                  <Button type="button" onClick={askSaveAbsence}>{t.teachers.markAbsence}</Button>
                </div>
              ) : null}

              <div>
                <p className="font-semibold text-slate-800">{t.teachers.absences}</p>
                <ul className="mt-2 space-y-2">
                  {absences.length === 0 ? <li className="text-slate-500">{t.teachers.noAbsence}</li> : null}
                  {[...absences].sort((a, b) => a.day.localeCompare(b.day)).map((a) => (
                    <li key={a.id} className="flex items-start justify-between gap-2 rounded-xl border border-[var(--border)] px-3 py-2">
                      <span>
                        <span className="font-medium text-slate-800">{a.day}</span>
                        {a.note ? <span className="mt-0.5 block text-slate-500">{a.note}</span> : null}
                      </span>
                      {canEdit ? (
                        <button type="button" className="text-xs font-semibold text-rose-600" onClick={() => askClearAbsence(a)}>
                          {t.teachers.clearAbsence}
                        </button>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-slate-800">{t.teachers.needCover}</p>
                  <Button type="button" variant="outline" onClick={() => setShowBackup(true)}>{t.teachers.findBackup}</Button>
                </div>
                {needCover.length === 0 ? <p className="mt-2 text-slate-500">{t.teachers.noCover}</p> : null}
                <ul className="mt-2 space-y-2">
                  {needCover.map((s) => {
                    const course = courses.find((c) => c.id === s.courseId);
                    return (
                      <li key={s.id} className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2">
                        <p className="font-medium text-slate-900">{course?.name ?? s.courseId}</p>
                        <p className="text-slate-600">{s.day} · {s.start}–{s.end}</p>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {showBackup ? (
                <div>
                  <p className="font-semibold text-slate-800">{t.teachers.backupList}</p>
                  <ul className="mt-2 space-y-2">
                    {backups.length === 0 ? <li className="text-slate-500">{t.teachers.noBackup}</li> : null}
                    {backups.map((u: User) => (
                      <li key={u.id} className="flex items-center gap-2 rounded-xl border border-[var(--border)] px-3 py-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: u.avatarColor }}>
                          {initials(u.name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-medium text-slate-900">{u.name}</span>
                          <span className="text-xs text-slate-500">{(u.styles ?? []).join(" · ") || "—"}</span>
                        </span>
                        <span className="text-xs text-slate-500">{u.phone}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </section>
          ) : null}
          </div>
        </div>
    </CrmDrawerShell>
    {guard.dialog}
    </>
  );
}
