"use client";

import { useState } from "react";
import { Badge, Card } from "@/components/ui";
import { MaRoomBookingCreate, MaRoomBookingStatusActions } from "@/components/ma-operations-actions";
import { canBookRoom, isMaStudioMode } from "@/lib/access";
import { useI18n } from "@/lib/i18n";
import { useRoomBookingsData } from "@/lib/ops/use-room-bookings-data";
import { formatVnd } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";

export default function RoomBookingsPage() {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const ma = isMaStudioMode();
  const { bookings, reload } = useRoomBookingsData();
  const [openId, setOpenId] = useState<string | null>(null);
  const label = { booked: t.pages.booked, done: t.pages.bookingDone, cancelled: t.status.cancelled } as const;
  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="crm-page-title">{t.pages.booking}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.pages.bookingLead}</p>
        </div>
        {ma && canBookRoom(user?.roles?.length ? user.roles : user?.role) ? <MaRoomBookingCreate onCreated={reload} /> : null}
      </div>
      <div className="mt-4 space-y-3">
        {[...bookings].sort((a, b) => (a.day < b.day ? 1 : -1)).map((b) => (
          <Card key={b.id} className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-semibold">{b.renter}</p>
                <p className="text-sm text-slate-500">{b.roomName} · {b.day} · {b.start}–{b.end}</p>
                <p className="text-sm text-slate-600">{b.phone} · {formatVnd(b.fee)}</p>
                {b.note ? <p className="text-sm text-slate-500">{b.note}</p> : null}
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={b.status === "booked" ? "info" : "ok"}>{label[b.status]}</Badge>
                {ma && b.status === "booked" && canBookRoom(user?.roles?.length ? user.roles : user?.role) ? (
                  <button
                    type="button"
                    className="text-sm font-semibold text-[var(--brand-600)]"
                    onClick={() => setOpenId(openId === b.id ? null : b.id)}
                  >
                    Cập nhật
                  </button>
                ) : null}
              </div>
            </div>
            {ma && openId === b.id ? (
              <div className="mt-3">
                <MaRoomBookingStatusActions id={b.id} onChanged={() => { setOpenId(null); reload(); }} />
              </div>
            ) : null}
          </Card>
        ))}
      </div>
    </div>
  );
}
