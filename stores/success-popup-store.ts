"use client";

import { create } from "zustand";
import type { SystemErrorPayload } from "@/stores/system-error-store";

export type ToastTone = "success" | "error";

type SuccessPopupState = {
  /** Tăng mỗi lần hiện, để toast mới luôn mount lại và tự đóng đúng thời gian. */
  id: number;
  tone: ToastTone | null;
  message: string | null;
  error: SystemErrorPayload | null;
  clear: () => void;
};

export const useSuccessPopupStore = create<SuccessPopupState>((set) => ({
  id: 0,
  tone: null,
  message: null,
  error: null,
  clear: () => set({ tone: null, message: null, error: null }),
}));

/** Thông báo thành công dạng toast góc phải trên. */
export function notifySuccess(message: string) {
  const text = message.trim();
  if (!text) return;
  useSuccessPopupStore.setState((s) => ({
    id: s.id + 1,
    tone: "success",
    message: text,
    error: null,
  }));
}

/** Thông báo thất bại không đi qua crmFetch (demo Dexie, confirm local…). */
export function notifyError(message: string) {
  const text = message.trim();
  if (!text) return;
  useSuccessPopupStore.setState((s) => ({
    id: s.id + 1,
    tone: "error",
    message: text,
    error: { kind: "client", status: 0, message: text },
  }));
}

/** API 4xx / 5xx / mạng — toast góc phải trên, không chặn màn hình. */
export function showApiErrorToast(payload: SystemErrorPayload) {
  useSuccessPopupStore.setState((s) => ({
    id: s.id + 1,
    tone: "error",
    message: payload.message || null,
    error: payload,
  }));
}
