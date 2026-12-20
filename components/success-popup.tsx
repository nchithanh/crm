"use client";

import { useEffect } from "react";
import { AlertTriangle, CheckCircle2, Headset, WifiOff, X } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { ZALO_FOUNDER } from "@/lib/nav";
import { cn } from "@/lib/utils";
import { useSuccessPopupStore } from "@/stores/success-popup-store";
import type { SystemErrorPayload } from "@/stores/system-error-store";

const SUCCESS_MS = 3000;
const ERROR_MS = 5200;

/** Toast góc phải trên: thành công và lỗi API / thao tác. Bấm để đóng. */
export function SuccessPopup() {
  const id = useSuccessPopupStore((s) => s.id);
  const tone = useSuccessPopupStore((s) => s.tone);
  const message = useSuccessPopupStore((s) => s.message);
  const error = useSuccessPopupStore((s) => s.error);
  const clear = useSuccessPopupStore((s) => s.clear);
  if (!tone) return null;
  return <AppToastCard key={id} tone={tone} message={message} error={error} onDone={clear} />;
}

function errorBody(
  payload: SystemErrorPayload | null,
  message: string | null,
  copy: {
    bodyServer: string;
    bodyNetwork: string;
    fallback403: string;
    fallback404: string;
    fallback422: string;
    fallback4xx: string;
  },
) {
  if (!payload) return message || "";
  if (payload.kind === "server") return copy.bodyServer;
  if (payload.kind === "network") return payload.message || copy.bodyNetwork;
  if (payload.message) return payload.message;
  if (payload.status === 403) return copy.fallback403;
  if (payload.status === 404) return copy.fallback404;
  if (payload.status === 422) return copy.fallback422;
  if (payload.status > 0) return copy.fallback4xx.replace("{status}", String(payload.status));
  return message || copy.bodyNetwork;
}

function AppToastCard({
  tone,
  message,
  error,
  onDone,
}: {
  tone: "success" | "error";
  message: string | null;
  error: SystemErrorPayload | null;
  onDone: () => void;
}) {
  const { t } = useI18n();
  const success = tone === "success";
  const kind = error?.kind ?? "client";

  useEffect(() => {
    const timer = window.setTimeout(onDone, success ? SUCCESS_MS : ERROR_MS);
    return () => window.clearTimeout(timer);
  }, [onDone, success]);

  const title = success
    ? t.successPopup.title
    : kind === "server"
      ? t.systemError.titleServer
      : kind === "network"
        ? t.systemError.titleNetwork
        : t.systemError.titleClient;

  const body = success ? message || "" : errorBody(error, message, t.systemError);
  const Icon = success ? CheckCircle2 : kind === "network" ? WifiOff : kind === "server" ? Headset : AlertTriangle;

  return (
    <div
      className="pointer-events-none fixed top-[3.75rem] right-3 z-[90] w-[min(22rem,calc(100vw-1.5rem))] lg:top-[4.25rem] lg:right-4"
      role={success ? "status" : "alert"}
      aria-live={success ? "polite" : "assertive"}
    >
      <div
        className={cn(
          "crm-toast-panel pointer-events-auto flex items-start gap-3 rounded-2xl border bg-white px-3.5 py-3 shadow-[var(--shadow-card)]",
          success ? "border-emerald-200" : "border-rose-200",
        )}
      >
        <button type="button" className="flex min-w-0 flex-1 items-start gap-3 text-left" onClick={onDone}>
          <span
            className={cn(
              "mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl",
              success ? "bg-emerald-50 text-emerald-700" : kind === "network" ? "bg-amber-50 text-amber-700" : "bg-rose-50 text-rose-600",
            )}
          >
            <Icon size={18} aria-hidden />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-slate-900">{title}</span>
            <span className="mt-0.5 block text-sm leading-snug text-slate-600">{body}</span>
            {!success && error?.kind === "client" && error.status > 0 ? (
              <span className="mt-1 block text-xs font-medium text-slate-400">HTTP {error.status}</span>
            ) : null}
          </span>
        </button>
        <button
          type="button"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-50 hover:text-slate-700"
          aria-label={t.successPopup.close}
          onClick={onDone}
        >
          <X size={16} />
        </button>
      </div>
      {!success && kind === "server" ? (
        <a
          href={ZALO_FOUNDER}
          target="_blank"
          rel="noreferrer"
          className="pointer-events-auto mt-2 inline-flex h-10 items-center justify-center rounded-xl bg-[var(--brand-500)] px-3 text-sm font-semibold text-white hover:bg-[var(--brand-600)]"
        >
          {t.systemError.contactSupport}
        </a>
      ) : null}
    </div>
  );
}
