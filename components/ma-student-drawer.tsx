"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { useConfirmAction } from "@/components/confirm-action";
import { CrmDrawerShell, useOverlayClose } from "@/components/crm-overlay";
import { EntityRef } from "@/components/entity-ref";
import { MaHoldRequestModal } from "@/components/ma-operations-actions";
import { DrawerSkeleton } from "@/components/skeletons";
import { Badge, Button, ctaOutline, ctaPrimary, inputClass } from "@/components/ui";
import { canAccessPath, canApproveHold, canRequestHold, canSeeContact, canSeeMoney, canSellSubscription } from "@/lib/access";
import {
  fetchMaStudentDetail,
  type MaStudent,
  type MaStudentComputedStatus,
  type MaStudentSubscription,
} from "@/lib/api/crm-students";
import { fetchMaInstallments, type MaInstallment } from "@/lib/api/crm-finance";
import { apiDecideHold, fetchMaHolds, type MaHold } from "@/lib/api/crm-operations";
import { useI18n } from "@/lib/i18n";
import { holdStatusLabel } from "@/lib/labels";
import { levelLabel } from "@/lib/rules";
import { formatVnd, localDayKey } from "@/lib/utils";
import type { Role } from "@/types";

type Tab = "overview" | "packages" | "money" | "holds";

const STATUS_LABEL: Record<MaStudentComputedStatus, string> = {
  active: "Đang học",
  expired: "Hết gói",
  no_package: "Chưa có gói",
  hold: "Bảo lưu",
  trial: "Học thử",
  paused: "Tạm nghỉ",
  inactive: "Ngừng học",
};

const STATUS_TONE: Record<MaStudentComputedStatus, "ok" | "warn" | "danger" | "neutral" | "info"> = {
  active: "ok",
  expired: "warn",
  no_package: "warn",
  hold: "info",
  trial: "neutral",
  paused: "neutral",
  inactive: "danger",
};

const SUB_STATUS_LABEL: Record<string, string> = {
  active: "Đang dùng",
  expired: "Hết hạn",
  cancelled: "Đã hủy",
};

const INSTALLMENT_LABEL: Record<string, string> = {
  pending: "Chờ thu",
  partial: "Thu một phần",
  paid: "Đã thu",
  overdue: "Quá hạn",
  void: "Đã hủy",
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-400">{label}</dt>
      <dd className="mt-0.5 font-semibold text-slate-800">{value || "—"}</dd>
    </div>
  );
}

/** Drawer chi tiết học viên MA: hồ sơ, gói học, học phí (theo quyền), bảo lưu (xin / duyệt / kết thúc). */
export function MaStudentDrawer({
  studentId,
  role,
  onClose,
  onEdit,
}: {
  studentId: string;
  role: Role | Role[] | undefined;
  onClose: () => void;
  onEdit: (student: MaStudent) => void;
}) {
  const { lang } = useI18n();
  const { leaving, requestClose } = useOverlayClose(onClose);
  const seeContact = canSeeContact(role);
  const seeMoney = canSeeMoney(role);
  const seeHolds = canAccessPath(role, "/holds");
  const canEnroll = canSellSubscription(role);
  const canRequest = canRequestHold(role);
  const canDecide = canApproveHold(role);
  const today = localDayKey();

  const [tab, setTab] = useState<Tab>("overview");
  const [student, setStudent] = useState<MaStudent | null>(null);
  const [subs, setSubs] = useState<MaStudentSubscription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [installments, setInstallments] = useState<MaInstallment[] | null>(null);
  const [holds, setHolds] = useState<MaHold[] | null>(null);
  const [tabError, setTabError] = useState("");

  const [holdModal, setHoldModal] = useState(false);
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectText, setRejectText] = useState("");
  const confirm = useConfirmAction();
  const [holdBusy, setHoldBusy] = useState("");

  useEffect(() => {
    // Drawer được mount lại mỗi lần mở (parent dùng `key`), nên state ban đầu đã sạch.
    let alive = true;
    fetchMaStudentDetail(studentId)
      .then((res) => {
        if (!alive) return;
        setStudent(res.student);
        setSubs(res.subscriptions);
      })
      .catch((e) => {
        if (alive) setError(e instanceof Error ? e.message : "Không tải được học viên");
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [studentId]);

  useEffect(() => {
    if (tab === "money" && seeMoney && installments === null) {
      let alive = true;
      fetchMaInstallments({ studentId })
        .then((rows) => {
          if (alive) setInstallments(rows);
        })
        .catch((e) => {
          if (alive) setTabError(e instanceof Error ? e.message : "Không tải được học phí");
        });
      return () => {
        alive = false;
      };
    }
    if (tab === "holds" && seeHolds && holds === null) {
      let alive = true;
      fetchMaHolds({ status: "all" })
        .then((rows) => {
          if (alive) setHolds(rows.filter((h) => h.studentId === studentId));
        })
        .catch((e) => {
          if (alive) setTabError(e instanceof Error ? e.message : "Không tải được bảo lưu");
        });
      return () => {
        alive = false;
      };
    }
  }, [tab, seeMoney, seeHolds, studentId, installments, holds]);

  /** Tải lại hồ sơ + gói (sau khi bảo lưu đổi trạng thái, trạng thái học viên có thể đổi). */
  async function refreshStudent() {
    try {
      const res = await fetchMaStudentDetail(studentId);
      setStudent(res.student);
      setSubs(res.subscriptions);
    } catch {
      // giữ dữ liệu cũ nếu tải lại lỗi
    }
  }

  /** Throw khi lỗi để popup xác nhận hiện lỗi và giữ nguyên. */
  async function runHoldAction(id: string, action: "approve" | "reject" | "end", reason = "") {
    setHoldBusy(id);
    try {
      await apiDecideHold(id, action, reason);
      setRejectingId(null);
      setRejectText("");
      setHolds(null);
      void refreshStudent();
    } finally {
      setHoldBusy("");
    }
  }

  const tabs: { id: Tab; label: string; show: boolean }[] = [
    { id: "overview", label: "Hồ sơ", show: true },
    { id: "packages", label: "Gói học", show: true },
    { id: "money", label: "Học phí", show: seeMoney },
    { id: "holds", label: "Bảo lưu", show: seeHolds },
  ];

  return (
    <>
    <CrmDrawerShell leaving={leaving} onClose={requestClose} closeLabel="Đóng">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="min-w-0">
          <p className="font-mono text-xs text-slate-500">{student?.code ?? ""}</p>
          <h2 className="truncate text-lg font-semibold text-slate-900">{student?.name ?? "Học viên"}</h2>
        </div>
        <button
          type="button"
          onClick={requestClose}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          aria-label="Đóng"
        >
          <X size={18} />
        </button>
      </div>

      {loading ? (
        <div className="p-5">
          <DrawerSkeleton />
        </div>
      ) : error || !student ? (
        <p className="p-5 text-sm text-rose-700">{error || "Không tìm thấy học viên"}</p>
      ) : (
        <>
          <div role="tablist" className="flex gap-1 overflow-x-auto border-b border-slate-100 px-3">
            {tabs
              .filter((x) => x.show)
              .map((x) => (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  aria-selected={tab === x.id}
                  onClick={() => setTab(x.id)}
                  className={
                    tab === x.id
                      ? "border-b-2 border-[var(--brand-500)] px-3 py-3 text-sm font-semibold text-[var(--brand-600)]"
                      : "border-b-2 border-transparent px-3 py-3 text-sm text-slate-500 hover:text-slate-800"
                  }
                >
                  {x.label}
                </button>
              ))}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {tab === "overview" ? (
              <div className="space-y-4">
                <div className="flex flex-wrap gap-1.5">
                  <Badge tone={STATUS_TONE[student.computedStatus]}>{STATUS_LABEL[student.computedStatus]}</Badge>
                  <Badge>{levelLabel(student.level)}</Badge>
                </div>
                <dl className="grid gap-4 rounded-xl border border-[var(--border)] bg-white p-4 text-sm sm:grid-cols-2">
                  <Field label="Số điện thoại" value={seeContact ? student.phone : "—"} />
                  <Field label="Email" value={seeContact ? student.email : "—"} />
                  <Field label="Ngày sinh" value={student.birthDay} />
                  <Field label="Ngày vào" value={student.joinedDay} />
                  <Field label="Buổi còn lại (gói đang dùng)" value={String(student.activeRemainingSessions)} />
                  <Field label="Phụ huynh" value={student.parentName} />
                  <Field label="SĐT phụ huynh" value={seeContact ? student.parentPhone : "—"} />
                </dl>
                {student.note ? (
                  <div className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm">
                    <p className="text-xs text-slate-400">Ghi chú</p>
                    <p className="mt-1 whitespace-pre-line text-slate-700">{student.note}</p>
                  </div>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  {canEnroll ? (
                    <Link href={`/mid-course-enroll?student=${studentId}`} className={ctaPrimary}>
                      Ghi danh
                    </Link>
                  ) : null}
                  {canRequest ? (
                    <Button type="button" variant="outline" onClick={() => setHoldModal(true)}>
                      Xin bảo lưu
                    </Button>
                  ) : null}
                  <Button type="button" variant="outline" onClick={() => onEdit(student)}>
                    Sửa hồ sơ
                  </Button>
                </div>
              </div>
            ) : null}

            {tab === "packages" ? (
              <div className="space-y-3">
                {canEnroll ? (
                  <div>
                    <Link href={`/mid-course-enroll?student=${studentId}`} className={ctaPrimary}>
                      + Ghi danh gói mới
                    </Link>
                  </div>
                ) : null}
                {subs.length === 0 ? (
                  <p className="text-sm text-slate-500">Học viên chưa có gói học.</p>
                ) : (
                  <ul className="space-y-3">
                    {subs.map((s) => (
                      <li key={s.id} className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{s.skuName}</p>
                            <p className="mt-0.5 text-xs text-slate-500">
                              <EntityRef id={s.id} /> · Khóa <EntityRef id={s.courseId} />
                            </p>
                          </div>
                          <Badge tone={s.status === "active" ? "ok" : "neutral"}>
                            {SUB_STATUS_LABEL[s.status] ?? s.status}
                          </Badge>
                        </div>
                        <p className="mt-1 tabular-nums text-slate-500">
                          {s.day} → {s.endDay}
                        </p>
                        <p className="mt-1 text-slate-700">
                          Còn {s.remainingSessions}/{s.sessions} buổi · {formatVnd(s.finalPrice)}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ) : null}

            {tab === "money" ? (
              <div className="space-y-3">
                {tabError ? <p className="text-sm text-rose-700">{tabError}</p> : null}
                {installments === null && !tabError ? (
                  <p className="text-sm text-slate-500">Đang tải…</p>
                ) : null}
                {installments && installments.length === 0 ? (
                  <p className="text-sm text-slate-500">Chưa có khoản học phí.</p>
                ) : null}
                {installments && installments.length > 0 ? (
                  <ul className="space-y-3">
                    {installments.map((i) => (
                      <li key={i.id} className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{i.title}</p>
                            <p className="mt-0.5 text-xs">
                              <EntityRef id={i.id} href={`/collect-fees?installmentId=${i.id}`} />
                            </p>
                          </div>
                          <Badge tone={i.status === "paid" ? "ok" : i.status === "overdue" ? "danger" : "neutral"}>
                            {INSTALLMENT_LABEL[i.status] ?? i.status}
                          </Badge>
                        </div>
                        <p className="mt-1 tabular-nums text-slate-500">Hạn {i.dueDate || "—"}</p>
                        <p className="mt-1 text-slate-700">
                          Đã thu {formatVnd(i.paidAmount)} / {formatVnd(i.amount)} · còn {formatVnd(i.remainingAmount)}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : null}
                <Link href={`/collect-fees?student=${studentId}`} className="inline-block text-sm font-semibold text-[var(--brand-600)] hover:underline">
                  Thu học phí →
                </Link>
              </div>
            ) : null}

            {tab === "holds" ? (
              <div className="space-y-3">
                {canRequest ? (
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" onClick={() => setHoldModal(true)}>
                      Xin bảo lưu
                    </Button>
                    {canEnroll ? (
                      <Link href="/subscriptions" className={ctaOutline}>
                        Mua gói bảo lưu
                      </Link>
                    ) : null}
                  </div>
                ) : null}
                {tabError ? <p className="text-sm text-rose-700">{tabError}</p> : null}
                {holds === null && !tabError ? <p className="text-sm text-slate-500">Đang tải…</p> : null}
                {holds && holds.length === 0 ? <p className="text-sm text-slate-500">Chưa có yêu cầu bảo lưu.</p> : null}
                {holds && holds.length > 0 ? (
                  <ul className="space-y-3">
                    {holds.map((h) => (
                      <li key={h.id} className="rounded-xl border border-[var(--border)] bg-white p-4 text-sm">
                        <div className="flex items-start justify-between gap-2">
                          <p className="tabular-nums font-semibold text-slate-900">
                            {h.fromDay} → {h.toDay}
                          </p>
                          <Badge tone={h.status === "pending" ? "warn" : h.status === "approved" ? "ok" : h.status === "rejected" ? "danger" : "neutral"}>
                            {holdStatusLabel(h.status, lang)}
                          </Badge>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <EntityRef id={h.id} href={`/holds?open=${h.id}`} />
                          {h.courseName ? <span>· {h.courseName}</span> : null}
                          <span>· {h.hasHoldPackage ? "Có gói bảo lưu" : "Chưa có gói bảo lưu"}</span>
                        </div>
                        {h.reason ? <p className="mt-1 text-slate-700">{h.reason}</p> : null}
                        {h.rejectReason ? <p className="mt-1 text-xs text-rose-700">Lý do từ chối: {h.rejectReason}</p> : null}

                        {canDecide && h.status === "pending" ? (
                          rejectingId === h.id ? (
                            <div className="mt-3 space-y-2">
                              <input
                                className={inputClass}
                                placeholder="Lý do từ chối"
                                value={rejectText}
                                onChange={(e) => setRejectText(e.target.value)}
                              />
                              <div className="flex flex-wrap gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  disabled={holdBusy === h.id}
                                  onClick={() => {
                                    setRejectingId(null);
                                    setRejectText("");
                                  }}
                                >
                                  Quay lại
                                </Button>
                                <Button
                                  type="button"
                                  busy={holdBusy === h.id}
                                  disabled={!rejectText.trim()}
                                  onClick={() =>
                                    confirm.ask(
                                      {
                                        title: "Từ chối yêu cầu bảo lưu?",
                                        message: `Phiếu ${h.fromDay} → ${h.toDay} sẽ bị từ chối. Lý do: “${rejectText.trim()}”.`,
                                        confirmLabel: "Từ chối",
                                        tone: "danger",
                                      },
                                      () => runHoldAction(h.id, "reject", rejectText.trim()),
                                    )
                                  }
                                >
                                  Xác nhận từ chối
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                type="button"
                                busy={holdBusy === h.id}
                                onClick={() =>
                                  confirm.ask(
                                    {
                                      title: "Duyệt yêu cầu bảo lưu?",
                                      message: `Phiếu ${h.fromDay} → ${h.toDay}. Buổi học trong khoảng này được đóng băng, không trừ khi điểm danh.`,
                                      confirmLabel: "Duyệt",
                                    },
                                    () => runHoldAction(h.id, "approve"),
                                  )
                                }
                              >
                                Duyệt
                              </Button>
                              <Button type="button" variant="outline" disabled={holdBusy === h.id} onClick={() => setRejectingId(h.id)}>
                                Từ chối
                              </Button>
                            </div>
                          )
                        ) : null}

                        {canDecide && h.status === "approved" && h.toDay >= today ? (
                          <div className="mt-3">
                            <Button
                              type="button"
                              variant="outline"
                              disabled={holdBusy === h.id}
                              onClick={() =>
                                confirm.ask(
                                  {
                                    title: "Kết thúc bảo lưu sớm?",
                                    message: `Phiếu ${h.fromDay} → ${h.toDay} sẽ chuyển sang Đã hết. Học viên được điểm danh lại từ hôm nay.`,
                                    confirmLabel: "Kết thúc sớm",
                                    tone: "danger",
                                  },
                                  () => runHoldAction(h.id, "end"),
                                )
                              }
                            >
                              Kết thúc sớm
                            </Button>
                          </div>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
          </div>
        </>
      )}
    </CrmDrawerShell>

    {confirm.dialog}

    {holdModal ? (
      <MaHoldRequestModal
        presetStudentId={studentId}
        onClose={() => setHoldModal(false)}
        onCreated={() => {
          setHolds(null);
          void refreshStudent();
        }}
      />
    ) : null}

    </>
  );
}
