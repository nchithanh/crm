import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { isMaStudioMode } from "@/lib/access";
import { fetchMaClasses } from "@/lib/api/crm-classes";
import { fetchMaCourses } from "@/lib/api/crm-courses";
import { fetchMaInstallments, type MaInstallment } from "@/lib/api/crm-finance";
import { fetchMaStudents, type MaStudent } from "@/lib/api/crm-students";
import { fetchMaTeachers } from "@/lib/api/crm-teachers";
import { db } from "@/lib/db";
import { useStudioBranch } from "@/stores/branch-store";
import type { Course, StudioClass, User } from "@/types";

/** Semantic cho số trên nav — không dùng brand tím cho mọi đếm. */
export type NavBadgeKind = "count" | "warn" | "danger";

export function navBadgeKind(href: string): NavBadgeKind {
  if (href === "/collect-fees") return "danger";
  if (href === "/follow-up") return "warn";
  return "count";
}

/** Dark sidebar / raised tab */
export function navBadgeClassDark(kind: NavBadgeKind) {
  if (kind === "danger") return "bg-rose-500 text-white";
  if (kind === "warn") return "bg-amber-500 text-white";
  return "bg-slate-500 text-white";
}

/** Light surfaces (/menu, bottom tab non-raised) */
export function navBadgeClassLight(kind: NavBadgeKind) {
  if (kind === "danger") return "bg-rose-500 text-white";
  if (kind === "warn") return "bg-amber-500 text-white";
  return "bg-slate-200 text-slate-700";
}

type MaBadgeData = {
  students: MaStudent[];
  courses: Course[];
  classes: StudioClass[];
  teachers: User[];
  installments: MaInstallment[];
};

const EMPTY_MA: MaBadgeData = { students: [], courses: [], classes: [], teachers: [], installments: [] };

/** Badge số trên nav — dùng bởi sidebar desktop và trang /menu. */
export function useNavBadges(): Partial<Record<string, number>> {
  const { branchId } = useStudioBranch();
  const pathname = usePathname();
  const ma = isMaStudioMode();
  const [maData, setMaData] = useState<MaBadgeData>(EMPTY_MA);

  useEffect(() => {
    if (!ma) return;
    let alive = true;
    void Promise.all([
      fetchMaStudents().catch(() => [] as MaStudent[]),
      fetchMaCourses().catch(() => [] as Course[]),
      fetchMaClasses().catch(() => [] as StudioClass[]),
      fetchMaTeachers().catch(() => [] as User[]),
      fetchMaInstallments().catch(() => [] as MaInstallment[]),
    ]).then(([students, courses, classes, teachers, installments]) => {
      if (alive) setMaData({ students, courses, classes, teachers, installments });
    });
    return () => {
      alive = false;
    };
  }, [ma, pathname]);

  const leads = useLiveQuery(() => (ma ? [] : db.leads.toArray()), [ma]) ?? [];
  const roster = useLiveQuery(() => (ma ? [] : db.students.toArray()), [ma]) ?? [];
  const courses = useLiveQuery(() => (ma ? [] : db.courses.toArray()), [ma]) ?? [];
  const sessions = useLiveQuery(() => (ma ? [] : db.classes.toArray()), [ma]) ?? [];
  const users = useLiveQuery(() => (ma ? [] : db.users.toArray()), [ma]) ?? [];

  const inBranch = (id: string | undefined) => branchId === "all" || id === branchId;

  if (ma) {
    const openDebts = maData.installments.filter(
      (item) =>
        (item.status === "pending" || item.status === "partial" || item.status === "overdue") &&
        item.remainingAmount > 0 &&
        inBranch(item.branchId || undefined),
    ).length;
    return {
      "/students": maData.students.filter((student) => student.status === "active" && inBranch(student.branchId)).length,
      "/courses": maData.courses.filter((course) => course.active && inBranch(course.branchId)).length,
      "/classes": maData.classes.filter(
        (session) => (session.status === "upcoming" || session.status === "ongoing") && inBranch(session.branchId),
      ).length,
      "/teachers": maData.teachers.filter(
        (person) => person.role === "teacher" && person.teacherStatus === "active" && inBranch(person.branchId),
      ).length,
      "/collect-fees": openDebts,
    };
  }

  const openLeads = leads.filter((lead) => lead.stage !== "won" && lead.stage !== "lost").length;
  const owing = roster.filter((student) => student.debt > 0 && inBranch(student.branchId)).length;
  return {
    "/students": roster.filter((student) => student.status === "active" && inBranch(student.branchId)).length,
    "/courses": courses.filter((course) => course.active && inBranch(course.branchId)).length,
    "/classes": sessions.filter((session) => (session.status === "upcoming" || session.status === "ongoing") && inBranch(session.branchId)).length,
    "/teachers": users.filter((person) => person.role === "teacher" && person.teacherStatus === "active" && inBranch(person.branchId)).length,
    "/follow-up": openLeads,
    "/collect-fees": owing,
  };
}
