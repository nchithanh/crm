"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { restoreAttendance, setAttendance } from "@/lib/actions";
import { isMaStudioMode } from "@/lib/access";
import { fetchMaClasses } from "@/lib/api/crm-classes";
import { fetchMaCourses } from "@/lib/api/crm-courses";
import { apiClearAttendance, apiMarkAttendance, fetchMaRoster, type MaAttendanceRow } from "@/lib/api/crm-operations";
import { fetchMaRooms } from "@/lib/api/crm-rooms";
import { fetchMaTeachers } from "@/lib/api/crm-teachers";
import { db } from "@/lib/db";
import { localDayKey } from "@/lib/utils";
import type { Attendance, AttendStatus, Course, Room, Student, StudioClass, User } from "@/types";

/** Bước Hoàn tác: trạng thái điểm danh trước khi thao tác. */
export type AttendanceUndoStep = {
  classId: string;
  studentId: string;
  day: string;
  previous: Attendance | null;
  previousRemaining: number;
};

/* ───────── Danh mục lớp (dùng chung demo + MA) ───────── */

export type AttendanceClassData = {
  classes: StudioClass[];
  courses: Course[];
  rooms: Room[];
  users: User[];
  loading: boolean;
  reload: () => void;
};

export function useAttendanceClasses(): AttendanceClassData {
  const ma = isMaStudioMode();
  const dClasses = useLiveQuery(() => (ma ? [] : db.classes.toArray()), [ma]) ?? [];
  const dCourses = useLiveQuery(() => (ma ? [] : db.courses.toArray()), [ma]) ?? [];
  const dRooms = useLiveQuery(() => (ma ? [] : db.rooms.toArray()), [ma]) ?? [];
  const dUsers = useLiveQuery(() => (ma ? [] : db.users.toArray()), [ma]) ?? [];

  const [maData, setMaData] = useState<Omit<AttendanceClassData, "reload" | "loading">>({ classes: [], courses: [], rooms: [], users: [] });
  const [loading, setLoading] = useState(ma);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!ma) {
      setLoading(false);
      return;
    }
    let alive = true;
    setLoading(true);
    void Promise.all([
      fetchMaClasses().catch(() => [] as StudioClass[]),
      fetchMaCourses().catch(() => [] as Course[]),
      fetchMaRooms().catch(() => [] as Room[]),
      fetchMaTeachers().catch(() => [] as User[]),
    ])
      .then(([classes, courses, rooms, users]) => {
        if (alive) setMaData({ classes, courses, rooms, users });
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [ma, tick]);

  if (ma) return { ...maData, loading, reload };
  return { classes: dClasses, courses: dCourses, rooms: dRooms, users: dUsers, loading: false, reload };
}

/* ───────── Học viên của buổi + điểm danh ───────── */

export type AttendanceRosterData = {
  /** Học viên của buổi (kể cả đang bảo lưu — trang tự ẩn). */
  roster: Student[];
  /** Học viên đang bảo lưu bao trùm ngày buổi. */
  frozenIds: Set<string>;
  attendance: Attendance[];
  /** "" khi thành công; "subscription" khi không trừ được buổi; chuỗi khác là lỗi từ API. */
  mark: (studentId: string, status: AttendStatus) => Promise<string>;
  restore: (step: AttendanceUndoStep) => Promise<void>;
  reload: () => void;
};

const MA_AVATAR = "#5d5cc4";

function rosterStudent(row: MaAttendanceRow, courseId: string): Student {
  return {
    id: row.studentId,
    name: row.name,
    phone: row.phone ?? "",
    email: "",
    birthDay: "",
    avatarColor: MA_AVATAR,
    status: row.studentStatus === "trial" ? "trial" : row.studentStatus === "active" ? "active" : "paused",
    subscriptionId: row.subscriptionId,
    courseId,
    branchId: "",
    level: "begin",
    remainingSessions: row.remainingSessions,
    debt: 0,
    parentName: "",
    parentPhone: "",
    flagged: false,
    joinedDay: "",
    notes: [],
  };
}

/**
 * `classId` và `klass` là buổi đang chọn trên trang điểm danh.
 * Demo: đọc Dexie + `setAttendance` cũ. MA: `GET/PUT/DELETE /classes/{id}/attendance`.
 */
export function useAttendanceRoster(classId: string, klass: StudioClass | undefined): AttendanceRosterData {
  const ma = isMaStudioMode();
  const today = localDayKey();
  const dClassStudents = useLiveQuery(() => (ma ? [] : db.classStudents.toArray()), [ma]) ?? [];
  const dStudents = useLiveQuery(() => (ma ? [] : db.students.toArray()), [ma]) ?? [];
  const dHolds = useLiveQuery(() => (ma ? [] : db.holds.toArray()), [ma]) ?? [];
  const dAttendance = useLiveQuery(() => (ma ? [] : db.attendance.toArray()), [ma]) ?? [];

  const [maState, setMaState] = useState<{ classId: string; day: string; rows: MaAttendanceRow[]; courseId: string } | null>(null);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!ma || !classId) return;
    let alive = true;
    void fetchMaRoster(classId)
      .then((r) => {
        if (alive) setMaState({ classId, day: r.day, rows: r.students, courseId: r.courseId });
      })
      .catch(() => {
        if (alive) setMaState({ classId, day: "", rows: [], courseId: "" });
      });
    return () => {
      alive = false;
    };
  }, [ma, classId, tick]);

  const maCurrent = ma && maState?.classId === classId ? maState : null;

  const ids = dClassStudents.filter((cs) => cs.classId === classId).map((cs) => cs.studentId);
  const demoRoster =
    ids.length > 0
      ? dStudents.filter((s) => ids.includes(s.id))
      : dStudents.filter((s) => s.courseId === (klass?.courseId ?? ""));
  const demoFrozenIds = new Set(
    dHolds
      .filter((h) => h.status === "approved" && h.fromDay <= today && h.toDay >= today)
      .map((h) => h.studentId),
  );

  const maRoster = useMemo(() => {
    if (!maCurrent) return { roster: [] as Student[], frozenIds: new Set<string>(), attendance: [] as Attendance[] };
    const roster = maCurrent.rows.map((r) => rosterStudent(r, maCurrent.courseId));
    const frozenIds = new Set(maCurrent.rows.filter((r) => r.onHold).map((r) => r.studentId));
    const attendance: Attendance[] = maCurrent.rows
      .filter((r) => r.status !== null)
      .map((r) => ({
        id: `${classId}_student_${r.studentId}`,
        classId,
        personId: r.studentId,
        subject: "student",
        day: maCurrent.day,
        status: r.status as AttendStatus,
        waived: r.waived,
        studentId: r.studentId,
      }));
    return { roster, frozenIds, attendance };
  }, [maCurrent, classId]);

  const mark = useCallback(
    async (studentId: string, status: AttendStatus): Promise<string> => {
      if (!ma) {
        return setAttendance({ classId, personId: studentId, subject: "student", status });
      }
      try {
        await apiMarkAttendance(classId, studentId, status);
        return "";
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message.trim() : "";
        return msg || "subscription";
      }
    },
    [ma, classId],
  );

  const restore = useCallback(
    async (step: AttendanceUndoStep): Promise<void> => {
      if (!ma) {
        await restoreAttendance(step);
        return;
      }
      if (step.previous) {
        await apiMarkAttendance(step.classId, step.studentId, step.previous.status);
      } else {
        await apiClearAttendance(step.classId, step.studentId);
      }
      reload();
    },
    [ma, reload],
  );

  if (ma) {
    return { ...maRoster, mark, restore, reload };
  }
  return { roster: demoRoster, frozenIds: demoFrozenIds, attendance: dAttendance, mark, restore, reload };
}
