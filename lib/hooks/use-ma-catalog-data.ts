"use client";

import { useCallback, useEffect, useState } from "react";
import { isMaStudioMode } from "@/lib/access";
import { fetchMaClasses } from "@/lib/api/crm-classes";
import { fetchMaCourses, type MaCourse } from "@/lib/api/crm-courses";
import { fetchMaRooms, type MaRoom } from "@/lib/api/crm-rooms";
import { fetchMaBranches, fetchMaStaff } from "@/lib/api/crm-tasks";
import { fetchMaTeachers } from "@/lib/api/crm-teachers";
import type { Branch, StudioClass, User } from "@/types";

export type MaCatalogState = {
  branches: Branch[];
  rooms: MaRoom[];
  /** Role teacher (filter / form chọn GV). */
  teachers: User[];
  /** Teachers + staff — resolve tên GV trên buổi (boss/staff cũng có thể dạy). */
  people: User[];
  courses: MaCourse[];
  classes: StudioClass[];
  loading: boolean;
  reload: () => Promise<void>;
};

const EMPTY_BRANCHES: Branch[] = [];
const EMPTY_ROOMS: MaRoom[] = [];
const EMPTY_TEACHERS: User[] = [];
const EMPTY_PEOPLE: User[] = [];
const EMPTY_COURSES: MaCourse[] = [];
const EMPTY_CLASSES: StudioClass[] = [];

function mergePeople(teachers: User[], staff: User[]): User[] {
  const map = new Map<string, User>();
  for (const u of staff) map.set(u.id, u);
  for (const u of teachers) map.set(u.id, u);
  return [...map.values()];
}

/** Tải song song danh mục core (branches, rooms, teachers, courses, classes) khi đăng nhập MA. */
export function useMaCatalogData(): MaCatalogState {
  const ma = isMaStudioMode();
  const [branches, setBranches] = useState<Branch[]>(EMPTY_BRANCHES);
  const [rooms, setRooms] = useState<MaRoom[]>(EMPTY_ROOMS);
  const [teachers, setTeachers] = useState<User[]>(EMPTY_TEACHERS);
  const [people, setPeople] = useState<User[]>(EMPTY_PEOPLE);
  const [courses, setCourses] = useState<MaCourse[]>(EMPTY_COURSES);
  const [classes, setClasses] = useState<StudioClass[]>(EMPTY_CLASSES);
  const [loading, setLoading] = useState(ma);

  const reload = useCallback(async () => {
    if (!isMaStudioMode()) return;
    setLoading(true);
    try {
      const [b, r, t, staff, c, cls] = await Promise.all([
        fetchMaBranches(),
        fetchMaRooms(),
        fetchMaTeachers(),
        fetchMaStaff(),
        fetchMaCourses(),
        fetchMaClasses(),
      ]);
      setBranches(b);
      setRooms(r);
      setTeachers(t);
      setPeople(mergePeople(t, staff));
      setCourses(c);
      setClasses(cls);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!ma) return;
    void reload();
  }, [ma, reload]);

  return { branches, rooms, teachers, people, courses, classes, loading, reload };
}
