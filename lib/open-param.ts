/** Đồng bộ `?open=<id>` lên URL (không điều hướng) để mở đúng drawer khi tải lại / chia sẻ link. */
export function setOpenParam(value: string | null) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (value) url.searchParams.set("open", value);
  else url.searchParams.delete("open");
  window.history.replaceState(null, "", `${url.pathname}${url.search}`);
}
