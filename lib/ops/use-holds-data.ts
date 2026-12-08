"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { isMaStudioMode } from "@/lib/access";
import { decideHold, endHoldEarly } from "@/lib/actions";
import { apiDecideHold, fetchMaHolds, type MaHold } from "@/lib/api/crm-operations";
import { db } from "@/lib/db";
import { useAuthStore } from "@/stores/auth-store";
import type { Hold } from "@/types";

/** Một phiếu bảo lưu + thông tin hiển thị (gói, buổi đã hủy, gói bảo lưu đã mua). */
export type HoldView = {
  hold: Hold;
  studentName: string;
  avatarColor: string;
  packName: string;
  /** Gói từ 3 tháng trở lên: không cần mua gói bảo lưu riêng. */
  gifted: boolean;
  /** Đã mua gói bảo lưu (SKU kind hold). */
  bought: boolean;
  courseName: string;
  remainingSessions: number;
  skippedSessions: number;
};

export type HoldAction = "approve" | "reject" | "end";

export type HoldsData = {
  views: HoldView[];
  loading: boolean;
  /** "" khi thành công; chuỗi là lỗi hiển thị. */
  decide: (id: string, action: HoldAction, rejectReason?: string) => Promise<string>;
  reload: () => void;
};

function fromMa(h: MaHold): HoldView {
  return {
    hold: h,
    studentName: h.studentName,
    avatarColor: "#5d5cc4",
    packName: h.packName,
    gifted: h.packMonths >= 3,
    bought: h.hasHoldPackage,
    courseName: h.courseName,
    remainingSessions: h.remainingSessions,
    skippedSessions: h.skippedSessions,
  };
}

/** Dữ liệu bảo lưu: demo (Dexie + `decideHold`) hoặc MA (`/holds`). */
export function useHoldsData(): HoldsData {
  const ma = isMaStudioMode();
  const user = useAuthStore((s) => s.user);
  const dHolds = useLiveQuery(() => (ma ? [] : db.holds.toArray()), [ma]) ?? [];
  const dStudents = useLiveQuery(() => (ma ? [] : db.students.toArray()), [ma]) ?? [];
  const dPackages = useLiveQuery(() => (ma ? [] : db.subscriptionPlans.toArray()), [ma]) ?? [];
  const dCourses = useLiveQuery(() => (ma ? [] : db.courses.toArray()), [ma]) ?? [];
  const dSessions = useLiveQuery(() => (ma ? [] : db.classes.toArray()), [ma]) ?? [];
  const dEnrollments = useLiveQuery(() => (ma ? [] : db.subscriptions.toArray()), [ma]) ?? [];

  const [maViews, setMaViews] = useState<HoldView[]>([]);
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
    void fetchMaHolds()
      .then((rows) => {
        if (alive) setMaViews(rows.map(fromMa));
      })
      .catch(() => {
        if (alive) setMaViews([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [ma, tick]);

  const decide = useCallback(
    async (id: string, action: HoldAction, rejectReason = ""): Promise<string> => {
      if (!ma) {
        if (!user) return "";
        if (action === "approve") return decideHold(id, "approved", user.role, user.id);
        if (action === "reject") return decideHold(id, "rejected", user.role, user.id, rejectReason);
        return endHoldEarly(id, user.role, user.id);
      }
      try {
        await apiDecideHold(id, action, rejectReason);
        reload();
        return "";
      } catch (err: unknown) {
        return err instanceof Error ? err.message : "Không thực hiện được.";
      }
    },
    [ma, user, reload],
  );

  if (ma) return { views: maViews, loading, decide, reload };

  const views: HoldView[] = dHolds.map((h) => {
    const student = dStudents.find((s) => s.id === h.studentId);
    const sub =
      dEnrollments.find((e) => e.id === student?.subscriptionId) ??
      dEnrollments.filter((e) => e.studentId === h.studentId).sort((a, b) => b.day.localeCompare(a.day))[0];
    const pack = dPackages.find((p) => p.id === (sub?.planId ?? student?.packageId));
    const course = dCourses.find((c) => c.id === student?.courseId);
    const skipped = dSessions.filter(
      (s) => student && s.courseId === student.courseId && s.status === "cancelled" && s.day >= h.fromDay && s.day <= h.toDay,
    );
    return {
      hold: h,
      studentName: student?.name ?? "",
      avatarColor: student?.avatarColor ?? "#111111",
      packName: pack?.name ?? "",
      gifted: Boolean(pack && pack.months >= 3),
      bought: dEnrollments.some((e) => e.studentId === h.studentId && e.planId === "phold"),
      courseName: course?.name ?? "",
      remainingSessions: student?.remainingSessions ?? h.credits,
      skippedSessions: skipped.length,
    };
  });

  return { views, loading: false, decide, reload };
}
