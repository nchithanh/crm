"use client";

import { useSearchParams } from "next/navigation";
import { setOpenParam } from "@/lib/open-param";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ClassDrawer } from "@/components/class-drawer";
import { TableSkeleton } from "@/components/skeletons";
import { Badge, inputClass } from "@/components/ui";
import { isMaStudioMode } from "@/lib/access";
import { fill } from "@/lib/copy";
import { db } from "@/lib/db";
import { useMaCatalogData } from "@/lib/hooks/use-ma-catalog-data";
import { useI18n } from "@/lib/i18n";
import { localDayKey, roomWithBranch } from "@/lib/utils";
import { useStudioBranch } from "@/stores/branch-store";
import type { ClassStatus } from "@/types";

export default function ClassesPage() {
  const { t } = useI18n();
  const maMode = isMaStudioMode();
  const maData = useMaCatalogData();

  const demoClasses = useLiveQuery(() => (maMode ? [] : db.classes.toArray()), [maMode]) ?? [];
  const demoCourses = useLiveQuery(() => (maMode ? [] : db.courses.toArray()), [maMode]) ?? [];
  const demoUsers = useLiveQuery(() => (maMode ? [] : db.users.toArray()), [maMode]) ?? [];
  const demoRooms = useLiveQuery(() => (maMode ? [] : db.rooms.toArray()), [maMode]) ?? [];
  const demoBranches = useLiveQuery(() => (maMode ? [] : db.branches.toArray()), [maMode]) ?? [];
  const classStudents = useLiveQuery(() => (maMode ? [] : db.classStudents.toArray()), [maMode]) ?? [];
  const demoCourseTeachers = useLiveQuery(() => (maMode ? [] : db.courseTeachers.toArray()), [maMode]) ?? [];

  const classes = maMode ? maData.classes : demoClasses;
  const courses = maMode ? maData.courses : demoCourses;
  const users = maMode ? maData.people : demoUsers;
  const rooms = maMode ? maData.rooms : demoRooms;
  const branches = maMode ? maData.branches : demoBranches;
  const courseTeachers = useMemo(
    () => (maMode ? maData.courses.flatMap((c) => c.teachers) : demoCourseTeachers),
    [maMode, maData.courses, demoCourseTeachers],
  );

  const { branchId } = useStudioBranch();
  const [q, setQ] = useState("");
  const [courseId, setCourseId] = useState("all");
  const [teacherId, setTeacherId] = useState("all");
  const [roomId, setRoomId] = useState("all");
  const [status, setStatus] = useState<ClassStatus | "all">("all");
  const [fromDay, setFromDay] = useState("");
  const [toDay, setToDay] = useState("");
  const searchParams = useSearchParams();
  const [openId, setOpenId] = useState<string | null>(() => searchParams.get("open"));
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const today = localDayKey();

  const teachers = useMemo(
    () => (maMode ? maData.teachers : users.filter((u) => u.role === "teacher")),
    [maMode, maData.teachers, users],
  );

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...classes]
      .filter((c) => {
        if (branchId !== "all" && c.branchId !== branchId) return false;
        if (courseId !== "all" && c.courseId !== courseId) return false;
        if (teacherId !== "all" && c.teacherId !== teacherId) return false;
        if (roomId !== "all" && c.roomId !== roomId) return false;
        if (status !== "all" && c.status !== status) return false;
        if (fromDay && c.day < fromDay) return false;
        if (toDay && c.day > toDay) return false;
        if (!s) return true;
        const course = courses.find((k) => k.id === c.courseId);
        const teacher = users.find((u) => u.id === c.teacherId);
        const room = rooms.find((r) => r.id === c.roomId);
        return `${c.name} ${course?.name ?? ""} ${c.day} ${teacher?.name ?? ""} ${room?.name ?? ""}`.toLowerCase().includes(s);
      })
      .sort((a, b) => a.day.localeCompare(b.day) || a.start.localeCompare(b.start));
  }, [classes, courses, users, rooms, q, courseId, teacherId, roomId, status, fromDay, toDay, branchId]);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const pageSafe = Math.min(page, pageCount - 1);
  const paged = rows.slice(pageSafe * pageSize, pageSafe * pageSize + pageSize);

  if (maMode && maData.loading && classes.length === 0) {
    return <TableSkeleton />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="crm-page-title">{t.pages.classes}</h1>
          <p className="mt-1 text-sm text-slate-500">{fill(t.pages.classCount, { n: rows.length })}</p>
        </div>
        <Link href="/schedule" className="text-sm font-semibold text-[var(--brand-600)] hover:underline">{t.nav.schedule}</Link>
      </div>

      <div className="mt-4 grid gap-2 md:grid-cols-3 xl:grid-cols-6">
        <input className={`${inputClass} md:col-span-2 xl:col-span-2`} placeholder={t.common.search} value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={inputClass} value={courseId} onChange={(e) => setCourseId(e.target.value)}>
          <option value="all">{t.nav.courses}</option>
          {courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select className={inputClass} value={teacherId} onChange={(e) => setTeacherId(e.target.value)}>
          <option value="all">{t.nav.teachers}</option>
          {teachers.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
        </select>
        <select className={inputClass} value={roomId} onChange={(e) => setRoomId(e.target.value)}>
          <option value="all">{t.nav.rooms}</option>
          {rooms.filter((r) => branchId === "all" || r.branchId === branchId).map((r) => (
            <option key={r.id} value={r.id}>{roomWithBranch(r.name, branches.find((b) => b.id === r.branchId)?.name)}</option>
          ))}
        </select>
        <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as ClassStatus | "all")}>
          <option value="all">{t.common.status}</option>
          <option value="upcoming">{t.status.upcoming}</option>
          <option value="ongoing">{t.status.ongoing}</option>
          <option value="completed">{t.status.completed}</option>
          <option value="cancelled">{t.status.cancelled}</option>
        </select>
        <input type="date" className={inputClass} value={fromDay} onChange={(e) => setFromDay(e.target.value)} aria-label={t.pages.fromDay} />
        <input type="date" className={inputClass} value={toDay} onChange={(e) => setToDay(e.target.value)} aria-label={t.pages.toDay} />
      </div>

      {openId ? (
        <ClassDrawer
          classId={openId}
          onClose={() => (setOpenId(null), setOpenParam(null))}
          maData={
            maMode
              ? {
                  classes: maData.classes,
                  courses: maData.courses,
                  teachers: maData.teachers,
                  people: maData.people,
                  rooms: maData.rooms,
                  branches: maData.branches,
                  onReload: maData.reload,
                }
              : undefined
          }
        />
      ) : null}

      <div className="mt-4 overflow-auto rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <table className="w-full min-w-[900px] text-sm">
          <thead className="sticky top-0 bg-slate-50 text-left">
            <tr>
              <th className="px-3 py-3 font-semibold text-slate-600">{t.common.class}</th>
              <th className="px-3 py-3 font-semibold text-slate-600">{t.nav.courses}</th>
              <th className="px-3 py-3 font-semibold text-slate-600">{t.nav.teachers}</th>
              <th className="px-3 py-3 font-semibold text-slate-600">{t.nav.rooms}</th>
              <th className="px-3 py-3 font-semibold text-slate-600">{t.nav.students}</th>
              <th className="px-3 py-3 font-semibold text-slate-600">{t.common.status}</th>
            </tr>
          </thead>
          <tbody>
            {paged.map((c) => {
              const course = courses.find((k) => k.id === c.courseId);
              const teacher = users.find((u) => u.id === c.teacherId);
              const assistants = courseTeachers
                .filter((row) => row.courseId === c.courseId && row.role === "assistant" && row.teacherId !== c.teacherId)
                .map((row) => users.find((u) => u.id === row.teacherId)?.name)
                .filter((name): name is string => Boolean(name));
              const room = rooms.find((r) => r.id === c.roomId);
              const seated = classStudents.filter((cs) => cs.classId === c.id).length;
              const courseHref = course
                ? maMode
                  ? `/courses/view/?code=${encodeURIComponent(course.code || course.id)}`
                  : `/courses/${course.id}`
                : "";
              return (
                <tr
                  key={c.id}
                  className="cursor-pointer border-t border-slate-100 hover:bg-[var(--brand-50)]"
                  onClick={() => { setOpenId(c.id); setOpenParam(c.id); }}
                >
                  <td className="px-3 py-3">
                    <span className="font-semibold text-[var(--brand-600)]">#{c.index} · {c.day}</span>
                    <p className="text-xs text-slate-400">{c.start}–{c.end}{c.day === today ? ` · ${t.common.today}` : ""}</p>
                  </td>
                  <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                    {course ? (
                      <Link href={courseHref} className="text-[var(--brand-600)] hover:underline">{course.name}</Link>
                    ) : "—"}
                  </td>
                  <td className="px-3 py-3" onClick={(e) => e.stopPropagation()}>
                    {teacher ? (
                      <Link href={maMode ? `/teachers?teacher=${teacher.id}` : `/teachers/${teacher.id}`} className="text-[var(--brand-600)] hover:underline">{teacher.name}</Link>
                    ) : "—"}
                    {assistants.length > 0 ? <p className="text-xs text-slate-500">{assistants.join(", ")}</p> : null}
                  </td>
                  <td className="px-3 py-3 text-slate-600">{room ? <Link href="/rooms" className="hover:underline" onClick={(e) => e.stopPropagation()}>{room.name}</Link> : "—"}</td>
                  <td className="px-3 py-3">
                    <span className="tabular-nums">{seated}/{c.capacity}</span>
                    <div className="mt-1 h-1.5 w-24 overflow-hidden rounded-full bg-slate-100" aria-hidden>
                      <div
                        className={`h-full ${seated / Math.max(c.capacity, 1) >= 0.95 ? "bg-rose-500" : seated / Math.max(c.capacity, 1) >= 0.8 ? "bg-amber-500" : "bg-[var(--brand-500)]"}`}
                        style={{ width: `${Math.min(100, (seated / Math.max(c.capacity, 1)) * 100)}%` }}
                      />
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <Badge tone={c.status === "cancelled" ? "danger" : c.status === "completed" ? "neutral" : c.status === "ongoing" ? "ok" : "info"}>
                      {c.status}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <p className="text-xs text-slate-500">{fill(t.students.range, { from: rows.length === 0 ? 0 : pageSafe * pageSize + 1, to: Math.min(rows.length, pageSafe * pageSize + paged.length), total: rows.length })}</p>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1 text-xs text-slate-500">
            {t.students.pageSize}
            <select className="h-8 rounded-xl border border-[var(--border)] bg-white px-2" value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}>
              {[20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </label>
          <button type="button" className="h-8 rounded-xl border border-[var(--border)] bg-white px-3 text-xs font-semibold disabled:opacity-40" disabled={pageSafe <= 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>{t.students.prev}</button>
          <button type="button" className="h-8 rounded-xl border border-[var(--border)] bg-white px-3 text-xs font-semibold disabled:opacity-40" disabled={pageSafe >= pageCount - 1} onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}>{t.students.next}</button>
        </div>
      </div>
    </div>
  );
}
