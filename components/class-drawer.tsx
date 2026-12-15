"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { X } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { useConfirmAction } from "@/components/confirm-action";
import { EntityRef } from "@/components/entity-ref";
import { Badge, Button, Field, inputClass } from "@/components/ui";
import { CrmDrawerShell, useOverlayClose } from "@/components/crm-overlay";
import { DrawerSkeleton } from "@/components/skeletons";
import { canCourseAction, canManageCatalog, isMaStudioMode } from "@/lib/access";
import { cancelSession, setAttendance, updateSession } from "@/lib/actions";
import { apiUpdateClass } from "@/lib/api/crm-classes";
import { db } from "@/lib/db";
import { useI18n } from "@/lib/i18n";
import { conflictLabel } from "@/lib/schedule";
import { initials, roomWithBranch } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { AttendStatus, Branch, Course, Room, StudioClass, User } from "@/types";

export type ClassDrawerMaProps = {
  classes: StudioClass[];
  courses: Course[];
  teachers: User[];
  /** Teachers + staff — hiện tên GV khi boss/staff dạy. */
  people?: User[];
  rooms: Room[];
  branches: Branch[];
  onReload: () => Promise<void>;
};

export function ClassDrawer({
  classId,
  onClose,
  maData,
}: {
  classId: string;
  onClose: () => void;
  maData?: ClassDrawerMaProps;
}) {
  const { t } = useI18n();
  const { leaving, requestClose } = useOverlayClose(onClose);
  const user = useAuthStore((s) => s.user);
  const maMode = isMaStudioMode();
  const canEdit = maMode ? canCourseAction(user?.roles?.length ? user.roles : user?.role, "edit") : canManageCatalog(user?.roles?.length ? user.roles : user?.role);

  const demoKlass = useLiveQuery(() => (maMode ? undefined : db.classes.get(classId)), [classId, maMode]);
  const demoCourse = useLiveQuery(
    () => (maMode || !demoKlass ? undefined : db.courses.get(demoKlass.courseId)),
    [demoKlass?.courseId, maMode],
  );
  const demoTeachers = useLiveQuery(() => (maMode ? [] : db.users.where("role").equals("teacher").toArray()), [maMode]) ?? [];
  const demoRooms = useLiveQuery(() => (maMode ? [] : db.rooms.toArray()), [maMode]) ?? [];
  const demoBranches = useLiveQuery(() => (maMode ? [] : db.branches.toArray()), [maMode]) ?? [];
  const demoAllClasses = useLiveQuery(() => (maMode ? [] : db.classes.toArray()), [maMode]) ?? [];
  const roster = useLiveQuery(() => (maMode ? [] : db.classStudents.where("classId").equals(classId).toArray()), [classId, maMode]) ?? [];
  const students = useLiveQuery(() => (maMode ? [] : db.students.toArray()), [maMode]) ?? [];
  const attendance = useLiveQuery(() => (maMode ? [] : db.attendance.where("classId").equals(classId).toArray()), [classId, maMode]) ?? [];

  const allClasses = maMode ? (maData?.classes ?? []) : demoAllClasses;
  const klass = maMode ? (allClasses.find((c) => c.id === classId) ?? null) : demoKlass;
  const course = maMode
    ? (klass ? maData?.courses.find((c) => c.id === klass.courseId) : undefined)
    : demoCourse;
  const teachers = maMode ? (maData?.teachers ?? []) : demoTeachers;
  const people = maMode ? (maData?.people ?? teachers) : demoTeachers;
  const rooms = maMode ? (maData?.rooms ?? []) : demoRooms;
  const branches = maMode ? (maData?.branches ?? []) : demoBranches;

  const [teacherId, setTeacherId] = useState("");
  const [roomId, setRoomId] = useState("");
  const [day, setDay] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const guard = useConfirmAction();

  useEffect(() => {
    if (!klass) return;
    setTeacherId(klass.teacherId);
    setRoomId(klass.roomId || "");
    setDay(klass.day);
    setStart(klass.start);
    setEnd(klass.end);
    setMsg("");
    setCancelReason("");
  }, [klass]);

  const teacherOptions = useMemo(() => {
    const map = new Map(teachers.map((u) => [u.id, u]));
    const currentId = teacherId || klass?.teacherId || "";
    const current = currentId ? people.find((u) => u.id === currentId) : undefined;
    if (current) map.set(current.id, current);
    return [...map.values()];
  }, [teachers, people, teacherId, klass?.teacherId]);

  const rosterStudents = useMemo(
    () => roster.map((cs) => students.find((s) => s.id === cs.studentId)).filter(Boolean),
    [roster, students],
  );

  const conflict = useMemo(() => {
    if (!klass) return "";
    return conflictLabel(allClasses, {
      id: klass.id,
      day: maMode ? (day || klass.day) : klass.day,
      start: maMode ? (start || klass.start) : klass.start,
      end: maMode ? (end || klass.end) : klass.end,
      teacherId: teacherId || klass.teacherId,
      roomId: roomId || klass.roomId,
    });
  }, [allClasses, klass, teacherId, roomId, maMode, day, start, end]);

  if (klass === undefined) {
    return (
      <CrmDrawerShell leaving={leaving} onClose={requestClose} closeLabel={t.common.close}>
        <DrawerSkeleton />
      </CrmDrawerShell>
    );
  }
  if (!klass) return null;

  /** Lưu thay đổi lịch/GV/phòng: hỏi xác nhận trước; lỗi throw về popup. */
  function askSaveMeta() {
    if (!user?.id || !klass) return;
    const teacherName = people.find((u) => u.id === teacherId)?.name;
    const roomName = rooms.find((r) => r.id === roomId)?.name;
    guard.ask(
      {
        title: "Lưu thay đổi buổi học?",
        message: `${day || klass.day} ${start || klass.start}–${end || klass.end} · GV: ${teacherName ?? "—"} · Phòng: ${roomName ?? "—"}. Lịch của buổi này sẽ được cập nhật.`,
        confirmLabel: t.common.save,
      },
      saveMeta,
    );
  }

  async function saveMeta() {
    if (!user?.id || !klass) return;
    setBusy(true);
    setMsg("");
    try {
      if (maMode) {
        await apiUpdateClass(klass.id, {
          day: day || klass.day,
          start: start || klass.start,
          end: end || klass.end,
          teacherId,
          roomId,
        });
        await maData?.onReload();
        return;
      }

      const err = await updateSession({
        sessionId: klass.id,
        actorId: user.id,
        teacherId: teacherId || undefined,
        roomId: roomId || undefined,
      });
      if (err) throw new Error(err);
    } finally {
      setBusy(false);
    }
  }

  async function doCancel() {
    if (!user?.id || !klass) return;
    setBusy(true);
    setMsg("");
    if (maMode) {
      try {
        await apiUpdateClass(klass.id, { status: "cancelled", note: cancelReason.trim() });
        await maData?.onReload();
        requestClose();
      } catch (e) {
        setMsg(e instanceof Error ? e.message : "Error");
      } finally {
        setBusy(false);
      }
      return;
    }

    await cancelSession(klass.id, user.id, cancelReason);
    setBusy(false);
    requestClose();
  }

  /** Điểm danh từng học viên: hỏi xác nhận; mã lỗi nghiệp vụ throw về popup. */
  function askMark(student: { id: string; name: string }, status: AttendStatus) {
    if (!klass) return;
    const label = status === "present" ? t.status.present : status === "absent" ? t.status.absent : t.status.excused;
    guard.ask(
      {
        title: `Điểm danh ${label.toLowerCase()}?`,
        message: `${student.name} · buổi ${klass.day} ${klass.start}–${klass.end}. Trạng thái điểm danh sẽ được ghi lại.`,
        confirmLabel: label,
        tone: status === "absent" ? "danger" : "primary",
      },
      async () => {
        const code = await setAttendance({ classId, personId: student.id, subject: "student", status });
        if (code === "subscription") throw new Error(t.pages.subInvalid);
        setMsg("");
      },
    );
  }

  const branchRooms = rooms.filter((r) => !klass.branchId || r.branchId === klass.branchId);
  const statusTone = klass.status === "cancelled" ? "danger" : klass.status === "completed" ? "neutral" : klass.status === "ongoing" ? "ok" : "info";
  const courseHref = course
    ? maMode
      ? `/courses/view/?code=${encodeURIComponent(course.code || course.id)}`
      : `/courses/${course.id}`
    : "";

  return (
    <>
    <CrmDrawerShell leaving={leaving} onClose={requestClose} closeLabel={t.common.close}>
        <header className="shrink-0 border-b border-[var(--border)] px-5 py-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold tracking-wide text-slate-400 uppercase">
                {course ? (
                  <Link href={courseHref} className="text-[var(--brand-600)] hover:underline">{course.name}</Link>
                ) : t.nav.classes}
              </p>
              <h2 className="mt-1 text-base font-bold text-slate-900">#{klass.index} · {klass.day} <span className="ml-1 align-middle"><EntityRef id={klass.id} /></span></h2>
              <p className="mt-0.5 text-sm text-slate-500">{klass.start}–{klass.end}</p>
              <div className="mt-2"><Badge tone={statusTone}>{klass.status}</Badge></div>
            </div>
            <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100" aria-label={t.common.close} onClick={requestClose}>
              <X size={18} />
            </button>
          </div>
          {!maMode ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/classes/${klass.id}`} className="text-sm font-semibold text-[var(--brand-600)] hover:underline">
                {t.common.next} →
              </Link>
              <Link href={`/attendance?class=${klass.id}`} className="inline-flex h-9 items-center rounded-xl bg-[var(--brand-500)] px-3 text-sm font-semibold text-white">
                {t.nav.attendShort}
              </Link>
            </div>
          ) : null}
        </header>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-4 text-sm">
          {conflict ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-rose-700">{conflict}</p>
          ) : null}
          {msg ? <p className="text-rose-700">{msg}</p> : null}

          {canEdit && klass.status !== "cancelled" ? (
            <section className="space-y-3">
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">{t.common.teacher} / {t.common.room}</h3>
              {maMode ? (
                <div className="grid grid-cols-3 gap-2">
                  <Field label={t.schedule.day}>
                    <input type="date" className={inputClass} value={day} onChange={(e) => setDay(e.target.value)} />
                  </Field>
                  <Field label={t.schedule.start}>
                    <input type="time" className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} />
                  </Field>
                  <Field label={t.schedule.end}>
                    <input type="time" className={inputClass} value={end} onChange={(e) => setEnd(e.target.value)} />
                  </Field>
                </div>
              ) : null}
              <Field label={t.common.teacher}>
                <select className={inputClass} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                  <option value="">—</option>
                  {teacherOptions.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
                </select>
              </Field>
              <Field label={t.common.room}>
                <select className={inputClass} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                  <option value="">—</option>
                  {branchRooms.map((r) => <option key={r.id} value={r.id}>{roomWithBranch(r.name, branches.find((b) => b.id === r.branchId)?.name)}</option>)}
                </select>
              </Field>
              <Button type="button" variant="outline" disabled={busy || Boolean(conflict)} onClick={askSaveMeta}>
                {t.common.save}
              </Button>
            </section>
          ) : null}

          <section>
            <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
              {t.nav.students} ({rosterStudents.length}/{klass.capacity})
            </h3>
            <ul className="mt-2 space-y-2">
              {rosterStudents.length === 0 ? <li className="text-slate-500">{t.schedule.emptyClass}</li> : null}
              {rosterStudents.map((s) => {
                if (!s) return null;
                const markRow = attendance.find((a) => a.subject === "student" && a.personId === s.id);
                return (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] px-3 py-2">
                    <Link href={`/students/${s.id}`} className="flex items-center gap-2 font-semibold text-[var(--brand-600)] hover:underline">
                      <span className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: s.avatarColor }}>{initials(s.name)}</span>
                      {s.name}
                    </Link>
                    <div className="flex items-center gap-2">
                      {markRow ? <Badge tone={markRow.status === "present" ? "ok" : "warn"}>{markRow.status}</Badge> : <Badge tone="neutral">—</Badge>}
                      {canEdit && klass.status !== "cancelled" ? (
                        <>
                          <button type="button" className="text-xs font-semibold text-emerald-700" onClick={() => askMark(s, "present")}>{t.status.present}</button>
                          <button type="button" className="text-xs font-semibold text-rose-600" onClick={() => askMark(s, "absent")}>{t.status.absent}</button>
                          <button type="button" className="text-xs font-semibold text-slate-500" onClick={() => askMark(s, "excused")}>{t.status.excused}</button>
                        </>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {canEdit && klass.status !== "cancelled" ? (
            <section className="space-y-2 rounded-xl border border-rose-100 bg-rose-50/50 p-3">
              <h3 className="text-xs font-semibold tracking-wide text-rose-700 uppercase">{t.status.cancelled}</h3>
              <input className={inputClass} placeholder={t.schedule.cancelReason} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
              <p className="text-xs text-rose-700">{t.schedule.cancelKeep}</p>
              <Button type="button" variant="outline" disabled={busy} className="border-rose-300 text-rose-700" onClick={() => setConfirmCancel(true)}>
                {t.schedule.cancel}
              </Button>
            </section>
          ) : null}
        </div>
    </CrmDrawerShell>
    {guard.dialog}
    {confirmCancel ? (
      <ConfirmDialog
        title={t.schedule.cancelConfirmTitle}
        tone="danger"
        confirmLabel={t.schedule.cancel}
        busy={busy}
        message={
          <>
            <p>{t.schedule.cancelKeep}</p>
            {cancelReason.trim() ? <p className="mt-2 font-medium text-slate-800">{t.schedule.cancelReason}: {cancelReason.trim()}</p> : null}
          </>
        }
        onConfirm={() => {
          setConfirmCancel(false);
          void doCancel();
        }}
        onCancel={() => setConfirmCancel(false)}
      />
    ) : null}
    </>
  );
}
