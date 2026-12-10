"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { isMaStudioMode } from "@/lib/access";
import { fetchMaCourses } from "@/lib/api/crm-courses";
import { fetchMaInstallments, fetchMaPayments } from "@/lib/api/crm-finance";
import { fetchMaStudents, type MaStudent } from "@/lib/api/crm-students";
import { fetchMaSubscriptions } from "@/lib/api/crm-subscriptions";
import { fetchMaBranches } from "@/lib/api/crm-tasks";
import { db } from "@/lib/db";
import type { Branch, Course, Installment, Payment, Student } from "@/types";

/**
 * Nguồn dữ liệu Tài chính dùng chung cho màn demo (Dexie) và MA (API).
 * MA: map dữ liệu API về đúng shape `Installment` / `Payment` / `Student`
 * để helper trong `lib/finance/metrics.ts` và widget dùng chung không đổi.
 */
export type FinanceData = {
  installments: Installment[];
  payments: Payment[];
  students: Student[];
  courses: Course[];
  branches: Branch[];
};

const EMPTY: FinanceData = { installments: [], payments: [], students: [], courses: [], branches: [] };

/** Khoản/phiếu nhập tên thủ công (không có student_id) → id tạm `n:<tên>` để bảng vẫn hiện tên. */
function keyOf(id: string, name: string) {
  if (id) return id;
  return name ? `n:${name}` : "";
}

function toStudent(s: MaStudent, courseId: string): Student {
  return {
    id: s.id,
    name: s.name,
    phone: s.phone,
    email: s.email,
    birthDay: s.birthDay,
    avatarColor: "#5d5cc4",
    status: s.status === "active" || s.status === "trial" ? s.status : "paused",
    subscriptionId: "",
    courseId,
    branchId: s.branchId,
    level: s.level,
    remainingSessions: 0,
    debt: 0,
    flagged: false,
    parentName: s.parentName,
    parentPhone: s.parentPhone,
    joinedDay: s.joinedDay,
    notes: [],
  };
}

async function loadMaFinance(): Promise<FinanceData> {
  const [insts, pays, studs, subs, courses, branches] = await Promise.all([
    fetchMaInstallments(),
    fetchMaPayments(),
    fetchMaStudents().catch(() => [] as MaStudent[]),
    fetchMaSubscriptions().catch(() => []),
    fetchMaCourses().catch(() => []),
    fetchMaBranches().catch(() => []),
  ]);

  // Khóa của học viên: ưu tiên gói đang active (dùng cho báo cáo doanh thu theo khóa).
  const courseByStudent = new Map<string, string>();
  const sortedSubs = [...subs].sort((a, b) => Number(b.status === "active") - Number(a.status === "active"));
  for (const s of sortedSubs) {
    if (s.studentId && s.courseId && !courseByStudent.has(s.studentId)) courseByStudent.set(s.studentId, s.courseId);
  }

  const installments: Installment[] = insts
    .filter((i) => i.status !== "void")
    .map((i) => ({
      id: i.id,
      subscriptionId: i.subscriptionId,
      studentId: keyOf(i.studentId, i.studentName),
      branchId: i.branchId,
      title: i.title,
      amount: i.amount,
      paid: i.paidAmount,
      dueDay: i.dueDate,
    }));

  const subByInstallment = new Map(insts.map((i) => [i.id, i.subscriptionId]));
  const payments: Payment[] = pays
    .filter((p) => p.status !== "void")
    .map((p) => ({
      id: p.id,
      studentId: keyOf(p.studentId, p.studentName),
      subscriptionId: subByInstallment.get(p.installmentId) ?? "",
      installmentId: p.installmentId,
      branchId: p.branchId,
      amount: p.amount,
      method: p.method === "cash" ? "cash" : "transfer",
      day: p.paidAt,
      note: p.note,
      billNote: p.referenceCode,
      receiptNo: p.receiptNo,
      actorId: p.collectedBy,
    }));

  // Học viên thật + học viên tạm (tên nhập tay) để tra tên trong các bảng.
  const students: Student[] = studs.map((s) => toStudent(s, courseByStudent.get(s.id) ?? ""));
  const known = new Set(students.map((s) => s.id));
  const tempNames = new Map<string, string>();
  for (const row of [...installments, ...payments]) {
    if (row.studentId.startsWith("n:") && !known.has(row.studentId)) {
      tempNames.set(row.studentId, row.studentId.slice(2));
    }
  }
  for (const [id, name] of tempNames) {
    students.push(
      toStudent(
        { id, name, code: "", phone: "", email: "", birthDay: "", branchId: "", level: "begin", status: "active", computedStatus: "active", activeRemainingSessions: 0, parentName: "", parentPhone: "", joinedDay: "", note: "" },
        "",
      ),
    );
  }

  return { installments, payments, students, courses, branches };
}

/** Dữ liệu tài chính cho các màn dùng chung (tổng quan, công nợ, doanh thu, sổ thu). */
export function useFinanceData(): FinanceData & { reload: () => void; loading: boolean } {
  const ma = isMaStudioMode();
  const dInstallments = useLiveQuery(() => (ma ? [] : db.installments.toArray()), [ma]) ?? [];
  const dPayments = useLiveQuery(() => (ma ? [] : db.payments.toArray()), [ma]) ?? [];
  const dStudents = useLiveQuery(() => (ma ? [] : db.students.toArray()), [ma]) ?? [];
  const dCourses = useLiveQuery(() => (ma ? [] : db.courses.toArray()), [ma]) ?? [];
  const dBranches = useLiveQuery(() => (ma ? [] : db.branches.toArray()), [ma]) ?? [];

  const [maData, setMaData] = useState<FinanceData>(EMPTY);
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
    void loadMaFinance()
      .then((d) => {
        if (alive) setMaData(d);
      })
      .catch(() => {
        if (alive) setMaData(EMPTY);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [ma, tick]);

  if (ma) return { ...maData, reload, loading };
  return {
    installments: dInstallments,
    payments: dPayments,
    students: dStudents,
    courses: dCourses,
    branches: dBranches,
    reload,
    loading: false,
  };
}
