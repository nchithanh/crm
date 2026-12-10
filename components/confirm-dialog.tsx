"use client";

import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { CrmModalShell, useOverlayClose } from "@/components/crm-overlay";
import { Button } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type ConfirmDialogProps = {
  title: string;
  message?: ReactNode;
  confirmLabel: string;
  /** danger: hủy / khóa / xóa · primary: xác nhận thường */
  tone?: "danger" | "primary";
  busy?: boolean;
  error?: string;
  onConfirm: () => void;
  /** Gọi khi bấm Quay lại, bấm nền, hoặc Esc. Cha phải unmount dialog trong callback này. */
  onCancel: () => void;
};

/** Popup xác nhận thao tác quan trọng: nêu rõ hệ quả, nút xác nhận đổi màu theo mức độ. */
export function ConfirmDialog({ title, message, confirmLabel, tone = "danger", busy = false, error, onConfirm, onCancel }: ConfirmDialogProps) {
  const { t } = useI18n();
  const { leaving, requestClose } = useOverlayClose(onCancel);
  const danger = tone === "danger";

  return (
    <CrmModalShell leaving={leaving} onClose={requestClose} closeLabel={t.confirmDialog.back} panelClassName="max-w-md">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span
            className={cn(
              "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              danger ? "bg-rose-50 text-rose-600" : "bg-[var(--brand-50)] text-[var(--brand-600)]",
            )}
          >
            <AlertTriangle size={20} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">{title}</h2>
            {message ? <div className="mt-1 text-sm text-slate-600">{message}</div> : null}
          </div>
        </div>
        {error ? <p className="text-sm text-rose-700">{error}</p> : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="outline" disabled={busy} onClick={requestClose}>
            {t.confirmDialog.back}
          </Button>
          <Button
            type="button"
            busy={busy}
            onClick={onConfirm}
            className={danger ? "bg-rose-600 hover:bg-rose-700" : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </CrmModalShell>
  );
}
