"use client";

import { Skeleton } from "@/components/ui";
import { useI18n } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type SkProps = { className?: string; rows?: number };

/** Header trang: title + subtitle + CTA giả. */
export function PageHeaderSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-3", className)}>
      <div className="min-w-0 flex-1 space-y-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72 max-w-full" />
      </div>
      <Skeleton className="h-10 w-28" />
    </div>
  );
}

/** Lưới thẻ KPI / card. */
export function CardGridSkeleton({ className, rows = 6 }: SkProps) {
  const { t } = useI18n();
  return (
    <div className={cn("grid gap-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6", className)} aria-busy aria-label={t.common.loading}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="crm-card-elev space-y-2 p-4">
          <Skeleton className="h-3 w-1/2" />
          <Skeleton className="h-7 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      ))}
    </div>
  );
}

/** Danh sách hàng (students / courses / holds). */
export function PageListSkeleton({ className, rows = 8 }: SkProps) {
  const { t } = useI18n();
  return (
    <div className={cn("space-y-4", className)} aria-busy aria-label={t.common.loading}>
      <PageHeaderSkeleton />
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-11 w-full max-w-xs" />
        <Skeleton className="h-11 w-28" />
        <Skeleton className="h-11 w-28" />
      </div>
      <div className="crm-card-elev divide-y divide-[var(--border)] overflow-hidden">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3 px-4 py-3">
            <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-4 w-[55%]" />
              <Skeleton className="h-3 w-[35%]" />
            </div>
            <Skeleton className="hidden h-6 w-16 rounded-full sm:block" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Bảng filter + hàng. */
export function TableSkeleton({ className, rows = 8 }: SkProps) {
  const { t } = useI18n();
  return (
    <div className={cn("space-y-4", className)} aria-busy aria-label={t.common.loading}>
      <PageHeaderSkeleton />
      <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-6">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-11 w-full" />
        ))}
      </div>
      <div className="crm-card-elev overflow-hidden">
        <div className="border-b border-[var(--border)] bg-slate-50/80 px-4 py-2">
          <Skeleton className="h-4 w-full max-w-md" />
        </div>
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3 last:border-0">
            <Skeleton className="h-4 w-8" />
            <Skeleton className="h-4 flex-1" />
            <Skeleton className="hidden h-4 w-24 sm:block" />
            <Skeleton className="hidden h-4 w-20 md:block" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Lịch tuần (schedule). */
export function CalendarSkeleton({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("space-y-4", className)} aria-busy aria-label={t.common.loading}>
      <PageHeaderSkeleton />
      <div className="flex flex-wrap gap-2">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)]">
        <div className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[var(--border)]">
          <div className="p-2" />
          {Array.from({ length: 7 }, (_, i) => (
            <div key={i} className="border-l border-[var(--border)] p-2">
              <Skeleton className="mx-auto h-3 w-8" />
              <Skeleton className="mx-auto mt-1 h-4 w-10" />
            </div>
          ))}
        </div>
        {Array.from({ length: 6 }, (_, r) => (
          <div key={r} className="grid grid-cols-[56px_repeat(7,minmax(0,1fr))] border-b border-[var(--border)] last:border-0">
            <div className="p-2">
              <Skeleton className="h-3 w-8" />
            </div>
            {Array.from({ length: 7 }, (_, c) => (
              <div key={c} className="min-h-12 border-l border-[var(--border)] p-1">
                {(r + c) % 3 === 0 ? <Skeleton className="h-10 w-full" /> : null}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Dashboard overview. */
export function OverviewSkeleton({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("space-y-4", className)} aria-busy aria-label={t.common.loading}>
      <div className="space-y-2">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-4 w-40" />
      </div>
      <CardGridSkeleton rows={6} />
      <div className="grid gap-4 lg:grid-cols-5">
        <div className="crm-card-elev space-y-3 p-4 lg:col-span-3">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-48 w-full" />
        </div>
        <div className="crm-card-elev space-y-3 p-4 lg:col-span-2">
          <Skeleton className="h-5 w-28" />
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-2">
              <Skeleton className="h-8 w-8 rounded-full" />
              <Skeleton className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Drawer panel đang tải. */
export function DrawerSkeleton({ className }: { className?: string }) {
  const { t } = useI18n();
  return (
    <div className={cn("space-y-4 p-6", className)} aria-busy aria-label={t.common.loading}>
      <div className="flex items-center gap-3">
        <Skeleton className="h-12 w-12 rounded-full" />
        <div className="min-w-0 flex-1 space-y-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-3 w-1/3" />
        </div>
      </div>
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-10 w-full" />
      <Skeleton className="h-24 w-full" />
      <div className="flex gap-2">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
      </div>
    </div>
  );
}
