import { crmFetch } from "@/lib/api/crm-client";
import type { ClassStatus, Course, CourseTeacher, Level, StudioClass } from "@/types";

export type MaCourse = Course & {
  classesGenerated: boolean;
  canDelete: boolean;
  classCount: number;
  studentCount: number;
  teachers: CourseTeacher[];
  roomIds: string[];
  /** Model B: kỳ đang học (`course_terms.id`). */
  currentTermId: string | null;
  seriesId: string | null;
  /** Số thứ tự kỳ hiện tại (`term_no`). */
  seriesTerm: number | null;
  /** Tổng số kỳ đã mở trong CT. */
  termCount: number;
  previousCourseId: string | null;
  previousCourseCode: string | null;
  previousCourseStartDay: string | null;
  previousTermId: string | null;
  nextCourseId: string | null;
  nextCourseCode: string | null;
  nextCourseStartDay: string | null;
  /** Kỳ kế tiếp (`course_terms.id`) nếu đã mở. */
  nextTermId: string | null;
  /** Ngày bắt đầu khóa (kỳ 1), không phải start kỳ hiện tại. */
  programStartDay: string | null;
  programEndDay: string | null;
  /** Đã sinh buổi kỳ hiện tại nhưng chưa có kỳ N+1 (hoặc chưa sinh buổi kỳ sau). */
  nextTermNeedsGenerate: boolean;
};

type ApiCourseTeacher = { teacher_id: number; role: string };
type ApiCourse = {
  id: number;
  code: string;
  current_term_id?: number | null;
  series_id?: string | null;
  series_term?: number | null;
  term_count?: number | null;
  previous_course_id?: number | null;
  previous_course_code?: string | null;
  previous_course_start_day?: string | null;
  previous_term_id?: number | null;
  next_course_id?: number | null;
  next_course_code?: string | null;
  next_course_start_day?: string | null;
  next_term_id?: number | null;
  program_start_day?: string | null;
  program_end_day?: string | null;
  next_term_needs_generate?: boolean;
  branch_id: number;
  name: string;
  style: string;
  level: string;
  slot: string;
  teacher_id: number;
  room_id: number;
  start_day: string | null;
  end_day: string | null;
  weekdays: number[];
  start: string;
  end: string;
  session_count: number;
  capacity: number;
  duration_months: number;
  description: string;
  active: boolean;
  classes_generated: boolean;
  can_delete: boolean;
  class_count: number;
  student_count: number;
  teachers?: ApiCourseTeacher[];
  room_ids?: number[];
};

function mapLevel(level: string): Level {
  return level === "inter" || level === "advance" ? level : "begin";
}

export function mapMaCourse(c: ApiCourse): MaCourse {
  const id = String(c.id);
  const teachers: CourseTeacher[] = (c.teachers ?? []).map((t, i) => ({
    id: `${id}-t${i}`,
    courseId: id,
    teacherId: String(t.teacher_id),
    role: t.role === "assistant" ? "assistant" : "main",
  }));
  const roomIds = (c.room_ids ?? []).map(String).filter((x) => x && x !== "0");

  return {
    id,
    code: c.code || id,
    name: c.name,
    style: c.style || c.name,
    level: mapLevel(c.level),
    slot: c.slot || "",
    branchId: String(c.branch_id),
    teacherId: String(c.teacher_id),
    roomId: c.room_id > 0 ? String(c.room_id) : "",
    startDay: c.start_day || "",
    endDay: c.end_day || "",
    weekdays: Array.isArray(c.weekdays) ? c.weekdays.map(Number) : [],
    start: c.start,
    end: c.end,
    sessionCount: c.session_count,
    capacity: c.capacity,
    durationMonths: c.duration_months,
    description: c.description || "",
    active: Boolean(c.active),
    classesGenerated: Boolean(c.classes_generated),
    canDelete: Boolean(c.can_delete),
    classCount: c.class_count ?? 0,
    studentCount: c.student_count ?? 0,
    teachers,
    roomIds,
    currentTermId: c.current_term_id ? String(c.current_term_id) : null,
    seriesId: c.series_id ? String(c.series_id) : null,
    seriesTerm: c.series_term != null ? Number(c.series_term) : null,
    termCount: c.term_count != null ? Number(c.term_count) : (c.series_term != null ? Number(c.series_term) : 0),
    previousCourseId: c.previous_course_id ? String(c.previous_course_id) : null,
    previousCourseCode: c.previous_course_code ? String(c.previous_course_code) : null,
    previousCourseStartDay: c.previous_course_start_day || null,
    previousTermId: c.previous_term_id ? String(c.previous_term_id) : null,
    nextCourseId: c.next_course_id ? String(c.next_course_id) : null,
    nextCourseCode: c.next_course_code ? String(c.next_course_code) : null,
    nextCourseStartDay: c.next_course_start_day || null,
    nextTermId: c.next_term_id ? String(c.next_term_id) : null,
    programStartDay: c.program_start_day || null,
    programEndDay: c.program_end_day || null,
    nextTermNeedsGenerate: Boolean(c.next_term_needs_generate),
  };
}

export async function fetchMaCourses(opts?: { branchId?: string; active?: boolean }): Promise<MaCourse[]> {
  const q = new URLSearchParams();
  if (opts?.branchId && opts.branchId !== "all") q.set("branch_id", opts.branchId);
  if (opts?.active !== undefined) q.set("active", opts.active ? "1" : "0");
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiCourse[] }>(`/courses${qs ? `?${qs}` : ""}`);
  return (res.data ?? []).map(mapMaCourse);
}

export async function fetchMaCourse(id: string): Promise<MaCourse> {
  const res = await crmFetch<{ data: ApiCourse }>(`/courses/${id}`);
  return mapMaCourse(res.data);
}

export async function fetchMaCourseByCode(code: string): Promise<MaCourse> {
  const res = await crmFetch<{ data: ApiCourse }>(
    `/courses/by-code/${encodeURIComponent(code)}`,
  );
  return mapMaCourse(res.data);
}

export type CourseWriteInput = {
  name: string;
  style?: string;
  level: Level;
  branchId: string;
  teacherId: string;
  assistantIds?: string[];
  roomId?: string;
  weekdays: number[];
  start: string;
  end: string;
  startDay: string;
  endDay?: string;
  sessionCount?: number;
  capacity?: number;
  durationMonths?: number;
  description?: string;
  active?: boolean;
};

function courseWriteBody(input: CourseWriteInput) {
  return {
    name: input.name.trim(),
    style: input.style,
    level: input.level,
    branch_id: Number(input.branchId),
    teacher_id: Number(input.teacherId),
    assistant_ids: (input.assistantIds ?? []).map(Number).filter((n) => n > 0),
    room_id: input.roomId ? Number(input.roomId) : 0,
    weekdays: input.weekdays,
    start: input.start,
    end: input.end,
    start_day: input.startDay,
    end_day: input.endDay || null,
    session_count: input.sessionCount ?? 8,
    capacity: input.capacity ?? 12,
    duration_months: input.durationMonths ?? 1,
    description: input.description ?? "",
    ...(input.active !== undefined ? { active: input.active } : {}),
  };
}

export async function apiCreateCourse(input: CourseWriteInput): Promise<MaCourse> {
  const res = await crmFetch<{ data: ApiCourse }>("/courses", {
    method: "POST",
    body: JSON.stringify(courseWriteBody(input)),
  });
  return mapMaCourse(res.data);
}

/** PATCH khóa — partial hoặc full write fields. */
export async function apiUpdateCourse(id: string, input: Partial<CourseWriteInput>): Promise<MaCourse> {
  const body: Record<string, unknown> = {};
  if (input.name !== undefined) body.name = input.name.trim();
  if (input.style !== undefined) body.style = input.style;
  if (input.level !== undefined) body.level = input.level;
  if (input.branchId !== undefined) body.branch_id = Number(input.branchId);
  if (input.teacherId !== undefined) body.teacher_id = Number(input.teacherId);
  if (input.assistantIds !== undefined) {
    body.assistant_ids = input.assistantIds.map(Number).filter((n) => n > 0);
  }
  if (input.roomId !== undefined) body.room_id = input.roomId ? Number(input.roomId) : 0;
  if (input.weekdays !== undefined) body.weekdays = input.weekdays;
  if (input.start !== undefined) body.start = input.start;
  if (input.end !== undefined) body.end = input.end;
  if (input.startDay !== undefined) body.start_day = input.startDay;
  if (input.endDay !== undefined) body.end_day = input.endDay || null;
  if (input.sessionCount !== undefined) body.session_count = input.sessionCount;
  if (input.capacity !== undefined) body.capacity = Math.max(1, Math.round(input.capacity));
  if (input.durationMonths !== undefined) body.duration_months = input.durationMonths;
  if (input.description !== undefined) body.description = input.description;
  if (input.active !== undefined) body.active = input.active;

  const res = await crmFetch<{ data: ApiCourse }>(`/courses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
  return mapMaCourse(res.data);
}

export async function apiDeactivateCourse(id: string): Promise<MaCourse> {
  const res = await crmFetch<{ data: ApiCourse }>(`/courses/${id}/deactivate`, { method: "POST" });
  return mapMaCourse(res.data);
}

export async function apiActivateCourse(id: string): Promise<MaCourse> {
  const res = await crmFetch<{ data: ApiCourse }>(`/courses/${id}/activate`, { method: "POST" });
  return mapMaCourse(res.data);
}

export async function apiDeleteCourse(id: string): Promise<void> {
  await crmFetch(`/courses/${id}`, { method: "DELETE" });
}

type ApiClass = {
  id: number;
  course_id: number;
  branch_id: number;
  index: number;
  name: string;
  day: string;
  start: string;
  end: string;
  teacher_id: number;
  room_id: number;
  status: string;
  capacity: number;
  note: string;
};

export function mapMaClass(c: ApiClass): StudioClass {
  return {
    id: String(c.id),
    courseId: String(c.course_id),
    branchId: String(c.branch_id),
    index: c.index,
    name: c.name,
    day: c.day,
    start: c.start,
    end: c.end,
    teacherId: c.teacher_id > 0 ? String(c.teacher_id) : "",
    roomId: c.room_id > 0 ? String(c.room_id) : "",
    status: (["upcoming", "ongoing", "completed", "cancelled"].includes(c.status)
      ? c.status
      : "upcoming") as ClassStatus,
    capacity: c.capacity,
    note: c.note || "",
  };
}

export async function fetchMaCourseClasses(
  courseId: string,
  opts?: { termId?: string },
): Promise<StudioClass[]> {
  const q = new URLSearchParams();
  if (opts?.termId) q.set("term_id", opts.termId);
  const qs = q.toString();
  const res = await crmFetch<{ data: ApiClass[] }>(
    `/courses/${courseId}/classes${qs ? `?${qs}` : ""}`,
  );
  return (res.data ?? []).map(mapMaClass);
}

export type MaSeriesTerm = {
  id: string;
  code: string;
  name: string;
  seriesId: string | null;
  seriesTerm: number | null;
  startDay: string;
  endDay: string;
  active: boolean;
  classesGenerated: boolean;
  classCount: number;
  upcomingCount: number;
  ongoingCount: number;
  completedCount: number;
  cancelledCount: number;
  isCurrent: boolean;
};

type ApiSeriesTerm = {
  id: number;
  code: string;
  name: string;
  series_id?: string | null;
  series_term?: number | null;
  start_day: string | null;
  end_day: string | null;
  active: boolean;
  classes_generated: boolean;
  class_count: number;
  upcoming_count?: number;
  ongoing_count?: number;
  completed_count?: number;
  cancelled_count?: number;
  is_current: boolean;
};

export function mapMaSeriesTerm(t: ApiSeriesTerm): MaSeriesTerm {
  return {
    id: String(t.id),
    code: t.code || String(t.id),
    name: t.name,
    seriesId: t.series_id ? String(t.series_id) : null,
    seriesTerm: t.series_term != null ? Number(t.series_term) : null,
    startDay: t.start_day || "",
    endDay: t.end_day || "",
    active: Boolean(t.active),
    classesGenerated: Boolean(t.classes_generated),
    classCount: t.class_count ?? 0,
    upcomingCount: t.upcoming_count ?? 0,
    ongoingCount: t.ongoing_count ?? 0,
    completedCount: t.completed_count ?? 0,
    cancelledCount: t.cancelled_count ?? 0,
    isCurrent: Boolean(t.is_current),
  };
}

export async function fetchMaCourseSeries(courseId: string): Promise<MaSeriesTerm[]> {
  const res = await crmFetch<{ data: ApiSeriesTerm[] }>(`/courses/${courseId}/series`);
  return (res.data ?? []).map(mapMaSeriesTerm);
}

export async function apiGenerateCourseClasses(
  courseId: string,
  sessions: { day: string; start: string; end: string; room_id?: number; teacher_id?: number }[],
): Promise<{
  course: MaCourse;
  classes: StudioClass[];
  nextTerm: MaCourse | null;
  carriedSubscriptions: number;
}> {
  const res = await crmFetch<{
    data: {
      course: ApiCourse;
      classes: ApiClass[];
      next_term?: ApiCourse | null;
      carried_subscriptions?: number;
    };
  }>(`/courses/${courseId}/generate-classes`, {
    method: "POST",
    body: JSON.stringify({ sessions }),
  });
  return {
    course: mapMaCourse(res.data.course),
    classes: (res.data.classes ?? []).map(mapMaClass),
    nextTerm: res.data.next_term ? mapMaCourse(res.data.next_term) : null,
    carriedSubscriptions: Number(res.data.carried_subscriptions ?? 0),
  };
}

/** Tạo kỳ kế tiếp + sinh buổi một bước. */
export async function apiOpenNextTerm(
  courseId: string,
  sessions: { day: string; start: string; end: string; room_id?: number; teacher_id?: number }[],
): Promise<{
  course: MaCourse;
  classes: StudioClass[];
  carriedSubscriptions: number;
}> {
  const res = await crmFetch<{
    data: {
      course: ApiCourse;
      classes: ApiClass[];
      carried_subscriptions?: number;
    };
  }>(`/courses/${courseId}/open-next-term`, {
    method: "POST",
    body: JSON.stringify({ sessions }),
  });
  return {
    course: mapMaCourse(res.data.course),
    classes: (res.data.classes ?? []).map(mapMaClass),
    carriedSubscriptions: Number(res.data.carried_subscriptions ?? 0),
  };
}
