"use client";

import { useEffect, useState } from "react";
import { Field, inputClass } from "@/components/ui";
import {
  apiQuotePromotion,
  fetchMaPromotions,
  type MaPromotion,
  type MaQuote,
} from "@/lib/api/crm-growth";
import { formatVnd } from "@/lib/utils";

export function MaSellPromoFields({
  studentId,
  courseId,
  listPrice,
  promotionId,
  code,
  points,
  onPromotionId,
  onCode,
  onPoints,
  onQuote,
}: {
  studentId: string;
  courseId: string;
  listPrice: number;
  promotionId: string;
  code: string;
  points: string;
  onPromotionId: (v: string) => void;
  onCode: (v: string) => void;
  onPoints: (v: string) => void;
  onQuote: (quote: MaQuote | null, error: string) => void;
}) {
  const [promos, setPromos] = useState<MaPromotion[]>([]);

  useEffect(() => {
    void fetchMaPromotions()
      .then((rows) => setPromos(rows.filter((r) => r.active)))
      .catch(() => setPromos([]));
  }, []);

  useEffect(() => {
    const spend = Math.max(0, Math.trunc(Number(points) || 0));
    const codes = code.trim() ? [code.trim().toUpperCase()] : [];
    if (!promotionId && spend <= 0) {
      onQuote(null, "");
      return;
    }
    if (listPrice <= 0) {
      onQuote(null, "");
      return;
    }
    let cancelled = false;
    void apiQuotePromotion({
      promotion_id: promotionId ? Number(promotionId) : 0,
      student_id: studentId ? Number(studentId) : 0,
      course_id: courseId ? Number(courseId) : 0,
      tuition: listPrice,
      codes,
      points_to_spend: spend,
    })
      .then((quote) => {
        if (!cancelled) onQuote(quote, "");
      })
      .catch((e: unknown) => {
        if (!cancelled) onQuote(null, e instanceof Error ? e.message : "Không báo giá được");
      });
    return () => {
      cancelled = true;
    };
  }, [studentId, courseId, listPrice, promotionId, code, points, onQuote]);

  const selected = promos.find((p) => p.id === promotionId);

  return (
    <div className="grid gap-3 md:grid-cols-3 md:items-end">
      <Field label="Chương trình">
        <select className={inputClass} value={promotionId} onChange={(e) => onPromotionId(e.target.value)}>
          <option value="">Không áp dụng</option>
          {promos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Mã khuyến mãi">
        <input
          className={inputClass}
          value={code}
          disabled={!selected || selected.codeMode === "none"}
          onChange={(e) => onCode(e.target.value.toUpperCase())}
        />
      </Field>
      <Field label="Đổi point">
        <input className={inputClass} type="number" min={0} value={points} onChange={(e) => onPoints(e.target.value)} />
      </Field>
    </div>
  );
}

export function MaQuoteSummary({ quote, error }: { quote: MaQuote | null; error: string }) {
  if (error) return <p className="text-sm text-rose-700">{error}</p>;
  if (!quote) return null;
  return (
    <p className="text-sm text-slate-600">
      Giảm {formatVnd(quote.discount)} · còn {formatVnd(quote.payable)}
      {quote.giftItemName ? ` · quà ${quote.giftItemName}` : ""}
      {quote.giftParkingSessions ? ` · giữ xe ${quote.giftParkingSessions} buổi` : ""}
      {quote.giftHoldSessions ? ` · bảo lưu ${quote.giftHoldSessions} buổi` : ""}
      {quote.pointBalance ? ` · point ${quote.pointBalance}` : ""}
    </p>
  );
}
