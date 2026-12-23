"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { PublicJoinScreen } from "@/components/public-join-screen";

function Inner() {
  const slug = (useSearchParams().get("slug") ?? "").trim();
  return <PublicJoinScreen slug={slug} />;
}

/** Static export: `/r/?slug=` cho slug MA tạo runtime. */
export default function PublicJoinQueryPage() {
  return (
    <Suspense fallback={<p className="p-6 text-sm">Đang tải…</p>}>
      <Inner />
    </Suspense>
  );
}
