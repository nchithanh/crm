"use client";

import { showApiErrorToast } from "@/stores/success-popup-store";

export type SystemErrorKind = "client" | "server" | "network";

export type SystemErrorPayload = {
  kind: SystemErrorKind;
  status: number;
  /** Message hiển thị (đã resolve fallback nếu cần). */
  message: string;
};

/** Báo lỗi API toàn app (crmFetch / crmUpload). 401 không gọi. */
export function reportSystemApiError(status: number, rawMessage: string) {
  if (status === 401) return;

  const trimmed = rawMessage.trim();
  const empty = !trimmed || trimmed === "fail" || trimmed === "unauthorized";

  if (status === 0 || rawMessage === "network") {
    showApiErrorToast({
      kind: "network",
      status: 0,
      message: trimmed && trimmed !== "network" && trimmed !== "fail" ? trimmed : "",
    });
    return;
  }

  if (status >= 500) {
    showApiErrorToast({
      kind: "server",
      status,
      message: empty ? "" : trimmed,
    });
    return;
  }

  showApiErrorToast({
    kind: "client",
    status,
    message: empty ? "" : trimmed,
  });
}
