"use client";

import { useCallback, useState, type ReactNode } from "react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { CrmApiError } from "@/lib/api/crm-client";
import { notifyError } from "@/stores/success-popup-store";

export type ConfirmOptions = {
  title: string;
  /** Nêu rõ đối tượng + hệ quả (vd: "Duyệt bảo lưu 10/12 → 23/12 cho [HV]…"). */
  message?: ReactNode;
  confirmLabel: string;
  /** danger: xóa / hủy / thu hồi · primary: lưu / tạo / xác nhận thường */
  tone?: "danger" | "primary";
};

type Pending = ConfirmOptions & { run: () => unknown };

/**
 * Mọi CTA ghi dữ liệu đi qua `ask(opts, run)`: popup hiện trước, `run` chỉ chạy khi bấm xác nhận.
 * `run` throw → lỗi hiện trong popup + toast góc phải; popup giữ nguyên để user sửa / thử lại.
 * Dùng: `const confirm = useConfirmAction();` … `onClick={() => confirm.ask({...}, () => save())}` … `{confirm.dialog}`.
 */
export function useConfirmAction() {
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const ask = useCallback((opts: ConfirmOptions, run: () => unknown) => {
    setError("");
    setPending({ tone: "primary", ...opts, run });
  }, []);

  const close = useCallback(() => {
    setPending(null);
    setError("");
  }, []);

  const confirm = useCallback(async () => {
    if (!pending) return;
    setBusy(true);
    setError("");
    try {
      await pending.run();
      setPending(null);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Không thực hiện được. Thử lại sau.";
      setError(msg);
      // crmFetch/crmUpload đã toast lỗi API; demo / lỗi local thì toast thêm.
      if (!(e instanceof CrmApiError)) notifyError(msg);
    } finally {
      setBusy(false);
    }
  }, [pending]);

  const dialog = pending ? (
    <ConfirmDialog
      title={pending.title}
      message={pending.message}
      confirmLabel={pending.confirmLabel}
      tone={pending.tone}
      busy={busy}
      error={error}
      onConfirm={() => void confirm()}
      onCancel={close}
    />
  ) : null;

  return { ask, dialog, busy };
}
