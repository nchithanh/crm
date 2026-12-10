"use client";

import { useCallback, useEffect, useState } from "react";
import {
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
  type CrmNotification,
} from "@/lib/api/crm-notifications";

const POLL_MS = 60_000;

/**
 * Chuông thông báo MA: poll số chưa đọc mỗi 60s + khi quay lại tab.
 * Danh sách chỉ tải khi gọi `refreshList` (mở popover).
 */
export function useCrmNotifications(enabled: boolean) {
  const [items, setItems] = useState<CrmNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const refreshList = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const res = await fetchNotifications();
      setItems(res.data);
      setUnread(res.unread_count);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;
    let alive = true;
    // Chỉ set state sau await; lỗi im lặng để chuông không làm vỡ header.
    const tick = () => {
      fetchUnreadCount()
        .then((n) => {
          if (alive) setUnread(n);
        })
        .catch(() => {});
    };
    tick();
    const timer = window.setInterval(tick, POLL_MS);
    window.addEventListener("focus", tick);
    return () => {
      alive = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", tick);
    };
  }, [enabled]);

  const markRead = useCallback(async (id: number) => {
    const res = await markNotificationRead(id);
    setItems((prev) => prev.map((n) => (n.id === id ? res.data : n)));
    setUnread(res.unread_count);
  }, []);

  const markAllRead = useCallback(async () => {
    const res = await markAllNotificationsRead();
    const now = new Date().toISOString();
    setItems((prev) => prev.map((n) => (n.read ? n : { ...n, read: true, read_at: now })));
    setUnread(res.unread_count);
  }, []);

  return { items, unread, loading, error, refreshList, markRead, markAllRead };
}
