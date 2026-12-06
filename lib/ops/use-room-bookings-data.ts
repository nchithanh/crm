"use client";

import { useCallback, useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { isMaStudioMode } from "@/lib/access";
import { fetchMaRoomBookings, type MaRoomBooking } from "@/lib/api/crm-operations";
import { db } from "@/lib/db";

export type RoomBookingsData = {
  bookings: MaRoomBooking[];
  reload: () => void;
};

/** Lịch đặt phòng: demo (Dexie) hoặc MA (`/room-bookings`). */
export function useRoomBookingsData(): RoomBookingsData {
  const ma = isMaStudioMode();
  const dBookings = useLiveQuery(() => (ma ? [] : db.bookings.toArray()), [ma]) ?? [];
  const dRooms = useLiveQuery(() => (ma ? [] : db.rooms.toArray()), [ma]) ?? [];

  const [maBookings, setMaBookings] = useState<MaRoomBooking[]>([]);
  const [tick, setTick] = useState(0);
  const reload = useCallback(() => setTick((n) => n + 1), []);

  useEffect(() => {
    if (!ma) return;
    let alive = true;
    void fetchMaRoomBookings()
      .then((rows) => {
        if (alive) setMaBookings(rows);
      })
      .catch(() => {
        if (alive) setMaBookings([]);
      });
    return () => {
      alive = false;
    };
  }, [ma, tick]);

  if (ma) return { bookings: maBookings, reload };

  return {
    bookings: dBookings.map((b) => ({
      ...b,
      roomName: dRooms.find((r) => r.id === b.roomId)?.name ?? "",
      note: "",
    })),
    reload,
  };
}
