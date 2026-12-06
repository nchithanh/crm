"use client";

import { useCallback, useEffect, useState } from "react";
import { isMaStudioMode } from "@/lib/access";
import { fetchMaClasses } from "@/lib/api/crm-classes";
import { fetchMaCourses, type MaCourse } from "@/lib/api/crm-courses";
import { fetchMaRooms, type MaRoom } from "@/lib/api/crm-rooms";
import { fetchMaBranches } from "@/lib/api/crm-tasks";
import { fetchMaTeachers } from "@/lib/api/crm-teachers";
import type { Branch, StudioClass, User } from "@/types";

export type MaCatalogState = {
  branches: Branch[];
  rooms: MaRoom[];
  teachers: User[];
  courses: MaCourse[];
  classes: StudioClass[];
  loading: boolean;
  reload: () => Promise<void>;
};

const EMPTY_BRANCHES: Branch[] = [];
const EMPTY_ROOMS: MaRoom[] = [];
const EMPTY_TEACHERS: User[] = [];
const EMPTY_COURSES: MaCourse[] = [];
const EMPTY_CLASSES: StudioClass[] = [];

/** Tải song song danh mục core (branches, rooms, teachers, courses, classes) khi đăng nhập MA. */
export function useMaCatalogData(): MaCatalogState {
  const ma = isMaStudioMode();
  const [branches, setBranches] = useState<Branch[]>(EMPTY_BRANCHES);
  const [rooms, setRooms] = useState<MaRoom[]>(EMPTY_ROOMS);
  const [teachers, setTeachers] = useState<User[]>(EMPTY_TEACHERS);
  const [courses, setCourses] = useState<MaCourse[]>(EMPTY_COURSES);
  const [classes, setClasses] = useState<StudioClass[]>(EMPTY_CLASSES);
  const [loading, setLoading] = useState(ma);

  const reload = useCallback(async () => {
    if (!isMaStudioMode()) return;
    setLoading(true);
    try {
      const [b, r, t, c, cls] = await Promise.all([
        fetchMaBranches(),
        fetchMaRooms(),
        fetchMaTeachers(),
        fetchMaCourses(),
        fetchMaClasses(),
      ]);
      setBranches(b);
      setRooms(r);
      setTeachers(t);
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

  return { branches, rooms, teachers, courses, classes, loading, reload };
}
