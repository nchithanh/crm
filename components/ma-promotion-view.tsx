"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, Field, inputClass } from "@/components/ui";
import { useConfirmAction } from "@/components/confirm-action";
import { canManagePromotions } from "@/lib/access";
import {
  apiSaveGiftItem,
  apiSavePointSettings,
  apiSavePromotion,
  fetchMaGiftItems,
  fetchMaPointSettings,
  fetchMaPromotions,
  type MaGiftItem,
  type MaPromotion,
} from "@/lib/api/crm-growth";
import { useAuthStore } from "@/stores/auth-store";
import { notifySuccess } from "@/stores/success-popup-store";
import { cn, formatVnd } from "@/lib/utils";

const BENEFIT: Record<string, { label: string; chip: string }> = {
  percent: { label: "Giảm %", chip: "bg-sky-50 text-sky-800" },
  amount: { label: "Giảm tiền", chip: "bg-green-50 text-green-800" },
  sessions: { label: "Tặng buổi", chip: "bg-amber-50 text-amber-800" },
  points: { label: "Đổi point", chip: "bg-teal-50 text-teal-800" },
};

function benefitValue(row: MaPromotion) {
  if (row.benefit === "amount") return formatVnd(row.benefitValue);
  if (row.benefit === "percent") return `${row.benefitValue}%`;
  if (row.benefit === "sessions") return `+${row.benefitValue} buổi`;
  return `${row.benefitValue} point`;
}

export function MaPromotionView() {
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canWrite = canManagePromotions(role);
  const [tab, setTab] = useState<"promo" | "gifts">("promo");
  const [rows, setRows] = useState<MaPromotion[]>([]);
  const [gifts, setGifts] = useState<MaGiftItem[]>([]);
  const [grace, setGrace] = useState("3");
  const [earn, setEarn] = useState("0");
  const [redeem, setRedeem] = useState("0");
  const [name, setName] = useState("");
  const [benefit, setBenefit] = useState("amount");
  const [value, setValue] = useState("0");
  const [giftId, setGiftId] = useState("");
  const [park, setPark] = useState("0");
  const [hold, setHold] = useState("0");
  const [giftName, setGiftName] = useState("");
  const [startDay, setStartDay] = useState("");
  const [endDay, setEndDay] = useState("");
  const [codes, setCodes] = useState("");
  const guard = useConfirmAction();

  async function reload() {
    const [p, g, s] = await Promise.all([fetchMaPromotions(), fetchMaGiftItems(true), fetchMaPointSettings()]);
    setRows(p);
    setGifts(g);
    setGrace(String(s.graceDays));
    setEarn(String(s.earnPointsPer100k));
    setRedeem(String(s.redeemVndPerPoint));
  }
  useEffect(() => {
    void reload();
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="crm-page-title">Promotion</h1>
        <p className="mt-1 text-sm text-slate-500">Cấu hình point, danh mục hiện vật, chương trình giảm giá / tặng quà theo gói.</p>
      </div>
      <Card className="space-y-3 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <div className="rounded-2xl bg-amber-50 p-3">
            <Field label="Số ngày ân hạn point"><input className={inputClass} type="number" min={0} value={grace} onChange={(e) => setGrace(e.target.value)} /></Field>
          </div>
          <div className="rounded-2xl bg-sky-50 p-3">
            <Field label="Point / 100.000đ"><input className={inputClass} type="number" min={0} value={earn} onChange={(e) => setEarn(e.target.value)} /></Field>
          </div>
          <div className="rounded-2xl bg-green-50 p-3">
            <Field label="Đổi 1 point = VNĐ"><input className={inputClass} type="number" min={0} value={redeem} onChange={(e) => setRedeem(e.target.value)} /></Field>
          </div>
        </div>
        {canWrite ? (
          <Button onClick={() => guard.ask({ title: "Lưu cấu hình point?", message: `Ân hạn ${grace} ngày`, confirmLabel: "Lưu" }, async () => {
            await apiSavePointSettings({ graceDays: Number(grace) || 0, earnPointsPer100k: Number(earn) || 0, redeemVndPerPoint: Number(redeem) || 0 });
            notifySuccess("Đã lưu cấu hình point");
          })}>Lưu cấu hình</Button>
        ) : null}
      </Card>
      <div className="flex gap-2">
        <Button variant={tab === "promo" ? "primary" : "outline"} onClick={() => setTab("promo")}>Chương trình</Button>
        <Button variant={tab === "gifts" ? "primary" : "outline"} onClick={() => setTab("gifts")}>Hiện vật</Button>
      </div>
      {tab === "gifts" ? (
        <Card className="space-y-3 p-4">
          {canWrite ? (
            <div className="flex gap-2">
              <input className={inputClass} value={giftName} onChange={(e) => setGiftName(e.target.value)} placeholder="Tên hiện vật" />
              <Button onClick={() => guard.ask({ title: "Thêm hiện vật?", message: giftName, confirmLabel: "Thêm" }, async () => {
                await apiSaveGiftItem({ name: giftName });
                setGiftName("");
                await reload();
                notifySuccess("Đã thêm hiện vật");
              })}>Thêm</Button>
            </div>
          ) : null}
          <ul className="divide-y text-sm">
            {gifts.map((g) => (
              <li key={g.id} className="flex justify-between py-2">
                <span>{g.name}</span>
                <Badge tone={g.status === "active" ? "ok" : "neutral"}>{g.status === "active" ? "Đang dùng" : "Tắt"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <>
          {canWrite ? (
            <Card className="grid gap-3 p-4 md:grid-cols-3">
              <Field label="Tên chương trình"><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Loại">
                <select className={inputClass} value={benefit} onChange={(e) => setBenefit(e.target.value)}>
                  <option value="percent">Giảm %</option>
                  <option value="amount">Giảm tiền</option>
                  <option value="sessions">Tặng buổi</option>
                  <option value="points">Đổi point</option>
                </select>
              </Field>
              <Field label="Giá trị"><input className={inputClass} type="number" value={value} onChange={(e) => setValue(e.target.value)} /></Field>
              <Field label="Hiện vật">
                <select className={inputClass} value={giftId} onChange={(e) => setGiftId(e.target.value)}>
                  <option value="">Không</option>
                  {gifts.filter((g) => g.status === "active").map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                </select>
              </Field>
              <Field label="Buổi giữ xe"><input className={inputClass} type="number" value={park} onChange={(e) => setPark(e.target.value)} /></Field>
              <Field label="Buổi bảo lưu"><input className={inputClass} type="number" value={hold} onChange={(e) => setHold(e.target.value)} /></Field>
              <Field label="Từ ngày"><input className={inputClass} type="date" value={startDay} onChange={(e) => setStartDay(e.target.value)} /></Field>
              <Field label="Đến ngày"><input className={inputClass} type="date" value={endDay} onChange={(e) => setEndDay(e.target.value)} /></Field>
              <Field label="Mã (cách nhau bởi dấu phẩy, trống = không mã)">
                <input className={inputClass} value={codes} onChange={(e) => setCodes(e.target.value.toUpperCase())} />
              </Field>
              <Button className="self-end" onClick={() => guard.ask({ title: "Tạo promotion?", message: name, confirmLabel: "Tạo" }, async () => {
                const codeRows = codes.split(",").map((c) => c.trim()).filter(Boolean).map((code) => ({ code }));
                await apiSavePromotion({
                  name,
                  benefit,
                  benefit_value: Number(value) || 0,
                  gift_item_id: giftId ? Number(giftId) : null,
                  gift_parking_sessions: Number(park) || 0,
                  gift_hold_sessions: Number(hold) || 0,
                  start_day: startDay || null,
                  end_day: endDay || null,
                  active: true,
                  code_mode: codeRows.length ? "or" : "none",
                  codes: codeRows,
                });
                setName("");
                setCodes("");
                await reload();
                notifySuccess("Đã tạo promotion");
              })}>Tạo chương trình</Button>
            </Card>
          ) : null}
          <div className="space-y-2">
            {rows.map((row) => {
              const skin = BENEFIT[row.benefit] ?? BENEFIT.amount;
              const giftNameRow = gifts.find((g) => g.id === row.giftItemId)?.name;
              return (
                <Card key={row.id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="font-medium">{row.name}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", skin.chip)}>
                        {skin.label} {benefitValue(row)}
                      </span>
                      {giftNameRow ? <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">{giftNameRow}</span> : null}
                      {row.giftParkingSessions > 0 ? <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">Giữ xe {row.giftParkingSessions}</span> : null}
                      {row.giftHoldSessions > 0 ? <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">Bảo lưu {row.giftHoldSessions}</span> : null}
                    </div>
                  </div>
                  <Badge tone={row.active ? "ok" : "neutral"}>{row.active ? "Đang chạy" : "Tắt"}</Badge>
                </Card>
              );
            })}
          </div>
        </>
      )}
      {guard.dialog}
    </div>
  );
}
