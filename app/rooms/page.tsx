"use client";

import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { RoomCalendar } from "@/components/room-calendar";
import { CalendarSkeleton } from "@/components/skeletons";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { canManageCatalog, canSeeTab, isMaStudioMode } from "@/lib/access";
import { createRoom, updateRoom } from "@/lib/actions";
import { apiCreateRoom, apiUpdateRoom } from "@/lib/api/crm-rooms";
import { fill } from "@/lib/copy";
import { db } from "@/lib/db";
import { useMaCatalogData } from "@/lib/hooks/use-ma-catalog-data";
import { useI18n } from "@/lib/i18n";
import { tabKeyFor } from "@/lib/tabs";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth-store";
import { useStudioBranch } from "@/stores/branch-store";
import { useConfirmAction } from "@/components/confirm-action";
import type { Room } from "@/types";

type Tab = "list" | "calendar";

export default function RoomsPage() {
  const { t } = useI18n();
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const maMode = isMaStudioMode();
  const canEdit = canManageCatalog(role);
  const { branchId } = useStudioBranch();
  const maData = useMaCatalogData();
  const demoRooms = useLiveQuery(() => (maMode ? [] : db.rooms.toArray()), [maMode]) ?? [];
  const demoClasses = useLiveQuery(() => (maMode ? [] : db.classes.toArray()), [maMode]) ?? [];
  const demoBookings = useLiveQuery(() => (maMode ? [] : db.bookings.toArray()), [maMode]) ?? [];
  const demoBranches = useLiveQuery(() => (maMode ? [] : db.branches.toArray()), [maMode]) ?? [];

  const rooms = maMode ? maData.rooms : demoRooms;
  const classes = maMode ? maData.classes : demoClasses;
  const bookings = maMode ? [] : demoBookings;
  const branches = maMode ? maData.branches : demoBranches;

  const [tab, setTab] = useState<Tab>("calendar");
  const [creating, setCreating] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [focusRoomId, setFocusRoomId] = useState<string | undefined>();

  const roomTabs = (["calendar", "list"] as const).filter((id) => {
    const key = tabKeyFor("room", id);
    return key ? canSeeTab(role, key) : true;
  });
  const activeTab = roomTabs.includes(tab) ? tab : roomTabs[0] ?? "calendar";

  const scoped = rooms.filter((r) => branchId === "all" || r.branchId === branchId);

  if (maMode && maData.loading && rooms.length === 0) {
    return <CalendarSkeleton />;
  }

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="crm-page-title">{t.pages.rooms}</h1>
          <p className="mt-1 text-sm text-slate-500">{t.roomsCal.lead}</p>
        </div>
        {activeTab === "list" && canEdit ? (
          <Button type="button" onClick={() => setCreating((v) => !v)}>{t.catalog.addRoom}</Button>
        ) : null}
        {activeTab === "list" && !canEdit ? (
          <p className="text-sm text-slate-500">{t.catalog.viewOnly}</p>
        ) : null}
      </div>

      <div className="mt-4 flex gap-2" role="tablist" aria-label={t.pages.rooms}>
        {roomTabs.map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={activeTab === id}
            className={cn(
              "inline-flex h-10 items-center rounded-xl px-4 text-sm font-semibold",
              activeTab === id ? "bg-[var(--brand-500)] text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200",
            )}
            onClick={() => setTab(id)}
          >
            {id === "calendar" ? t.roomsCal.calendar : t.roomsCal.list}
          </button>
        ))}
      </div>

      <div key={activeTab} className="crm-tab-panel">
      {activeTab === "calendar" ? (
        <RoomCalendar
          rooms={rooms}
          classes={classes}
          bookings={bookings}
          branches={branches}
          branchId={branchId}
          initialRoomId={focusRoomId}
        />
      ) : null}

      {activeTab === "list" ? (
        <>
          {creating && canEdit ? (
            <RoomForm
              maMode={maMode}
              branches={branches}
              onDone={() => {
                setCreating(false);
                if (maMode) void maData.reload();
              }}
            />
          ) : null}
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {scoped.map((r) => {
              const used = classes.filter((c) => c.roomId === r.id && c.status !== "cancelled").length;
              return (
                <Card key={r.id} className="p-4">
                  <h2 className="text-lg font-bold">{r.name}</h2>
                  <p className="text-sm text-slate-500">{branches.find((b) => b.id === r.branchId)?.name}</p>
                  <p className="mt-1 text-sm text-slate-500">{r.floor} · {fill(t.pages.people, { n: r.capacity })}</p>
                  <p className="mt-2 text-sm text-slate-600">{r.note}</p>
                  <p className="mt-3 text-xs text-slate-400">{fill(t.pages.roomUse, { n: used })}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setFocusRoomId(r.id);
                        setTab("calendar");
                      }}
                    >
                      {t.roomsCal.calendar}
                    </Button>
                    {canEdit ? (
                      <Button type="button" variant="ghost" onClick={() => setEditId(editId === r.id ? null : r.id)}>
                        {t.catalog.edit}
                      </Button>
                    ) : null}
                  </div>
                  {canEdit && editId === r.id ? (
                    <RoomForm
                      maMode={maMode}
                      room={r}
                      branches={branches}
                      onDone={() => {
                        setEditId(null);
                        if (maMode) void maData.reload();
                      }}
                    />
                  ) : null}
                </Card>
              );
            })}
          </div>
        </>
      ) : null}
      </div>
    </div>
  );
}

function RoomForm({
  maMode,
  room,
  branches,
  onDone,
}: {
  maMode: boolean;
  room?: Room;
  branches: { id: string; name: string }[];
  onDone: () => void;
}) {
  const { t } = useI18n();
  const [name, setName] = useState(room?.name ?? "");
  const [branchId, setBranchId] = useState(room?.branchId ?? branches[0]?.id ?? "");
  const [floor, setFloor] = useState(room?.floor ?? "");
  const [capacity, setCapacity] = useState(String(room?.capacity ?? 12));
  const [note, setNote] = useState(room?.note ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const guard = useConfirmAction();

  /** Validate trước; popup xác nhận; lỗi lưu throw về popup. */
  function askSave() {
    if (busy) return;
    if (!name.trim()) {
      setError(t.catalog.needFields);
      return;
    }
    setError("");
    const branchName = branches.find((b) => b.id === branchId)?.name;
    guard.ask(
      {
        title: room ? "Lưu thay đổi phòng?" : "Thêm phòng mới?",
        message: `${name.trim()}${branchName ? ` · ${branchName}` : ""} · sức chứa ${Number(capacity) || 0}. ${room ? "Thông tin phòng sẽ được cập nhật." : "Phòng sẽ được thêm vào danh sách."}`,
        confirmLabel: t.common.save,
      },
      doSave,
    );
  }

  async function doSave() {
    if (maMode) {
      setBusy(true);
      try {
        if (room) {
          await apiUpdateRoom({ id: room.id, name, floor, capacity: Number(capacity) || 0, note });
        } else {
          await apiCreateRoom({ name, branchId, floor, capacity: Number(capacity) || 0, note });
        }
        onDone();
      } finally {
        setBusy(false);
      }
      return;
    }

    const code = room
      ? await updateRoom({ id: room.id, name, floor, capacity: Number(capacity) || 0, note })
      : await createRoom({ name, branchId, floor, capacity: Number(capacity) || 0, note });
    if (code) throw new Error(t.catalog.needFields);
    onDone();
  }

  return (
    <>
    <div className="mt-4 grid gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <Field label={t.common.room}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
      {room ? null : (
        <Field label={t.common.branch}>
          <select className={inputClass} value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </Field>
      )}
      <Field label={t.catalog.floor}><input className={inputClass} value={floor} onChange={(e) => setFloor(e.target.value)} /></Field>
      <Field label={t.catalog.capacity}><input className={inputClass} type="number" min={1} value={capacity} onChange={(e) => setCapacity(e.target.value)} /></Field>
      <Field label={t.money.note}><input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      {error ? <p className="text-sm text-rose-700">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onDone}>{t.common.cancel}</Button>
        <Button type="button" disabled={busy} onClick={askSave}>{t.common.save}</Button>
      </div>
    </div>
    {guard.dialog}
    </>
  );
}
