"use client";

import { useMemo, useState } from "react";
import { Button, inputClass } from "@/components/ui";
import type { MaStudent } from "@/lib/api/crm-students";

const MAX_RESULTS = 8;

function normalizeText(v: string) {
  return v.toLowerCase().normalize("NFC").trim();
}

function digitsOnly(v: string) {
  return v.replace(/\D/g, "");
}

/** Khớp tên, mã HV, SĐT (không dấu cách/gạch), email. Không phân biệt hoa thường. */
export function matchStudent(st: MaStudent, query: string): boolean {
  const q = normalizeText(query);
  if (!q) return true;
  if (
    normalizeText(st.name).includes(q) ||
    normalizeText(st.code).includes(q) ||
    normalizeText(st.email).includes(q)
  ) {
    return true;
  }
  const qd = digitsOnly(query);
  return qd.length > 0 && digitsOnly(st.phone).includes(qd);
}

/**
 * Chọn học viên bằng ô tìm nhanh (tên · SĐT · email · mã HV) thay cho dropdown dài.
 * Khi đã chọn: hiện thẻ học viên + Đổi / Bỏ chọn.
 */
export function StudentQuickPicker({
  students,
  value,
  onChange,
}: {
  students: MaStudent[];
  value: string;
  onChange: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);

  const selected = useMemo(() => students.find((s) => s.id === value) ?? null, [students, value]);

  const results = useMemo(() => {
    const list = query.trim() ? students.filter((s) => matchStudent(s, query)) : students;
    return list.slice(0, MAX_RESULTS);
  }, [students, query]);

  if (selected && !editing) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-white p-3">
        <div className="min-w-0 text-sm">
          <p className="font-semibold text-slate-900">
            {selected.name} <span className="font-mono text-xs text-slate-500">({selected.code})</span>
          </p>
          <p className="text-xs text-slate-500">
            {[selected.phone, selected.email].filter(Boolean).join(" · ") || "Chưa có SĐT / email"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" type="button" onClick={() => { setQuery(""); setEditing(true); }}>
            Đổi
          </Button>
          <Button variant="outline" type="button" onClick={() => onChange("")}>
            Bỏ chọn
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <input
        className={inputClass}
        placeholder="Gõ tên, SĐT, email hoặc mã HV…"
        value={query}
        autoFocus={editing}
        onChange={(e) => setQuery(e.target.value)}
        aria-label="Tìm học viên"
      />
      <div className="mt-2 max-h-72 overflow-y-auto rounded-xl border border-[var(--border)] bg-white">
        {results.length === 0 ? (
          <p className="px-3 py-4 text-center text-sm text-slate-500">Không tìm thấy học viên.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {results.map((st) => (
              <li key={st.id}>
                <button
                  type="button"
                  onClick={() => {
                    onChange(st.id);
                    setQuery("");
                    setEditing(false);
                  }}
                  className="flex w-full items-start justify-between gap-3 px-3 py-2.5 text-left hover:bg-[var(--brand-50)]"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-slate-900">{st.name}</span>
                    <span className="block truncate text-xs text-slate-500">
                      {[st.phone, st.email].filter(Boolean).join(" · ") || "—"}
                    </span>
                  </span>
                  <span className="shrink-0 font-mono text-xs text-slate-500">{st.code}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {students.length > MAX_RESULTS && !query.trim() ? (
        <p className="mt-1 text-xs text-slate-500">Hiện {MAX_RESULTS}/{students.length} học viên — gõ để tìm thêm.</p>
      ) : null}
    </div>
  );
}
