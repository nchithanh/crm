"use client";

import { useMemo, useState } from "react";
import { X } from "lucide-react";
import { Button, Field, inputClass } from "@/components/ui";
import { CrmDrawerShell, useOverlayClose } from "@/components/crm-overlay";
import { createCourse, updateCourse } from "@/lib/actions";
import { useConfirmAction } from "@/components/confirm-action";
import { fill } from "@/lib/copy";
import { useI18n } from "@/lib/i18n";
import { sessionDates } from "@/lib/schedule";
import { notifySuccess } from "@/stores/success-popup-store";
import { localDayKey, weekdayShort } from "@/lib/utils";
import type { Course, CourseTeacher, Level } from "@/types";

export type CourseFormCourse = Course & {
  teachers?: CourseTeacher[];
  classesGenerated?: boolean;
  studentCount?: number;
  /** Ngày kết thúc khóa (program_end_day). */
  programEndDay?: string | null;
};

export function CourseCreateDrawer({
  teachers,
  rooms,
  branches,
  initialBranch,
  course,
  minCapacity = 0,
  upcomingClassCount = 0,
  onClose,
  onSaved,
}: {
  teachers: { id: string; name: string }[];
  rooms: { id: string; name: string; branchId: string }[];
  branches: { id: string; name: string }[];
  initialBranch: string;
  /** Có → mode sửa khóa. */
  course?: CourseFormCourse;
  /** Sĩ số tối thiểu (số HV đang học). */
  minCapacity?: number;
  /** Số buổi chưa diễn ra (để confirm khi đổi GV). */
  upcomingClassCount?: number;
  onClose: () => void;
  onSaved?: () => void;
}) {
  const editing = Boolean(course);
  const scheduleLocked = Boolean(course?.classesGenerated);
  const { leaving, requestClose } = useOverlayClose(onClose);
  const guard = useConfirmAction();
  const { lang, t } = useI18n();
  const [name, setName] = useState(course?.name ?? "");
  const [style, setStyle] = useState(course?.style ?? "");
  const [level, setLevel] = useState<Level>(course?.level ?? "begin");
  const [branchId, setBranchId] = useState(course?.branchId || initialBranch);
  const [teacherId, setTeacherId] = useState(course?.teacherId || teachers[0]?.id || "");
  const [assistantIds, setAssistantIds] = useState<string[]>(
    () =>
      (course?.teachers ?? [])
        .filter((x) => x.role === "assistant")
        .map((x) => x.teacherId)
        .filter(Boolean),
  );
  const [roomId, setRoomId] = useState(course?.roomId ?? "");
  const [weekdays, setWeekdays] = useState<number[]>(course?.weekdays?.length ? course.weekdays : [1, 3]);
  const [start, setStart] = useState(course?.start ?? "18:00");
  const [end, setEnd] = useState(course?.end ?? "19:30");
  const [startDay, setStartDay] = useState(course?.startDay || localDayKey());
  const [courseEndDay, setCourseEndDay] = useState(course?.programEndDay || "");
  const [sessionCount, setSessionCount] = useState(String(course?.sessionCount ?? 8));
  const [capacity, setCapacity] = useState(String(course?.capacity ?? 12));
  const [description, setDescription] = useState(course?.description ?? "");
  const [active, setActive] = useState(course?.active ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const count = Math.max(1, Math.min(40, Math.round(Number(sessionCount) || 8)));
  const previewDays = useMemo(
    () => (weekdays.length ? sessionDates(startDay, weekdays, count) : []),
    [startDay, weekdays, count],
  );
  const floor = Math.max(1, minCapacity);

  function toggleDay(d: number) {
    if (scheduleLocked) return;
    setWeekdays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
  }

  function toggleAssistant(id: string) {
    setAssistantIds((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));
  }

  function askSave() {
    const teacherChanged = Boolean(editing && course && teacherId && teacherId !== course.teacherId);
    const nextTeacher = teachers.find((x) => x.id === teacherId)?.name ?? "—";
    const base = `«${name.trim() || "Khóa học"}» · sĩ số ${capacity || "—"} · ${count} buổi · bắt đầu ${startDay}`;
    const teacherNote =
      teacherChanged && upcomingClassCount > 0
        ? ` Đổi giáo viên sang «${nextTeacher}»: ${upcomingClassCount} buổi chưa diễn ra sẽ đổi theo.`
        : teacherChanged
          ? ` Đổi giáo viên sang «${nextTeacher}».`
          : "";
    guard.ask(
      {
        title: editing ? "Lưu thay đổi khóa?" : "Tạo khóa học mới?",
        message: `${base}.${teacherNote}`,
        confirmLabel: editing ? t.common.save : t.catalog.confirmCreate,
      },
      save,
    );
  }

  /** Lỗi được throw để hiện trong popup xác nhận. */
  async function save() {
    setSaving(true);
    setError("");
    const seats = Math.max(1, Math.round(Number(capacity) || 12));
    if (seats < floor) {
      setSaving(false);
      throw new Error(fill(t.catalog.capacityTooLow, { n: floor }));
    }
    const endKey = courseEndDay.trim();
    const startKey = scheduleLocked && course ? course.startDay : startDay;
    if (endKey && endKey < startKey) {
      setSaving(false);
      throw new Error(t.catalog.courseEndBeforeStart);
    }

    if (editing && course) {
      const code = await updateCourse({
        id: course.id,
        name,
        style: style || name,
        level,
        description,
        teacherId,
        assistantIds,
        branchId: scheduleLocked ? course.branchId : branchId,
        roomId: roomId || undefined,
        weekdays: scheduleLocked ? course.weekdays : weekdays,
        start,
        end,
        startDay: scheduleLocked ? course.startDay : startDay,
        courseEndDay: endKey,
        sessionCount: scheduleLocked ? course.sessionCount : count,
        active,
        capacity: seats,
      });
      setSaving(false);
      if (code) {
        throw new Error(
          code === "weekday"
            ? t.catalog.needWeekday
            : code === "room"
              ? t.catalog.roomBranch
              : code === "capacity"
                ? fill(t.catalog.capacityTooLow, { n: floor })
                : code === "courseEnd"
                  ? t.catalog.courseEndBeforeStart
                  : code === "fields"
                    ? t.catalog.needFields
                    : code,
        );
      }
      notifySuccess(t.catalog.courseSaved);
      onSaved?.();
      requestClose();
      return;
    }

    const code = await createCourse({
      name,
      style: style || name,
      level,
      branchId,
      teacherId,
      roomId: roomId || undefined,
      weekdays,
      start,
      end,
      description,
      capacity: seats,
      sessionCount: count,
      startDay,
      courseEndDay: endKey,
      assistantIds,
    });
    setSaving(false);
    if (code) {
      throw new Error(
        code === "weekday"
          ? t.catalog.needWeekday
          : code === "room"
            ? t.catalog.roomBranch
            : code === "courseEnd"
              ? t.catalog.courseEndBeforeStart
              : code === "fields"
                ? t.catalog.needFields
                : code,
      );
    }
    onSaved?.();
    requestClose();
  }

  const branchRooms = rooms.filter((r) => r.branchId === branchId);
  const dateLabel = previewDays.map((d) => d.slice(5).replace("-", "/")).join(", ");
  const saveDisabled = saving || (!editing && previewDays.length === 0) || (editing && weekdays.length === 0);

  return (
    <>
    <CrmDrawerShell leaving={leaving} onClose={requestClose} closeLabel={t.common.close}>
        <header className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-5 py-4">
          <h2 className="text-base font-bold text-slate-900">
            {editing ? t.catalog.drawerEditTitle : t.catalog.drawerTitle}
          </h2>
          <button type="button" className="inline-flex h-9 w-9 items-center justify-center rounded-xl hover:bg-slate-100" aria-label={t.common.close} onClick={requestClose}>
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-5 py-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t.common.course}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label={t.catalog.style}><input className={inputClass} value={style} onChange={(e) => setStyle(e.target.value)} /></Field>
            <Field label={t.common.level}>
              <select className={inputClass} value={level} onChange={(e) => setLevel(e.target.value as Level)}>
                <option value="begin">Begin</option>
                <option value="inter">Inter</option>
                <option value="advance">Advance</option>
              </select>
            </Field>
            <Field label={t.common.branch}>
              <select
                className={inputClass}
                value={branchId}
                disabled={scheduleLocked}
                onChange={(e) => setBranchId(e.target.value)}
              >
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </select>
            </Field>
            <Field label={t.common.teacher}>
              <select className={inputClass} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
                {teachers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select>
            </Field>
            <Field label={`${t.common.room} (optional)`}>
              <select className={inputClass} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
                <option value="">—</option>
                {branchRooms.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </Field>
            <Field label={t.catalog.startDay}>
              <input
                type="date"
                className={inputClass}
                value={startDay}
                disabled={scheduleLocked}
                onChange={(e) => setStartDay(e.target.value)}
              />
            </Field>
            <Field label={t.catalog.courseEndDay}>
              <input
                type="date"
                className={inputClass}
                value={courseEndDay}
                min={startDay || undefined}
                onChange={(e) => setCourseEndDay(e.target.value)}
              />
              <p className="mt-1 text-xs text-slate-500">{t.catalog.courseEndDayHint}</p>
            </Field>
            <Field label={t.pages.sessionCount}>
              <input
                type="number"
                min={1}
                max={40}
                className={inputClass}
                value={sessionCount}
                disabled={scheduleLocked}
                onChange={(e) => setSessionCount(e.target.value)}
              />
            </Field>
            <Field label={t.schedule.start}><input type="time" className={inputClass} value={start} onChange={(e) => setStart(e.target.value)} /></Field>
            <Field label={t.schedule.end}><input type="time" className={inputClass} value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
            <Field label={t.catalog.capacityMax}>
              <input
                type="number"
                min={floor}
                inputMode="numeric"
                className={inputClass}
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
              />
            </Field>
            {editing ? (
              <Field label={t.common.status}>
                <select
                  className={inputClass}
                  value={active ? "active" : "paused"}
                  onChange={(e) => setActive(e.target.value === "active")}
                >
                  <option value="active">{t.pages.open}</option>
                  <option value="paused">{t.pages.pausedCourse}</option>
                </select>
              </Field>
            ) : null}
          </div>

          {scheduleLocked ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {t.catalog.scheduleLocked}
            </p>
          ) : null}

          <div>
            <p className="text-sm text-slate-500">{t.catalog.assistants}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {teachers.filter((x) => x.id !== teacherId).map((x) => (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => toggleAssistant(x.id)}
                  className={assistantIds.includes(x.id)
                    ? "rounded-xl border border-[var(--brand-500)] bg-[var(--brand-50)] px-2.5 py-1.5 text-sm font-medium"
                    : "rounded-xl border border-[var(--border)] px-2.5 py-1.5 text-sm"}
                >
                  {x.name}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-sm text-slate-500">{t.catalog.weekdays}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={scheduleLocked}
                  onClick={() => toggleDay(d)}
                  className={weekdays.includes(d)
                    ? "rounded-xl border border-[var(--brand-500)] bg-[var(--brand-50)] px-2.5 py-1.5 text-sm font-medium disabled:opacity-70"
                    : "rounded-xl border border-[var(--border)] px-2.5 py-1.5 text-sm disabled:opacity-70"}
                >
                  {weekdayShort(d, lang)}
                </button>
              ))}
            </div>
          </div>

          <Field label={t.catalog.description}>
            <textarea className={`${inputClass} h-20 py-2`} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>

          {!editing && previewDays.length > 0 ? (
            <div className="rounded-xl border border-[var(--brand-100)] bg-[var(--brand-50)] px-3 py-2.5 text-sm text-[var(--brand-700)]">
              {fill(t.catalog.previewWillCreate, { n: previewDays.length, dates: dateLabel })}
            </div>
          ) : null}
          {!editing && previewDays.length === 0 ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-800">
              {t.catalog.needWeekday}
            </div>
          ) : null}

          {error ? <p className="text-sm text-rose-700">{error}</p> : null}
        </div>

        <footer className="flex shrink-0 gap-2 border-t border-[var(--border)] px-5 py-4">
          <Button type="button" variant="outline" onClick={requestClose}>{t.common.cancel}</Button>
          <Button type="button" disabled={saveDisabled} onClick={askSave}>
            {editing ? t.common.save : t.catalog.confirmCreate}
          </Button>
        </footer>
    </CrmDrawerShell>
    {guard.dialog}
    </>
  );
}
