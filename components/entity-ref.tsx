import Link from "next/link";
import { cn } from "@/lib/utils";

const CHIP = "inline-flex items-center rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-medium text-slate-600";

/**
 * Tham chiếu tới thực thể khác trong detail: tên (nếu có) + `#id`.
 * Có `href` → cả cụm là link sang detail; không có → chỉ hiển thị.
 */
export function EntityRef({ id, name, href }: { id: string | number | null | undefined; name?: string | null; href?: string | null }) {
  if (id === null || id === undefined || id === "") return <span className="text-slate-400">—</span>;
  const body = (
    <>
      {name ? <span className="font-semibold">{name}</span> : null}
      <span className={CHIP}>#{id}</span>
    </>
  );
  if (!href) return <span className="inline-flex items-center gap-1.5">{body}</span>;
  return (
    <Link href={href} className={cn("inline-flex items-center gap-1.5 text-[var(--brand-600)] hover:underline")}>
      {body}
    </Link>
  );
}
