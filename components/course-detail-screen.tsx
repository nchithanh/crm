"use client";

import Link from "next/link";
import { EntityRef } from "@/components/entity-ref";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CourseCreateDrawer } from "@/components/course-create-drawer";
import { CourseGenerateClassesDrawer } from "@/components/course-generate-classes-drawer";
import { CourseSeriesHistory } from "@/components/course-series-history";
import { Badge, Button } from "@/components/ui";
import { canCourseAction, canSeeTab } from "@/lib/access";
import {
  fetchMaCourseByCode,
  fetchMaCourseClasses,
  type MaCourse,
} from "@/lib/api/crm-courses";
import { fetchMaRooms } from "@/lib/api/crm-rooms";
import { fetchMaBranches, fetchMaStaff } from "@/lib/api/crm-tasks";
import { db } from "@/lib/db";
import { useI18n } from "@/lib/i18n";
import { fill } from "@/lib/copy";
import { levelLabel } from "@/lib/rules";
import { tabKeyFor } from "@/lib/tabs";
import { cn, initials, localDayKey, weekdayShort } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import type { Branch, Course, Room, StudioClass, User } from "@/types";
import type { ReactNode } from "react";

const tabs = ["overview", "classes", "students", "teachers", "subscriptions"] as const;
type Tab = (typeof tabs)[number];

export type CourseDetailSource =
  | { kind: "ma-code"; code: string }
  | { kind: "demo-id"; id: string };

export function CourseDetailScreen({ source }: { source: CourseDetailSource }) {
  const { lang, t } = useI18n();
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canGenerate = canCourseAction(role, "generate");
  const canEdit = canCourseAction(role, "edit");
  const demoId = source.kind === "demo-id" ? source.id : "";
  const maCode = source.kind === "ma-code" ? source.code.trim() : "";
  const dexieCourse = useLiveQuery(
    () => (source.kind === "demo-id" ? db.courses.get(demoId) : undefined),
    [demoId, source.kind],
  );
  const dexieClasses =
    useLiveQuery(
      () => (source.kind === "demo-id" ? db.classes.where("courseId").equals(demoId).toArray() : []),
      [demoId, source.kind],
    ) ?? [];
  const students =
    useLiveQuery(
      () => (source.kind === "demo-id" ? db.students.where("courseId").equals(demoId).toArray() : []),
      [demoId, source.kind],
    ) ?? [];
  const dexieTeachers =
    useLiveQuery(
      () =>
        source.kind === "demo-id" ? db.courseTeachers.where("courseId").equals(demoId).toArray() : [],
      [demoId, source.kind],
    ) ?? [];
  const dexieUsers =
    useLiveQuery(() => (source.kind === "demo-id" ? db.users.toArray() : []), [source.kind]) ?? [];
  const dexieRooms =
    useLiveQuery(() => (source.kind === "demo-id" ? db.rooms.toArray() : []), [source.kind]) ?? [];
  const dexieBranches =
    useLiveQuery(() => (source.kind === "demo-id" ? db.branches.toArray() : []), [source.kind]) ??
    [];
  const subscriptions =
    useLiveQuery(
      () =>
        source.kind === "demo-id" ? db.subscriptions.where("courseId").equals(demoId).toArray() : [],
      [demoId, source.kind],
    ) ?? [];
  const plans =
    useLiveQuery(
      () => (source.kind === "demo-id" ? db.subscriptionPlans.toArray() : []),
      [source.kind],
    ) ?? [];
  const [tab, setTab] = useState<Tab>("overview");
  const [maCourse, setMaCourse] = useState<MaCourse | null | undefined>(
    source.kind === "ma-code" ? undefined : null,
  );
  const [maClasses, setMaClasses] = useState<StudioClass[]>([]);
  const [maUsers, setMaUsers] = useState<User[]>([]);
  const [maBranches, setMaBranches] = useState<Branch[]>([]);
  const [maRooms, setMaRooms] = useState<Room[]>([]);
  const [genOpen, setGenOpen] = useState(false);
  const [openNextOpen, setOpenNextOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [maTick, setMaTick] = useState(0);

  const reloadMa = useCallback(async () => {
    if (source.kind !== "ma-code" || !maCode) return;
    try {
      const c = await fetchMaCourseByCode(maCode);
      const [cls, staff, branches, roomRows] = await Promise.all([
        fetchMaCourseClasses(c.id),
        fetchMaStaff(),
        fetchMaBranches(),
        fetchMaRooms({ includeInactive: true }).catch(() => []),
      ]);
      setMaCourse(c);
      setMaClasses(cls);
      setMaUsers(staff);
      setMaRooms(roomRows);
      setMaBranches(
        branches.map((b) => ({
          id: b.id,
          name: b.name,
          address: b.address,
          lat: b.lat,
          lng: b.lng,
          checkInRadiusM: b.checkInRadiusM,
        })),
      );
    } catch {
      setMaCourse(null);
    }
  }, [source.kind, maCode]);

  useEffect(() => {
    void reloadMa();
  }, [reloadMa, maTick]);

  const course: Course | undefined | null = source.kind === "ma-code" ? maCourse : dexieCourse;
  const classes = source.kind === "ma-code" ? maClasses : dexieClasses;
  const users = source.kind === "ma-code" ? maUsers : dexieUsers;
  const branches = source.kind === "ma-code" ? maBranches : dexieBranches;
  const rooms = source.kind === "ma-code" ? maRooms : dexieRooms;
  const teachers = source.kind === "ma-code" ? (maCourse?.teachers ?? []) : dexieTeachers;
  const isMa = source.kind === "ma-code";

  const visibleTabs = tabs.filter((idTab) => {
    if (isMa && (idTab === "students" || idTab === "subscriptions")) return false;
    const key = tabKeyFor("course", idTab);
    return key ? canSeeTab(role, key) : true;
  });
  const activeTab = visibleTabs.includes(tab) ? tab : visibleTabs[0] ?? "overview";

  const sortedClasses = useMemo(
    () => [...classes].sort((a, b) => a.day.localeCompare(b.day) || a.index - b.index),
    [classes],
  );
  const classStatusCounts = useMemo(() => {
    const counts = { upcoming: 0, ongoing: 0, completed: 0, cancelled: 0 };
    for (const c of sortedClasses) {
      if (c.status === "upcoming") counts.upcoming += 1;
      else if (c.status === "ongoing") counts.ongoing += 1;
      else if (c.status === "completed") counts.completed += 1;
      else if (c.status === "cancelled") counts.cancelled += 1;
    }
    return counts;
  }, [sortedClasses]);
  const today = localDayKey();
  const renewSoon = subscriptions.filter((s) => s.status === "active" && s.endDay <= today);
  const maGenerated = isMa ? Boolean(maCourse?.classesGenerated) : sortedClasses.length > 0;
  const seriesTerm = isMa ? maCourse?.seriesTerm : null;
  // Đang ở kỳ cuối (có thể mở thêm) — khác với warn «chưa từng có kỳ sau».
  const atLastTerm =
    isMa &&
    Boolean(maCourse?.classesGenerated) &&
    !maCourse?.nextTermId &&
    !maCourse?.nextTermNeedsGenerate;
  // Warn chỉ khi CT mới có 1 kỳ (chưa từng mở kỳ kế tiếp).
  const missingNextTerm = atLastTerm && (maCourse?.termCount ?? 0) <= 1;

  if (source.kind === "ma-code" && !maCode) {
    return <p className="text-sm text-slate-500">{t.common.notFound}</p>;
  }
  if (course === undefined) {
    return <p className="text-sm text-slate-500">{t.common.loading}</p>;
  }
  if (!course) {
    return <p className="text-sm text-slate-500">{t.common.notFound}</p>;
  }

  const activeCourse = course;
  const branch = branches.find((b) => b.id === activeCourse.branchId);
  const room = rooms.find((r) => r.id === activeCourse.roomId);
  const mainTeacher = users.find((u) => u.id === activeCourse.teacherId);
  const seatedCount = isMa
    ? (maCourse && "studentCount" in maCourse ? (maCourse.studentCount ?? 0) : 0)
    : students.length;
  const editCoursePayload = {
    ...activeCourse,
    teachers: isMa ? (maCourse?.teachers ?? []) : teachers,
    classesGenerated: isMa ? Boolean(maCourse?.classesGenerated) : sortedClasses.length > 0,
    studentCount: seatedCount,
    programEndDay: isMa ? (maCourse?.programEndDay ?? null) : null,
  };

  const tabLabel: Record<Tab, string> = {
    overview: t.nav.overview,
    classes: `${t.nav.classes} (${sortedClasses.length})`,
    students: `${t.nav.students} (${students.length})`,
    teachers: `${t.nav.teachers} (${teachers.length})`,
    subscriptions: `Subscriptions (${subscriptions.length})`,
  };
  /** Chỉ nội dung tab đang chọn — overview không dump toàn bộ section. */
  const show = (id: Tab) => visibleTabs.includes(id) && activeTab === id;

  const primaryGenerate = isMa && canGenerate && !maGenerated;
  const primaryOpenNext =
    isMa && canGenerate && maGenerated && atLastTerm && course.active;
  const termScheduleLabel = [
    course.startDay || "—",
    course.endDay ? `→ ${course.endDay}` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const weekdaysLabel =
    course.weekdays?.length > 0
      ? [...course.weekdays]
          .map(Number)
          .sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b))
          .map((d) => weekdayShort(d, lang))
          .join(", ")
      : "—";
  const assistantNames = teachers
    .filter((ct) => ct.role === "assistant")
    .map((ct) => users.find((u) => u.id === ct.teacherId)?.name)
    .filter(Boolean) as string[];
  type FactRow = { label: string; value: ReactNode };
  const courseFactRows: FactRow[] = [
    ...(isMa && course.code
      ? [{ label: t.catalog.courseCode, value: course.code }]
      : []),
    {
      label: t.catalog.courseStatus,
      value: (
        <Badge tone={course.active ? "ok" : "warn"}>
          {course.active ? t.pages.open : t.pages.pausedCourse}
        </Badge>
      ),
    },
    { label: t.catalog.style, value: course.style || "—" },
    { label: t.common.level, value: levelLabel(course.level) },
    { label: t.catalog.weekdays, value: weekdaysLabel },
    {
      label: t.catalog.templateTime,
      value:
        course.start && course.end ? `${course.start}–${course.end}` : "—",
    },
    ...(isMa
      ? [
          {
            label: t.catalog.courseStartDay,
            value: maCourse?.programStartDay || course.startDay || "—",
          },
          {
            label: t.catalog.courseEndDay,
            value: maCourse?.programEndDay || t.catalog.courseEndDayOpen,
          },
        ]
      : [
          { label: t.catalog.courseStartDay, value: course.startDay || "—" },
          {
            label: t.catalog.courseEndDay,
            value: course.endDay || t.catalog.courseEndDayOpen,
          },
        ]),
    {
      label: t.catalog.durationMonths,
      value: String(course.durationMonths ?? 1),
    },
    { label: t.staffPage.branch, value: branch?.name || "—" },
    { label: t.nav.rooms, value: room?.name || t.catalog.noDefaultRoom },
    {
      label: t.catalog.capacityMax,
      value: isMa
        ? String(course.capacity ?? 12)
        : fill(t.catalog.studentsFill, { n: seatedCount, cap: course.capacity ?? 12 }),
    },
    { label: t.catalog.mainTeacher, value: mainTeacher?.name || "—" },
    {
      label: t.catalog.assistants,
      value: assistantNames.length > 0 ? assistantNames.join(", ") : t.catalog.noAssistants,
    },
  ];
  const termFactRows: FactRow[] = [
    {
      label: t.catalog.generateStatus,
      value: (
        <Badge tone={maGenerated ? "ok" : "warn"}>
          {maGenerated ? t.catalog.genDone : t.catalog.genNeedBadge}
        </Badge>
      ),
    },
    {
      label: t.catalog.thisTerm,
      value:
        seriesTerm != null ? fill(t.catalog.seriesTerm, { n: seriesTerm }) : "—",
    },
    { label: t.catalog.termDates, value: termScheduleLabel || "—" },
    {
      label: t.nav.classes,
      value: (
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone="ok">
            {t.status.upcoming} {classStatusCounts.upcoming}
          </Badge>
          <Badge tone="info">
            {t.status.ongoing} {classStatusCounts.ongoing}
          </Badge>
          <Badge tone="neutral">
            {t.status.completed} {classStatusCounts.completed}
          </Badge>
          <Badge tone="danger">
            {t.status.cancelled} {classStatusCounts.cancelled}
          </Badge>
        </div>
      ),
    },
  ];

  const renderFactGrid = (rows: FactRow[], opts?: { statusFullWidth?: boolean }) => (
    <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-3 border-t border-[var(--border)] pt-4 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => (
        <div
          key={row.label}
          className={
            opts?.statusFullWidth && row.label === t.nav.classes
              ? "min-w-0 sm:col-span-2 xl:col-span-3"
              : "min-w-0"
          }
        >
          <dt className="text-xs font-medium text-slate-400">{row.label}</dt>
          <dd className="mt-0.5 break-words text-sm font-semibold text-slate-900 tabular-nums">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );

  return (
    <div>
      <nav className="text-sm text-slate-500" aria-label="Breadcrumb">
        <Link href="/courses" className="font-semibold text-[var(--brand-600)] hover:underline">{t.nav.courses}</Link>
        <span className="mx-1.5">/</span>
        <span className="text-slate-800">{course.name}</span>
      </nav>

      <header className="crm-card-elev mt-3 rounded-2xl border border-[var(--border)] bg-white p-4 md:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="crm-page-title">{course.name}</h1>
              <Badge tone={course.active ? "ok" : "warn"}>
                {course.active ? t.pages.open : t.pages.pausedCourse}
              </Badge>
              {isMa ? (
                !maGenerated ? (
                  <Badge tone="warn">{t.catalog.genNeedBadge}</Badge>
                ) : (
                  <Badge tone="ok">{t.catalog.genDone}</Badge>
                )
              ) : null}
              {renewSoon.length > 0 ? <Badge tone="danger">Renew {renewSoon.length}</Badge> : null}
            </div>
            <p className="crm-lead mt-1.5">
              {course.style} · {levelLabel(course.level)}
              {course.slot ? ` · ${course.slot}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {canEdit ? (
              <Button type="button" variant="outline" onClick={() => setEditOpen(true)}>
                {t.access.courseEdit}
              </Button>
            ) : null}
            {primaryGenerate ? (
              <Button type="button" onClick={() => setGenOpen(true)}>
                {t.catalog.genCta}
              </Button>
            ) : null}
            {primaryOpenNext ? (
              <Button type="button" onClick={() => setOpenNextOpen(true)}>
                {t.catalog.openNextCta}
              </Button>
            ) : null}
            {!isMa ? (
              <>
                <Link
                  href="/schedule"
                  className="crm-outline inline-flex h-10 items-center rounded-xl border-[1.5px] border-[var(--brand-500)] px-3.5 text-sm font-semibold text-[var(--brand-500)]"
                >
                  {t.nav.schedule}
                </Link>
                <Link
                  href="/mid-course-enroll"
                  className="inline-flex h-10 items-center rounded-xl bg-[var(--brand-500)] px-3.5 text-sm font-semibold text-white"
                >
                  {t.nav.midEnroll}
                </Link>
              </>
            ) : null}
          </div>
        </div>

        {renderFactGrid(courseFactRows)}
      </header>

      <section
        className="crm-card-elev mt-3 rounded-2xl border border-[var(--border)] bg-white p-4 md:p-5"
        aria-labelledby="course-current-term-heading"
      >
        <h2 id="course-current-term-heading" className="text-sm font-semibold text-slate-900">
          {t.catalog.currentTermSection}
        </h2>
        {renderFactGrid(termFactRows, { statusFullWidth: true })}
        {missingNextTerm ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 px-3 py-2.5">
            <p className="text-sm text-amber-900">{t.catalog.missingNextBanner}</p>
            {primaryOpenNext ? (
              <Button type="button" onClick={() => setOpenNextOpen(true)}>
                {t.catalog.openNextCta}
              </Button>
            ) : null}
          </div>
        ) : null}
        {isMa && maCourse ? (
          <CourseSeriesHistory courseId={maCourse.id} refreshKey={maTick} embedded />
        ) : null}
      </section>

      {editOpen && canEdit ? (
        <CourseCreateDrawer
          teachers={users
            .filter(
              (u) =>
                u.id === activeCourse.teacherId ||
                u.role === "teacher" ||
                (u.roles ?? []).includes("teacher"),
            )
            .map((u) => ({ id: u.id, name: u.name }))}
          rooms={rooms}
          branches={branches}
          initialBranch={activeCourse.branchId}
          course={editCoursePayload}
          minCapacity={seatedCount}
          upcomingClassCount={
            sortedClasses.filter(
              (c) => c.day >= today && c.status !== "cancelled" && c.status !== "completed",
            ).length
          }
          onClose={() => setEditOpen(false)}
          onSaved={() => {
            if (isMa) setMaTick((n) => n + 1);
          }}
        />
      ) : null}

      {genOpen && isMa ? (
        <CourseGenerateClassesDrawer
          course={course}
          courseEndDay={maCourse?.programEndDay ?? null}
          mode="generate"
          onClose={() => setGenOpen(false)}
          onDone={() => setMaTick((n) => n + 1)}
        />
      ) : null}

      {openNextOpen && isMa ? (
        <CourseGenerateClassesDrawer
          course={course}
          courseEndDay={maCourse?.programEndDay ?? null}
          mode="open-next"
          onClose={() => setOpenNextOpen(false)}
          onDone={() => setMaTick((n) => n + 1)}
        />
      ) : null}

      <div className="mt-4 flex gap-1 overflow-x-auto border-b border-[var(--border)]" role="tablist">
        {visibleTabs.map((idTab) => (
          <button
            key={idTab}
            type="button"
            role="tab"
            aria-selected={activeTab === idTab}
            onClick={() => setTab(idTab)}
            className={cn(
              "shrink-0 -mb-px border-b-2 px-3 py-2.5 text-sm font-semibold text-[var(--foreground)]",
              activeTab === idTab ? "border-[var(--brand-500)]" : "border-transparent",
            )}
          >
            {tabLabel[idTab]}
          </button>
        ))}
      </div>

      <div key={activeTab} className="crm-tab-panel mt-4">
        {activeTab === "overview" ? (
          <div className="rounded-2xl border border-[var(--border)] bg-white p-4 text-sm leading-relaxed text-slate-600 md:p-5">
            <h2 className="crm-section-title mb-2">{t.catalog.description}</h2>
            <p>{course.description?.trim() ? course.description : t.catalog.overviewEmptyDesc}</p>
          </div>
        ) : null}

        {show("classes") ? (
          <section>
            {sortedClasses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border)] bg-white px-4 py-8 text-center">
                <p className="text-sm text-slate-500">
                  {isMa ? t.catalog.genLead : "—"}
                </p>
                {primaryGenerate ? (
                  <Button type="button" className="mt-3" onClick={() => setGenOpen(true)}>
                    {t.catalog.genCta}
                  </Button>
                ) : null}
              </div>
            ) : (
              <div className="overflow-auto rounded-xl border border-[var(--border)] bg-white">
                <table className="w-full min-w-[720px] text-sm">
                  <thead className="bg-slate-50 text-left">
                    <tr>
                      <th className="px-3 py-2.5 font-semibold text-slate-600">#</th>
                      <th className="px-3 py-2.5 font-semibold text-slate-600">Day</th>
                      <th className="px-3 py-2.5 font-semibold text-slate-600">Time</th>
                      <th className="px-3 py-2.5 font-semibold text-slate-600">{t.nav.teachers}</th>
                      <th className="px-3 py-2.5 font-semibold text-slate-600">{t.nav.rooms}</th>
                      <th className="px-3 py-2.5 font-semibold text-slate-600">{t.common.status}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedClasses.map((c) => {
                      const teacher = users.find((u) => u.id === c.teacherId);
                      const r = rooms.find((x) => x.id === c.roomId);
                      return (
                        <tr key={c.id} className="border-t border-slate-100 hover:bg-[var(--brand-50)]">
                          <td className="px-3 py-2.5">
                            {isMa ? (
                              <Link href={`/classes?open=${c.id}`} className="font-semibold text-[var(--brand-600)] hover:underline">{c.index}</Link>
                            ) : (
                              <Link href={`/classes/${c.id}`} className="font-semibold text-[var(--brand-600)] hover:underline">{c.index}</Link>
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-slate-800">{c.day}</td>
                          <td className="px-3 py-2.5 text-slate-600">{c.start}–{c.end}</td>
                          <td className="px-3 py-2.5">
                            {teacher ? (
                              isMa ? (
                                <EntityRef id={teacher.id} name={teacher.name} href={`/teachers?open=${teacher.id}`} />
                              ) : (
                                <Link href={`/teachers/${teacher.id}`} className="text-[var(--brand-600)] hover:underline">{teacher.name}</Link>
                              )
                            ) : (
                              "—"
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-slate-600">{r ? r.name : "—"}</td>
                          <td className="px-3 py-2.5"><Badge tone={c.status === "cancelled" ? "danger" : c.status === "completed" ? "neutral" : "ok"}>{c.status}</Badge></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ) : null}

        {show("students") ? (
          <section>
            <div className="overflow-auto rounded-xl border border-[var(--border)] bg-white">
              <table className="w-full min-w-[640px] text-sm">
                <thead className="bg-slate-50 text-left">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">{t.nav.students}</th>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">Sub left</th>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">{t.common.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((s) => (
                    <tr key={s.id} className="border-t border-slate-100 hover:bg-[var(--brand-50)]">
                      <td className="px-3 py-2.5">
                        <Link href={`/students/${s.id}`} className="flex items-center gap-2 font-semibold text-[var(--brand-600)] hover:underline">
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: s.avatarColor }}>{initials(s.name)}</span>
                          {s.name}
                        </Link>
                      </td>
                      <td className="px-3 py-2.5 tabular-nums">{s.remainingSessions}</td>
                      <td className="px-3 py-2.5"><Badge>{s.status}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}

        {show("teachers") ? (
          <section>
            <ul className="space-y-2">
              {teachers.map((ct) => {
                const u = users.find((x) => x.id === ct.teacherId);
                if (!u) return null;
                const rowClass =
                  "flex items-center gap-3 rounded-xl border border-[var(--border)] bg-white px-4 py-3";
                const inner = (
                  <>
                    <span
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full text-sm font-bold text-white"
                      style={{ background: u.avatarColor }}
                    >
                      {initials(u.name)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-slate-900">{u.name}</span>
                      <span className="text-xs text-slate-500">{u.phone}</span>
                    </span>
                    <Badge tone={ct.role === "main" ? "ok" : "info"}>{ct.role}</Badge>
                  </>
                );
                return (
                  <li key={ct.id}>
                    {isMa ? (
                      <div className={rowClass}>{inner}</div>
                    ) : (
                      <Link
                        href={`/teachers/${u.id}`}
                        className={`${rowClass} hover:border-[var(--brand-300)]`}
                      >
                        {inner}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {show("subscriptions") ? (
          <section>
            <div className="overflow-auto rounded-xl border border-[var(--border)] bg-white">
              <table className="w-full min-w-[720px] text-sm">
                <thead className="bg-slate-50 text-left">
                  <tr>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">{t.nav.students}</th>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">Plan</th>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">End</th>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">Left</th>
                    <th className="px-3 py-2.5 font-semibold text-slate-600">{t.common.status}</th>
                  </tr>
                </thead>
                <tbody>
                  {subscriptions.map((sub) => {
                    const student = students.find((s) => s.id === sub.studentId);
                    const plan = plans.find((p) => p.id === sub.planId);
                    const needRenew = sub.status === "active" && sub.endDay <= today;
                    return (
                      <tr key={sub.id} className="border-t border-slate-100">
                        <td className="px-3 py-2.5">
                          {student ? (
                            <Link href={`/students/${student.id}`} className="font-semibold text-[var(--brand-600)] hover:underline">{student.name}</Link>
                          ) : sub.studentId}
                        </td>
                        <td className="px-3 py-2.5 text-slate-600">{plan?.name ?? sub.planId}</td>
                        <td className="px-3 py-2.5 tabular-nums">{sub.endDay}</td>
                        <td className="px-3 py-2.5 tabular-nums">{sub.remainingSessions}</td>
                        <td className="px-3 py-2.5">
                          <Badge tone={needRenew ? "danger" : sub.status === "active" ? "ok" : "neutral"}>
                            {needRenew ? "renew" : sub.status}
                          </Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
}
