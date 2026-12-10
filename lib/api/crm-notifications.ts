import { crmFetch } from "@/lib/api/crm-client";

/** Thông báo in-app (MA API). Backend: `/crm/{org}/notifications`. */
export type CrmNotification = {
  id: number;
  user_id: number;
  kind: string;
  title: string;
  body: string | null;
  link: string | null;
  read: boolean;
  read_at: string | null;
  created_by: number;
  created_at: string;
};

type ListResponse = { data: CrmNotification[]; unread_count: number };
type UnreadResponse = { data: { unread_count: number } };
type ReadResponse = { data: CrmNotification; unread_count: number };
type ReadAllResponse = { data: { updated: number }; unread_count: number };

export function fetchNotifications(limit = 30) {
  return crmFetch<ListResponse>(`/notifications?limit=${limit}`, { silentError: true });
}

export async function fetchUnreadCount() {
  const res = await crmFetch<UnreadResponse>("/notifications/unread-count", { silentError: true });
  return res.data.unread_count;
}

export function markNotificationRead(id: number) {
  return crmFetch<ReadResponse>(`/notifications/${id}/read`, { method: "PATCH", silentError: true });
}

export function markAllNotificationsRead() {
  return crmFetch<ReadAllResponse>("/notifications/read-all", { method: "POST", silentError: true });
}
