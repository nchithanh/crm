"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { CourseCreateDrawer } from "@/components/course-create-drawer";
import { TableSkeleton } from "@/components/skeletons";
import { Badge, Button, inputClass } from "@/components/ui";
import { canCourseAction, isMaStudioMode } from "@/lib/access";
import { courseDetailHref } from "@/lib/course-href";
import { fetchMaCourses, type MaCourse } from "@/lib/api/crm-courses";
import { fetchMaRooms } from "@/lib/api/crm-rooms";
import { fetchMaBranches, fetchMaStaff } from "@/lib/api/crm-tasks";
import { db } from "@/lib/db";
import { useI18n } from "@/lib/i18n";
import { levelLabel } from "@/lib/rules";
import { fill } from "@/lib/copy";
import { initials } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useStudioBranch } from "@/stores/branch-store";
import type { Branch, Course, Room, User } from "@/types";

type Row = {
  course: Course;
  classCount: number;
  studentCount: number;
  main?: { id: string; name: string; avatarColor?: string };
};

export default function CoursesPage() {
  const { t } = useI18n();
  const maMode = isMaStudioMode();
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canEdit = canCourseAction(role, "create");
  const dexieCourses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const dexieClasses = useLiveQuery(() => db.classes.toArray(), []) ?? [];
  const dexieStudents = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const dexieUsers = useLiveQuery(() => db.users.where("role").equals("teacher").toArray(), []) ?? [];
  const dexieRooms = useLiveQuery(() => db.rooms.toArray(), []) ?? [];
  const dexieBranches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const { branchId } = useStudioBranch();
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [maCourses, setMaCourses] = useState<MaCourse[]>([]);
  const [maTeachers, setMaTeachers] = useState<User[]>([]);
  const [maRooms, setMaRooms] = useState<Room[]>([]);
  const [maBranches, setMaBranches] = useState<Branch[]>([]);
  const [maLoading, setMaLoading] = useState(maMode);
  const [maError, setMaError] = useState("");
  const [maTick, setMaTick] = useState(0);

  const reloadMa = useCallback(async () => {
    if (!maMode) return;
    setMaLoading(true);
    setMaError("");
    try {
      const [courses, staff, roomsList, branches] = await Promise.all([
        fetchMaCourses(),
        fetchMaStaff(),
        fetchMaRooms(),
        fetchMaBranches(),
      ]);
      setMaCourses(courses);
      setMaTeachers(staff.filter((u) => u.role === "teacher" || u.role === "boss" || u.role === "owner"));
      setMaRooms(roomsList);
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
    } catch (e) {
      setMaError(e instanceof Error ? e.message : t.common.fail);
    } finally {
      setMaLoading(false);
    }
  }, [maMode, t.common.fail]);

  useEffect(() => {
    void reloadMa();
  }, [reloadMa, maTick]);

  const courses = maMode ? maCourses : dexieCourses;
  const users = maMode ? maTeachers : dexieUsers;
  const rooms: Room[] = maMode ? maRooms : dexieRooms;
  const branches = maMode ? maBranches : dexieBranches;

  const rows = useMemo(() => {
    return courses
      .filter((c) => branchId === "all" || c.branchId === branchId)
      .map((c) => {
        if (maMode) {
          const mc = c as MaCourse;
          return {
            course: c,
            classCount: mc.classCount,
            studentCount: mc.studentCount,
            main: users.find((u) => u.id === c.teacherId),
          } satisfies Row;
        }
        return {
          course: c,
          classCount: dexieClasses.filter((x) => x.courseId === c.id).length,
          studentCount: dexieStudents.filter((x) => x.courseId === c.id).length,
          main: users.find((u) => u.id === c.teacherId),
        } satisfies Row;
      });
  }, [courses, dexieClasses, dexieStudents, users, branchId, maMode]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter(({ course, main }) => {
      const mc = maMode ? (course as MaCourse) : null;
      const hay = `${course.name} ${main?.name ?? ""} ${course.level} ${mc?.code ?? ""} ${course.startDay ?? ""}`;
      return hay.toLowerCase().includes(s);
    });
  }, [rows, q, maMode]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageSafe = Math.min(page, pageCount - 1);
  const paged = filtered.slice(pageSafe * pageSize, pageSafe * pageSize + pageSize);

  if (maMode && maLoading && maCourses.length === 0) {
    return <TableSkeleton />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="crm-page-title">{t.pages.courses}</h1>
          <p className="crm-lead mt-1">
            {`${filtered.length} · ${t.nav.courses}`}
          </p>
        </div>
        {canEdit ? (
          <Button
            type="button"
            onClick={() => setCreating(true)}
            disabled={maMode && (maLoading || maTeachers.length === 0 || maBranches.length === 0)}
          >
            {t.catalog.createCourse}
          </Button>
        ) : null}
      </div>

      {creating && canEdit ? (
        <CourseCreateDrawer
          teachers={users}
          rooms={rooms}
          branches={branches}
          initialBranch={branchId === "all" ? branches[0]?.id ?? "" : branchId}
          onClose={() => {
            setCreating(false);
            if (maMode) setMaTick((n) => n + 1);
          }}
        />
      ) : null}

      <input
        className={`${inputClass} mt-4 max-w-md`}
        placeholder={t.common.search}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(0);
        }}
      />
      {maError ? <p className="mt-2 text-sm text-rose-700">{maError}</p> : null}

      <ul className="mt-4 divide-y divide-[var(--border)] overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <li className="hidden items-center gap-x-3 px-4 py-2 text-xs font-semibold text-[var(--muted)] lg:grid lg:grid-cols-[minmax(8rem,1.2fr)_minmax(7rem,0.9fr)_minmax(6rem,0.7fr)_minmax(6rem,0.7fr)_5.5rem_4.5rem_5rem_5.5rem]">
          <span>{t.common.course}</span>
          <span>{t.common.teacher}</span>
          <span>{t.common.branch}</span>
          <span>{t.common.room}</span>
          <span>{t.nav.students}</span>
          <span>{t.nav.classes}</span>
          <span>{t.common.level}</span>
          <span>{t.common.status}</span>
        </li>
        {paged.map(({ course, classCount, studentCount, main }) => {
          const room = rooms.find((r) => r.id === course.roomId);
          const branch = branches.find((b) => b.id === course.branchId)?.name ?? "—";
          const cap = course.capacity ?? 12;
          const mc = maMode ? (course as MaCourse) : null;
          const needsGenerate = Boolean(mc && !mc.classesGenerated);
          // Warn chỉ khi CT mới có 1 kỳ (chưa từng mở kỳ kế tiếp).
          const missingNext = Boolean(
            mc &&
              mc.classesGenerated &&
              !mc.nextTermId &&
              !mc.nextTermNeedsGenerate &&
              (mc.termCount ?? 0) <= 1,
          );
          const warn = needsGenerate || missingNext;
          const reasonTag = needsGenerate
            ? t.catalog.genNeedBadge
            : missingNext
              ? t.catalog.nextTermBadge
              : null;
          return (
            <li
              key={course.id}
              className={warn ? "bg-amber-50/70" : undefined}
            >
              <Link
                href={courseDetailHref(course, maMode)}
                className="grid grid-cols-[minmax(0,1fr)_5.25rem_5.75rem] items-center gap-x-2 px-3 py-4 hover:bg-black/5 lg:grid-cols-[minmax(8rem,1.2fr)_minmax(7rem,0.9fr)_minmax(6rem,0.7fr)_minmax(6rem,0.7fr)_5.5rem_4.5rem_5rem_5.5rem] lg:gap-x-3 lg:px-4"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-bold text-white"
                    style={{ background: main?.avatarColor ?? "#111111" }}
                  >
                    {initials(main?.name ?? course.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-base font-semibold text-[var(--foreground)]">{course.name}</span>
                    {(() => {
                      const termLabel =
                        mc?.seriesTerm != null
                          ? fill(t.catalog.seriesTerm, { n: mc.seriesTerm })
                          : null;
                      const schedule = [course.startDay || null, course.endDay ? `→ ${course.endDay}` : null]
                        .filter(Boolean)
                        .join(" ");
                      const meta = [termLabel, schedule || null].filter(Boolean).join(" · ");
                      return meta ? (
                        <span className="mt-0.5 block truncate text-xs text-slate-500">{meta}</span>
                      ) : null;
                    })()}
                    <span className="mt-0.5 block truncate text-sm text-[var(--muted)] lg:hidden">
                      {branch} · {main?.name ?? "—"} · {studentCount}/{cap}
                    </span>
                  </span>
                </span>
                <span className="hidden min-w-0 items-center gap-2 lg:flex">
                  <span
                    className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ background: main?.avatarColor ?? "#111111" }}
                  >
                    {main ? initials(main.name) : "—"}
                  </span>
                  <span className="truncate text-sm">{main?.name ?? "—"}</span>
                </span>
                <span className="hidden truncate text-sm lg:block">{branch}</span>
                <span className="hidden truncate text-sm lg:block">{room?.name ?? "—"}</span>
                <span className="hidden tabular-nums text-sm lg:block">
                  {studentCount}/{cap}
                </span>
                <span className="hidden tabular-nums text-sm lg:block">{classCount}</span>
                <span>
                  <Badge tone="info">{levelLabel(course.level)}</Badge>
                </span>
                <span className="flex flex-wrap justify-end gap-1">
                  {reasonTag ? (
                    <Badge tone="warn">{reasonTag}</Badge>
                  ) : (
                    <Badge tone={course.active ? "ok" : "warn"}>
                      {course.active ? t.pages.open : t.pages.pausedCourse}
                    </Badge>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">
          {fill(t.students.range, {
            from: filtered.length === 0 ? 0 : pageSafe * pageSize + 1,
            to: Math.min(filtered.length, pageSafe * pageSize + paged.length),
            total: filtered.length,
          })}
        </p>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs text-slate-500">
            {t.students.pageSize}
            <select
              className="h-8 rounded-xl border border-[var(--border)] bg-white px-2"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(0);
              }}
            >
              {[20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            className="h-8 rounded-xl border border-[var(--border)] bg-white px-3 text-xs font-semibold disabled:opacity-40"
            disabled={pageSafe <= 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
          >
            {t.students.prev}
          </button>
          <button
            type="button"
            className="h-8 rounded-xl border border-[var(--border)] bg-white px-3 text-xs font-semibold disabled:opacity-40"
            disabled={pageSafe >= pageCount - 1}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
          >
            {t.students.next}
          </button>
        </div>
      </div>
    </div>
  );
}
