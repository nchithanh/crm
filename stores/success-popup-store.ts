"use client";

import { create } from "zustand";

type SuccessPopupState = {
  /** Tăng mỗi lần hiện, để popup mới luôn mount lại và tự đóng đúng thời gian. */
  id: number;
  message: string | null;
  clear: () => void;
};

export const useSuccessPopupStore = create<SuccessPopupState>((set) => ({
  id: 0,
  message: null,
  clear: () => set({ message: null }),
}));

/** Thông báo thành công dạng popup (thay dòng chữ inline). Lỗi vẫn dùng inline / system-error. */
export function notifySuccess(message: string) {
  const text = message.trim();
  if (!text) return;
  useSuccessPopupStore.setState((s) => ({ id: s.id + 1, message: text }));
}
