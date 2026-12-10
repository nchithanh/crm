"use client";

import { useEffect } from "react";
import { CheckCircle2 } from "lucide-react";
import { CrmModalShell, useOverlayClose } from "@/components/crm-overlay";
import { Button } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { useSuccessPopupStore } from "@/stores/success-popup-store";

const AUTO_CLOSE_MS = 2600;

/** Popup thành công: tự đóng sau vài giây, bấm nền / Esc / Đóng đều được. */
export function SuccessPopup() {
  const id = useSuccessPopupStore((s) => s.id);
  const message = useSuccessPopupStore((s) => s.message);
  const clear = useSuccessPopupStore((s) => s.clear);
  if (!message) return null;
  return <SuccessPopupCard key={id} message={message} onDone={clear} />;
}

function SuccessPopupCard({ message, onDone }: { message: string; onDone: () => void }) {
  const { t } = useI18n();
  const { leaving, requestClose } = useOverlayClose(onDone);

  useEffect(() => {
    const timer = window.setTimeout(() => requestClose(), AUTO_CLOSE_MS);
    return () => window.clearTimeout(timer);
  }, [requestClose]);

  return (
    <CrmModalShell leaving={leaving} onClose={requestClose} closeLabel={t.successPopup.close} panelClassName="max-w-sm text-center">
      <div className="flex flex-col items-center gap-3 py-2">
        <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-green-50 text-green-700">
          <CheckCircle2 size={26} />
        </span>
        <p className="text-base font-semibold text-slate-900">{t.successPopup.title}</p>
        <p className="text-sm text-slate-600">{message}</p>
        <Button type="button" onClick={requestClose} className="mt-1">
          {t.successPopup.close}
        </Button>
      </div>
    </CrmModalShell>
  );
}
