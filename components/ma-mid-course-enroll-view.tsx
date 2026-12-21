"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { MaQuoteSummary, MaSellPromoFields } from "@/components/ma-sell-promo-fields";
import type { MaQuote } from "@/lib/api/crm-growth";
import { Badge, Button, Card, Field, inputClass } from "@/components/ui";
import { useConfirmAction } from "@/components/confirm-action";
import { canSellSubscription } from "@/lib/access";
import { fetchMaSkus, type MaSku } from "@/lib/api/crm-skus";
import { apiCreateStudent, fetchMaStudents, type MaStudent } from "@/lib/api/crm-students";
import type { MaCourse } from "@/lib/api/crm-courses";
import { apiEnrollMidCourse } from "@/lib/api/crm-subscriptions";
import { useMaCatalogData } from "@/lib/hooks/use-ma-catalog-data";
import { useI18n } from "@/lib/i18n";
import { canJoinAtSession, levelLabel } from "@/lib/rules";
import { nextJoinSession, sessionsLeftInCourse } from "@/lib/schedule";
import { formatVnd } from "@/lib/utils";
import { StudentQuickPicker } from "@/components/student-quick-picker";
import { useAuthStore } from "@/stores/auth-store";
import { useStudioBranch } from "@/stores/branch-store";
import { notifySuccess } from "@/stores/success-popup-store";

function errorText(e: unknown) {
  return e instanceof Error ? e.message : "Lỗi không xác định";
}

/** Ghi danh giữa khóa qua API MA (`POST /subscriptions/mid-course`). */
export function MaMidCourseEnrollView() {
  const { lang, t } = useI18n();
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canSell = canSellSubscription(role);
  const { branchId } = useStudioBranch();
  const { courses, classes, branches } = useMaCatalogData();

  const searchParams = useSearchParams();
  const initialStudentId = (searchParams.get("student") || "").trim();

  const [students, setStudents] = useState<MaStudent[]>([]);
  const [skus, setSkus] = useState<MaSku[]>([]);
  const [studentId, setStudentId] = useState(initialStudentId);
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [courseId, setCourseId] = useState("");
  const [skuId, setSkuId] = useState("");
  const [discount, setDiscount] = useState("");
  const [promoName, setPromoName] = useState("");
  const [promotionId, setPromotionId] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [points, setPoints] = useState("");
  const [quote, setQuote] = useState<MaQuote | null>(null);
  const [quoteError, setQuoteError] = useState("");
  const [note, setNote] = useState("");
  const onQuote = useCallback((next: MaQuote | null, err: string) => {
    setQuote(next);
    setQuoteError(err);
  }, []);
  const [busy, setBusy] = useState(false);
  const confirm = useConfirmAction();
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const reload = useCallback(async () => {
    try {
      const [st, sk] = await Promise.all([
        fetchMaStudents({ branchId }),
        fetchMaSkus(),
      ]);
      setStudents(st);
      setSkus(sk.filter((s) => s.kind === "course" && s.status === "active"));
    } catch (e) {
      setError(errorText(e));
    }
  }, [branchId]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const offers = useMemo(() => {
    return courses
      .filter((c) => c.active && (branchId === "all" || c.branchId === branchId))
      .map((course) => {
        const rows = classes.filter((cl) => cl.courseId === course.id);
        const next = nextJoinSession(rows);
        const gate = next ? canJoinAtSession(course.level, next.index, lang) : { ok: false, reason: t.enroll.ended };
        const granted = next ? sessionsLeftInCourse(rows, next.index) : 0;
        return { course, next, gate, granted };
      });
  }, [courses, classes, branchId, lang, t.enroll.ended]);

  const picked = offers.find((o) => o.course.id === courseId);
  const sku = skus.find((s) => s.id === skuId);
  const listPrice = sku?.price ?? 0;
  const discountNum = Math.max(0, Math.trunc(Number(discount) || 0));
  const payable = quote ? quote.payable : Math.max(0, listPrice - discountNum);
  const pointsNum = Math.max(0, Math.trunc(Number(points) || 0));
  const codes = promoCode.trim() ? [promoCode.trim().toUpperCase()] : [];

  return (
    <div>
      <h1 className="crm-page-title">{t.nav.midEnroll}</h1>
      <p className="mt-1 text-sm text-slate-500">
        Ghi danh theo SKU đủ buổi/giá. Kỳ này còn ít buổi hơn gói — phần còn lại học kỳ sau khi sinh kỳ kế tiếp.
      </p>

      {!canSell ? (
        <Card className="mt-5 p-4 text-sm text-slate-600">
          Vai trò của bạn không có quyền ghi danh giữa khóa.
        </Card>
      ) : (
        <div className="mt-5 grid gap-4">
          {/* Bước 1: Học viên */}
          <Card className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">1. Chọn học viên</h2>
              <Button variant="outline" type="button" onClick={() => setCreatingStudent((v) => !v)}>
                {creatingStudent ? "Chọn HV có sẵn" : "+ Tạo nhanh HV"}
              </Button>
            </div>
            {creatingStudent ? (
              <div className="mt-3 grid gap-3 md:grid-cols-3 md:items-end">
                <Field label="Họ tên *"><input className={inputClass} value={newName} onChange={(e) => setNewName(e.target.value)} /></Field>
                <Field label="SĐT"><input className={inputClass} value={newPhone} onChange={(e) => setNewPhone(e.target.value)} /></Field>
                <Button
                  type="button"
                  disabled={busy || !newName.trim()}
                  onClick={() => {
                    confirm.ask(
                      {
                        title: "Tạo học viên mới?",
                        message: `${newName.trim()}${newPhone.trim() ? ` · ${newPhone.trim()}` : ""}. Học viên sẽ được thêm vào danh sách và chọn sẵn để ghi danh.`,
                        confirmLabel: "Tạo học viên",
                      },
                      async () => {
                        setBusy(true);
                        try {
                          const created = await apiCreateStudent({
                            name: newName,
                            phone: newPhone,
                            email: "",
                            branchId: branchId !== "all" ? branchId : branches[0]?.id ?? "",
                            level: "begin",
                            status: "active",
                            parentName: "",
                            parentPhone: "",
                            note: "",
                          });
                          setNewName("");
                          setNewPhone("");
                          setCreatingStudent(false);
                          await reload();
                          setStudentId(created.id);
                        } finally {
                          setBusy(false);
                        }
                      },
                    );
                  }}
                >
                  Lưu học viên
                </Button>
              </div>
            ) : (
              <div className="mt-3 max-w-md">
                <StudentQuickPicker students={students} value={studentId} onChange={setStudentId} />
              </div>
            )}
          </Card>

          {/* Bước 2: Khóa còn buổi */}
          <Card className="p-4">
            <h2 className="font-semibold">2. Chọn khóa học đang mở</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              {offers.length === 0 ? (
                <p className="text-sm text-slate-500">Chưa có khóa học nào.</p>
              ) : (
                offers.map((o) => {
                  const selected = o.course.id === courseId;
                  const disabled = !o.next || !o.gate.ok || o.granted <= 0;
                  return (
                    <button
                      key={o.course.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => setCourseId(o.course.id)}
                      className={`rounded-xl border p-3 text-left transition-colors ${
                        selected
                          ? "border-[var(--brand-500)] bg-[var(--brand-50)]"
                          : "border-[var(--border)] bg-white hover:border-slate-300"
                      } disabled:cursor-not-allowed disabled:opacity-50`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{o.course.name}</span>
                        <Badge tone={disabled ? "neutral" : "ok"}>{levelLabel(o.course.level)}</Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        {o.next
                          ? `Vào từ buổi #${o.next.index} (${o.next.day}) · còn ${o.granted} buổi`
                          : o.gate.reason}
                      </p>
                    </button>
                  );
                })
              )}
            </div>
          </Card>

          {/* Bước 3: Chọn SKU & xác nhận */}
          <Card className="p-4">
            <h2 className="font-semibold">3. Chọn gói (SKU) & xác nhận</h2>
            <div className="mt-3 grid gap-3 md:grid-cols-4 md:items-end">
              <Field label="Gói học (SKU) *">
                <select className={inputClass} value={skuId} onChange={(e) => setSkuId(e.target.value)}>
                  <option value="">Chọn gói…</option>
                  {skus.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.sessions} buổi · {formatVnd(s.price)})</option>
                  ))}
                </select>
              </Field>
              <Field label="Giảm giá (VNĐ)">
                <input className={inputClass} type="number" min={0} value={discount} disabled={Boolean(promotionId) || pointsNum > 0} onChange={(e) => setDiscount(e.target.value)} />
              </Field>
              <Field label="Tên khuyến mãi">
                <input className={inputClass} value={promoName} disabled={Boolean(promotionId)} onChange={(e) => setPromoName(e.target.value)} />
              </Field>
              <Field label="Ghi chú">
                <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
              </Field>
            </div>
            <div className="mt-3">
              <MaSellPromoFields
                studentId={studentId}
                courseId={courseId}
                listPrice={listPrice}
                promotionId={promotionId}
                code={promoCode}
                points={points}
                onPromotionId={setPromotionId}
                onCode={setPromoCode}
                onPoints={setPoints}
                onQuote={onQuote}
              />
              <div className="mt-2">
                <MaQuoteSummary quote={quote} error={quoteError} />
              </div>
            </div>

            {picked && sku ? (
              <dl className="mt-4 grid max-w-md grid-cols-2 gap-1 text-sm">
                <dt className="text-slate-500">Buổi gói (SKU)</dt>
                <dd className="text-right font-semibold tabular-nums">{sku.sessions} buổi</dd>
                <dt className="text-slate-500">Kỳ này còn</dt>
                <dd className="text-right tabular-nums">{picked.granted} buổi</dd>
                <dt className="text-slate-500">Học phí SKU</dt>
                <dd className="text-right tabular-nums">{formatVnd(listPrice)}</dd>
                <dt className="font-semibold">Thành tiền</dt>
                <dd className="text-right text-base font-bold text-[var(--brand-600)] tabular-nums">{formatVnd(payable)}</dd>
                {quote ? (
                  <>
                    <dt className="text-slate-500">Giảm (promotion / point)</dt>
                    <dd className="text-right tabular-nums">{formatVnd(quote.discount)}</dd>
                  </>
                ) : null}
                {picked.granted < sku.sessions ? (
                  <p className="col-span-2 mt-1 text-xs text-slate-500">
                    Kỳ này {picked.granted}/{sku.sessions} buổi — phần còn lại học tiếp kỳ sau (carry).
                  </p>
                ) : null}
              </dl>
            ) : null}

            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                disabled={busy || !studentId || !courseId || !skuId || Boolean(quoteError)}
                onClick={() => {
                  const who = students.find((st) => st.id === studentId)?.name ?? "";
                  confirm.ask(
                    {
                      title: "Xác nhận ghi danh giữa khóa?",
                      message: `${who ? `${who} · ` : ""}${picked?.course.name ?? "khóa đã chọn"} · ${sku?.name ?? ""} · ${sku?.sessions ?? 0} buổi SKU · thanh toán ${formatVnd(payable)}. Kỳ này còn ${picked?.granted ?? 0} buổi; phần còn lại học kỳ sau.`,
                      confirmLabel: "Ghi danh",
                    },
                    async () => {
                      setBusy(true);
                      setDone("");
                      try {
                        const program = picked?.course as MaCourse | undefined;
                        const res = await apiEnrollMidCourse({
                          studentId,
                          courseId,
                          skuId,
                          termId: program?.currentTermId ?? undefined,
                          discountAmount: quote ? 0 : discountNum,
                          promotionName: quote?.promotionName || promoName,
                          promotionId: promotionId || undefined,
                          codes,
                          pointsToSpend: pointsNum || undefined,
                          note,
                        });
                        const pendingNote =
                          res.subscription.status === "pending"
                            ? " · Trạng thái chờ kích hoạt — kích hoạt tại mục Gói đã bán."
                            : "";
                        const doneText = `Đã ghi danh giữa khóa thành công (${res.grantedSessions} buổi SKU · ${formatVnd(res.subscription.finalPrice)}${res.termSessionsLeft ? ` · kỳ này ${res.termSessionsLeft} buổi` : ""}${pendingNote}).`;
                        setDone(doneText);
                        notifySuccess(doneText);
                        setDiscount("");
                        setPromoName("");
                        setPromotionId("");
                        setPromoCode("");
                        setPoints("");
                        setQuote(null);
                        setNote("");
                      } finally {
                        setBusy(false);
                      }
                    },
                  );
                }}
              >
                Xác nhận ghi danh giữa khóa · {formatVnd(payable)}
              </Button>
              {confirm.dialog}
              {done ? (
                <Link href="/subscriptions" className="text-sm font-semibold text-[var(--brand-600)] hover:underline">
                  Xem danh sách Subscription →
                </Link>
              ) : null}
            </div>
            {error ? <p className="mt-3 text-sm text-rose-700">{error}</p> : null}
          </Card>
        </div>
      )}
    </div>
  );
}
