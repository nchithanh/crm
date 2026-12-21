"use client";

import { useEffect, useState } from "react";
import { Badge, Button, Card, Field, inputClass } from "@/components/ui";
import { useConfirmAction } from "@/components/confirm-action";
import { canManagePromotions } from "@/lib/access";
import {
  apiSaveCampaign,
  apiSaveCollaborator,
  apiSetCampaignStatus,
  fetchMaCampaigns,
  fetchMaCampaignStaff,
  fetchMaCollaborators,
  type MaCampaign,
  type MaCollaborator,
} from "@/lib/api/crm-growth";
import { SOCIAL_CHANNELS, channelLabel, publicJoinUrl } from "@/lib/social-cta";
import { useI18n } from "@/lib/i18n";
import { useAuthStore } from "@/stores/auth-store";
import { notifySuccess } from "@/stores/success-popup-store";
import { cn } from "@/lib/utils";
import type { SocialChannel } from "@/types";

const CHANNEL_CHIP: Record<SocialChannel, string> = {
  facebook: "bg-sky-50 text-sky-800",
  zalo: "bg-green-50 text-green-800",
  tiktok: "bg-slate-800 text-white",
  instagram: "bg-rose-50 text-rose-800",
  other: "bg-slate-100 text-slate-700",
};

function asChannel(channel: string): SocialChannel {
  return (SOCIAL_CHANNELS as string[]).includes(channel) ? (channel as SocialChannel) : "other";
}

export function MaCampaignsView() {
  const { lang } = useI18n();
  const role = useAuthStore((s) => (s.user?.roles?.length ? s.user.roles : s.user?.role));
  const canWrite = canManagePromotions(role);
  const [tab, setTab] = useState<"links" | "ctv">("links");
  const [rows, setRows] = useState<MaCampaign[]>([]);
  const [ctv, setCtv] = useState<MaCollaborator[]>([]);
  const [staff, setStaff] = useState<{ id: string; name: string }[]>([]);
  const [title, setTitle] = useState("");
  const [channel, setChannel] = useState<SocialChannel>("facebook");
  const [headline, setHeadline] = useState("");
  const [ctvPick, setCtvPick] = useState("");
  const [ctvName, setCtvName] = useState("");
  const [ctvPhone, setCtvPhone] = useState("");
  const guard = useConfirmAction();

  async function reload() {
    const [c, people, users] = await Promise.all([fetchMaCampaigns(), fetchMaCollaborators(), fetchMaCampaignStaff()]);
    setRows(c);
    setCtv(people);
    setStaff(users);
  }

  useEffect(() => {
    void reload();
  }, []);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="crm-page-title">Link CTA</h1>
        <p className="mt-1 text-sm text-slate-500">Tạo link công khai, gắn CTV (nhân viên hoặc cộng tác viên). Người sau ghi đè người trước trên cùng lead.</p>
      </div>
      <div className="flex gap-2">
        <Button variant={tab === "links" ? "primary" : "outline"} onClick={() => setTab("links")}>Link CTA</Button>
        <Button variant={tab === "ctv" ? "primary" : "outline"} onClick={() => setTab("ctv")}>CTV</Button>
      </div>
      {tab === "ctv" ? (
        <Card className="space-y-3 p-4">
          {canWrite ? (
            <form
              className="grid gap-3 md:grid-cols-3"
              onSubmit={(e) => {
                e.preventDefault();
                guard.ask({ title: "Thêm CTV?", message: ctvName, confirmLabel: "Lưu" }, async () => {
                  await apiSaveCollaborator({ name: ctvName, phone: ctvPhone });
                  setCtvName("");
                  setCtvPhone("");
                  await reload();
                  notifySuccess("Đã thêm CTV");
                });
              }}
            >
              <Field label="Tên CTV"><input className={inputClass} value={ctvName} onChange={(e) => setCtvName(e.target.value)} required /></Field>
              <Field label="SĐT"><input className={inputClass} value={ctvPhone} onChange={(e) => setCtvPhone(e.target.value)} /></Field>
              <Button type="submit" className="self-end">Thêm CTV</Button>
            </form>
          ) : null}
          <ul className="divide-y">
            {ctv.map((row) => (
              <li key={row.id} className="flex items-center justify-between py-2 text-sm">
                <span>{row.name} · {row.phone || "—"}</span>
                <Badge tone={row.status === "active" ? "ok" : "neutral"}>{row.status === "active" ? "Đang cộng tác" : "Tắt"}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      ) : (
        <>
          {canWrite ? (
            <Card className="grid gap-3 p-4 md:grid-cols-2">
              <Field label="Tên link"><input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
              <Field label="Kênh">
                <select className={inputClass} value={channel} onChange={(e) => setChannel(e.target.value as SocialChannel)}>
                  {SOCIAL_CHANNELS.map((c) => <option key={c} value={c}>{channelLabel(c, lang)}</option>)}
                </select>
              </Field>
              <Field label="Headline"><input className={inputClass} value={headline} onChange={(e) => setHeadline(e.target.value)} /></Field>
              <Field label="CTV">
                <select className={inputClass} value={ctvPick} onChange={(e) => setCtvPick(e.target.value)}>
                  <option value="">Chưa gắn</option>
                  {staff.map((s) => <option key={`s-${s.id}`} value={`staff:${s.id}`}>NV · {s.name}</option>)}
                  {ctv.filter((c) => c.status === "active").map((c) => <option key={`c-${c.id}`} value={`collaborator:${c.id}`}>CTV · {c.name}</option>)}
                </select>
              </Field>
              <Button
                onClick={() => {
                  const [kind, id] = ctvPick.split(":");
                  guard.ask({ title: "Tạo link CTA?", message: title, confirmLabel: "Tạo" }, async () => {
                    await apiSaveCampaign({
                      title,
                      channel,
                      headline: headline || title,
                      ctv_kind: kind || null,
                      ctv_id: id ? Number(id) : null,
                    });
                    setTitle("");
                    setHeadline("");
                    await reload();
                    notifySuccess("Đã tạo link CTA");
                  });
                }}
              >
                Tạo link
              </Button>
            </Card>
          ) : null}
          <div className="space-y-2">
            {rows.map((row) => {
              const ch = asChannel(row.channel);
              return (
                <Card key={row.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div>
                    <p className="font-medium">{row.title}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className={cn("inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold", CHANNEL_CHIP[ch])}>
                        {channelLabel(ch, lang)}
                      </span>
                      {row.ctvName ? (
                        <Badge tone={row.ctvKind === "staff" ? "info" : "warn"}>
                          {row.ctvKind === "staff" ? "NV" : "CTV"} {row.ctvName}
                        </Badge>
                      ) : (
                        <Badge>Chưa gắn</Badge>
                      )}
                      <span className="text-xs text-slate-500">{row.clickCount} click · {row.leadCount} lead</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">{publicJoinUrl(row.slug)}</p>
                  </div>
                  <div className="flex gap-2">
                    <Badge tone={row.status === "active" ? "ok" : "warn"}>{row.status === "active" ? "Đang chạy" : "Tạm dừng"}</Badge>
                    <Button variant="outline" onClick={() => void navigator.clipboard.writeText(publicJoinUrl(row.slug)).then(() => notifySuccess("Đã copy link"))}>Copy</Button>
                    {canWrite ? (
                      <Button
                        variant="outline"
                        onClick={() => guard.ask({ title: row.status === "active" ? "Tạm dừng link?" : "Mở lại link?", message: row.title, confirmLabel: "Xác nhận" }, async () => {
                          await apiSetCampaignStatus(row.id, row.status === "active");
                          await reload();
                          notifySuccess(row.status === "active" ? "Đã tạm dừng" : "Đã mở lại");
                        })}
                      >
                        {row.status === "active" ? "Tạm dừng" : "Mở lại"}
                      </Button>
                    ) : null}
                  </div>
                </Card>
              );
            })}
          </div>
        </>
      )}
      {guard.dialog}
    </div>
  );
}
