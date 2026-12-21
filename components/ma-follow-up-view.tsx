"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, Field, inputClass } from "@/components/ui";
import { useConfirmAction } from "@/components/confirm-action";
import { apiConvertLead, apiCreateLead, apiUpdateLead, fetchMaLeads, type MaLead } from "@/lib/api/crm-growth";
import { leadStageTone } from "@/lib/labels";
import type { LeadStage } from "@/types";
import { cn } from "@/lib/utils";
import { useStudioBranch } from "@/stores/branch-store";
import { notifySuccess } from "@/stores/success-popup-store";

const STAGES = ["new", "contacted", "trial", "won", "lost"] as const;
const STAGE_LABEL: Record<string, string> = {
  new: "Mới",
  contacted: "Đã liên hệ",
  trial: "Học thử",
  won: "Chốt",
  lost: "Mất",
};

const STAGE_SKIN: Record<LeadStage, { col: string; pill: string; card: string }> = {
  new: { col: "border-sky-200 bg-sky-50", pill: "bg-sky-100 text-sky-800", card: "border-l-4 border-l-sky-500" },
  contacted: { col: "border-slate-200 bg-slate-100", pill: "bg-slate-200 text-slate-700", card: "border-l-4 border-l-slate-400" },
  trial: { col: "border-amber-200 bg-amber-50", pill: "bg-amber-100 text-amber-800", card: "border-l-4 border-l-amber-500" },
  won: { col: "border-green-200 bg-green-50", pill: "bg-green-100 text-green-800", card: "border-l-4 border-l-green-500" },
  lost: { col: "border-rose-200 bg-rose-50", pill: "bg-rose-100 text-rose-800", card: "border-l-4 border-l-rose-500" },
};

function asStage(stage: string): LeadStage {
  return (STAGES as readonly string[]).includes(stage) ? (stage as LeadStage) : "new";
}

export function MaFollowUpView() {
  const { branchId } = useStudioBranch();
  const [rows, setRows] = useState<MaLead[]>([]);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [open, setOpen] = useState<MaLead | null>(null);
  const [note, setNote] = useState("");
  const guard = useConfirmAction();

  async function reload() {
    setRows(await fetchMaLeads());
  }
  useEffect(() => {
    void reload();
  }, []);

  const grouped = useMemo(() => {
    const map: Record<string, MaLead[]> = {};
    for (const stage of STAGES) map[stage] = [];
    for (const row of rows) (map[row.stage] ?? map.new).push(row);
    return map;
  }, [rows]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="crm-page-title">Chăm sóc lead</h1>
        <p className="mt-1 text-sm text-slate-500">Pipeline từ Link CTA. Chỉ chuyển thành học viên khi lead đã chốt.</p>
      </div>
      <Card className="grid gap-3 p-4 md:grid-cols-3">
        <Field label="Họ tên"><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="SĐT"><input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} /></Field>
        <Button
          className="self-end"
          onClick={() => guard.ask({ title: "Thêm lead?", message: `${name} · ${phone}`, confirmLabel: "Thêm" }, async () => {
            await apiCreateLead({ name, phone });
            setName("");
            setPhone("");
            await reload();
            notifySuccess("Đã thêm lead");
          })}
        >
          Thêm lead
        </Button>
      </Card>
      <div className="grid gap-3 md:grid-cols-5">
        {STAGES.map((stage) => {
          const skin = STAGE_SKIN[stage];
          return (
            <section key={stage} className={cn("rounded-2xl border p-3", skin.col)}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">{STAGE_LABEL[stage]}</h2>
                <span className={cn("inline-flex min-w-6 items-center justify-center rounded-full px-2 py-0.5 text-xs font-semibold", skin.pill)}>
                  {grouped[stage].length}
                </span>
              </div>
              <div className="space-y-2">
                {grouped[stage].map((lead) => (
                  <button
                    key={lead.id}
                    type="button"
                    className={cn("w-full rounded-xl border border-white bg-white p-2 text-left text-sm shadow-sm", skin.card)}
                    onClick={() => setOpen(lead)}
                  >
                    <p className="font-medium">{lead.name}</p>
                    <p className="text-xs text-slate-500">{lead.phone}</p>
                    {lead.ctvName ? <p className="text-xs text-slate-400">CTV {lead.ctvName}</p> : null}
                  </button>
                ))}
              </div>
            </section>
          );
        })}
      </div>
      {open ? (
        <Card className="space-y-3 p-4">
          <div className="flex items-center justify-between">
            <p className="font-medium">{open.name}</p>
            <Badge tone={leadStageTone(asStage(open.stage))}>{STAGE_LABEL[open.stage] ?? open.stage}</Badge>
          </div>
          <p className="text-sm text-slate-500">{open.phone} · {open.source} · CTV {open.ctvName || "—"}</p>
          <div className="flex flex-wrap gap-2">
            {STAGES.map((stage) => (
              <Button
                key={stage}
                variant="outline"
                className={cn(open.stage === stage && STAGE_SKIN[stage].pill, open.stage === stage && "border-transparent")}
                onClick={() => guard.ask({ title: "Đổi cột?", message: STAGE_LABEL[stage], confirmLabel: "Đổi" }, async () => {
                  const next = await apiUpdateLead(open.id, { stage });
                  setOpen(next);
                  await reload();
                  notifySuccess("Đã đổi cột");
                })}
              >
                {STAGE_LABEL[stage]}
              </Button>
            ))}
          </div>
          <Field label="Ghi chú">
            <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
          <Button variant="outline" onClick={() => guard.ask({ title: "Lưu ghi chú?", message: note, confirmLabel: "Lưu" }, async () => {
            const next = await apiUpdateLead(open.id, { activity: note });
            setNote("");
            setOpen(next);
            notifySuccess("Đã lưu ghi chú");
          })}>Lưu ghi chú</Button>
          {open.stage === "won" && !open.convertedStudentId ? (
            <Button onClick={() => guard.ask({ title: "Chuyển thành học viên?", message: open.name, confirmLabel: "Chuyển" }, async () => {
              const next = await apiConvertLead(open.id, branchId && branchId !== "all" ? branchId : "0");
              setOpen(next);
              await reload();
              notifySuccess("Đã chuyển thành học viên");
            })}>Chuyển thành học viên</Button>
          ) : null}
          {open.convertedStudentId ? <p className="text-sm text-emerald-700">Đã thành học viên #{open.convertedStudentId}</p> : null}
          <ul className="space-y-1 text-sm">
            {open.activities.map((a) => <li key={a.id}>{a.day}: {a.text}</li>)}
          </ul>
        </Card>
      ) : null}
      {guard.dialog}
    </div>
  );
}
