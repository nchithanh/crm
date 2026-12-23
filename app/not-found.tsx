"use client";

import { useEffect } from "react";

/** Pages `output: export`: slug CTA runtime không có HTML sẵn → chuyển `/r/?slug=`. */
export default function NotFound() {
  useEffect(() => {
    const path = window.location.pathname.replace(/\/+$/, "");
    const m = path.match(/^(.*)\/r\/([A-Za-z0-9]+)$/);
    if (m) {
      window.location.replace(`${m[1]}/r/?slug=${encodeURIComponent(m[2])}`);
    }
  }, []);

  return <p className="p-6 text-sm text-slate-500">Không tìm thấy trang.</p>;
}
