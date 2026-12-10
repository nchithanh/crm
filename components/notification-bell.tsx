"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell } from "lucide-react";
import { fill } from "@/lib/copy";
import type { CrmNotification } from "@/lib/api/crm-notifications";
import { useCrmNotifications } from "@/lib/hooks/use-crm-notifications";
import { useI18n } from "@/lib/i18n";
import { useConfirmAction } from "@/components/confirm-action";
import { cn } from "@/lib/utils";

/** Chỉ cho phép đường dẫn nội bộ (tránh `//evil.com`). */
function internalPath(link: string | null): string | null {
  if (!link || !link.startsWith("/") || link.startsWith("//")) return null;
  return link;
}

function formatTime(iso: string, lang: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(lang === "en" ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Chuông header MA: số chưa đọc + popover danh sách thông báo. */
export function NotificationBell() {
  const { lang, t } = useI18n();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const { items, unread, loading, error, refreshList, markRead, markAllRead } = useCrmNotifications(true);
  const guard = useConfirmAction();

  useEffect(() => {
    if (!open) return;
    void refreshList();
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, refreshList]);

  const badge = unread > 99 ? "99+" : String(unread);
  const countLabel = fill(t.shell.notifUnread, { count: unread });

  async function onItemClick(n: CrmNotification) {
    if (!n.read) {
      try {
        await markRead(n.id);
      } catch {
        /* giữ trạng thái cũ, vẫn cho điều hướng */
      }
    }
    const path = internalPath(n.link);
    setOpen(false);
    if (path) router.push(path);
  }

  return (
    <>
    <div ref={wrapRef} className="relative hidden sm:block">
      <button
        type="button"
        className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-[var(--brand-50)]"
        aria-label={unread > 0 ? `${t.shell.notifications} · ${countLabel}` : t.shell.notifications}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Bell size={18} />
        {unread > 0 ? (
          <span className="absolute -right-0.5 -top-0.5 flex min-h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white">
            {badge}
          </span>
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label={t.shell.notifications}
          className="absolute right-0 top-full z-50 mt-2 flex max-h-[min(480px,70vh)] w-[360px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-white shadow-lg"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">{t.shell.notifications}</p>
            {unread > 0 ? (
              <button
                type="button"
                className="text-xs font-semibold text-[var(--brand-600)] hover:underline"
                onClick={() =>
                  guard.ask(
                    { title: "Đánh dấu đã đọc tất cả thông báo?", message: countLabel, confirmLabel: t.shell.notifMarkAll },
                    () => markAllRead(),
                  )
                }
              >
                {t.shell.notifMarkAll}
              </button>
            ) : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {loading && items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-500">{t.shell.notifLoading}</p>
            ) : error && items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-rose-600">{t.shell.notifError}</p>
            ) : items.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-slate-500">{t.shell.notifEmpty}</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((n) => (
                  <li key={n.id}>
                    <button
                      type="button"
                      onClick={() => void onItemClick(n)}
                      className={cn(
                        "flex w-full items-start gap-3 px-4 py-3 text-left hover:bg-[var(--brand-50)]",
                        !n.read && "bg-[var(--brand-50)]/60",
                      )}
                    >
                      <span
                        aria-hidden
                        className={cn(
                          "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                          n.read ? "bg-transparent" : "bg-[var(--brand-500)]",
                        )}
                      />
                      <span className="min-w-0 flex-1">
                        <span className={cn("block text-sm text-slate-900", !n.read && "font-semibold")}>
                          {n.title}
                        </span>
                        {n.body ? <span className="mt-0.5 block text-xs text-slate-600">{n.body}</span> : null}
                        <time dateTime={n.created_at} className="mt-1 block text-[11px] text-slate-400">
                          {formatTime(n.created_at, lang)}
                        </time>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
    {guard.dialog}
    </>
  );
}