"use client";

import { useEffect, useState } from "react";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { useConfirmAction } from "@/components/confirm-action";
import { canEditReceivedGift, isMaStudioMode } from "@/lib/access";
import { fetchMaStudents, type MaStudent } from "@/lib/api/crm-students";
import {
  apiDeductParking,
  apiUpdateSubGift,
  fetchMaParkingLogs,
  fetchMaParkingWallet,
  fetchMaSubGift,
} from "@/lib/api/crm-growth";
import { fetchMaSubscriptions } from "@/lib/api/crm-subscriptions";
import { cn } from "@/lib/utils";
import { notifySuccess } from "@/stores/success-popup-store";
import { useAuthStore } from "@/stores/auth-store";

function remainSkin(n: number) {
  if (n <= 0) return { box: "bg-rose-50", value: "text-rose-700", label: "text-rose-800" };
  if (n <= 1) return { box: "bg-amber-50", value: "text-amber-700", label: "text-amber-800" };
  return { box: "bg-green-50", value: "text-green-700", label: "text-green-800" };
}

export default function ParkingPage() {
  const ma = isMaStudioMode();
  const user = useAuthStore((s) => s.user);
  const [students, setStudents] = useState<MaStudent[]>([]);
  const [studentId, setStudentId] = useState("");
  const [wallet, setWallet] = useState({ parking_remaining: 0, hold_remaining: 0 });
  const [logs, setLogs] = useState<Array<{ id: string; studentId: string; day: string; sessions: number }>>([]);
  const [subId, setSubId] = useState("");
  const [parkLeft, setParkLeft] = useState("0");
  const [holdLeft, setHoldLeft] = useState("0");
  const guard = useConfirmAction();
  const canEditGift = canEditReceivedGift(user?.roles?.length ? user.roles : user?.role);

  async function reload() {
    if (!ma) return;
    setStudents(await fetchMaStudents());
    setLogs(await fetchMaParkingLogs());
  }
  useEffect(() => {
    void reload();
  }, [ma]);

  useEffect(() => {
    if (!studentId) return;
    void fetchMaParkingWallet(studentId).then(setWallet);
    void fetchMaSubscriptions().then(async (rows) => {
      const mine = rows.filter((r) => r.studentId === studentId);
      let found = "";
      for (const row of mine) {
        const gift = await fetchMaSubGift(row.id);
        if (gift) {
          found = row.id;
          setParkLeft(String(gift.parkingRemaining));
          setHoldLeft(String(gift.holdRemaining));
          break;
        }
      }
      setSubId(found);
      if (!found) {
        setParkLeft("0");
        setHoldLeft("0");
      }
    });
  }, [studentId]);

  if (!ma) {
    return <p className="text-sm text-slate-500">Giữ xe vận hành trên MA. Demo chưa mở màn này.</p>;
  }

  const parkSkin = remainSkin(studentId ? wallet.parking_remaining : 0);
  const holdSkin = remainSkin(studentId ? wallet.hold_remaining : 0);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="crm-page-title">Giữ xe</h1>
        <p className="mt-1 text-sm text-slate-500">Trừ buổi giữ xe không chặn điểm danh và không đổi trạng thái học viên.</p>
      </div>
      <Card className="grid gap-3 p-4 md:grid-cols-4">
        <Field label="Học viên">
          <select className={inputClass} value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Chọn</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </Field>
        <div className={cn("rounded-2xl p-3", studentId ? parkSkin.box : "bg-slate-50")}>
          <p className={cn("text-xs font-semibold", studentId ? parkSkin.label : "text-slate-500")}>Còn buổi giữ xe</p>
          <p className={cn("mt-1 text-2xl font-bold tabular-nums", studentId ? parkSkin.value : "text-slate-400")}>
            {studentId ? wallet.parking_remaining : "—"}
          </p>
        </div>
        <div className={cn("rounded-2xl p-3", studentId ? holdSkin.box : "bg-slate-50")}>
          <p className={cn("text-xs font-semibold", studentId ? holdSkin.label : "text-slate-500")}>Còn buổi bảo lưu quà</p>
          <p className={cn("mt-1 text-2xl font-bold tabular-nums", studentId ? holdSkin.value : "text-slate-400")}>
            {studentId ? wallet.hold_remaining : "—"}
          </p>
        </div>
        <Button
          className="self-end"
          disabled={!studentId}
          onClick={() => guard.ask({ title: "Trừ 1 buổi giữ xe?", message: "Không chặn điểm danh.", confirmLabel: "Trừ" }, async () => {
            await apiDeductParking(studentId, 1);
            setWallet(await fetchMaParkingWallet(studentId));
            setLogs(await fetchMaParkingLogs());
            notifySuccess("Đã trừ buổi giữ xe");
          })}
        >
          Trừ 1 buổi
        </Button>
      </Card>
      {canEditGift && subId ? (
        <Card className="grid gap-3 p-4 md:grid-cols-3">
          <Field label="Sửa buổi giữ xe còn lại">
            <input className={inputClass} value={parkLeft} onChange={(e) => setParkLeft(e.target.value)} />
          </Field>
          <Field label="Sửa buổi bảo lưu quà còn lại">
            <input className={inputClass} value={holdLeft} onChange={(e) => setHoldLeft(e.target.value)} />
          </Field>
          <Button
            className="self-end"
            variant="outline"
            onClick={() => guard.ask({ title: "Sửa quà sau khi nhận?", message: `Giữ xe ${parkLeft} · bảo lưu ${holdLeft}`, confirmLabel: "Lưu" }, async () => {
              await apiUpdateSubGift(subId, {
                parking_remaining: Number(parkLeft) || 0,
                hold_remaining: Number(holdLeft) || 0,
              });
              if (studentId) setWallet(await fetchMaParkingWallet(studentId));
              notifySuccess("Đã sửa quà");
            })}
          >
            Lưu quà
          </Button>
        </Card>
      ) : null}
      <Card className="p-4">
        <p className="mb-2 text-sm font-medium">Lịch sử trừ</p>
        <ul className="text-sm">
          {logs.map((l) => <li key={l.id}>{l.day} · HV #{l.studentId} · {l.sessions} buổi</li>)}
        </ul>
      </Card>
      {guard.dialog}
    </div>
  );
}
