"use client";

import { EntityManager } from "@/components/entity-manager";
import { formatDate, money } from "@/lib/format";

type Promotion = { id: string; code: string; type: "percentage" | "fixed"; value: string; minOrder: string | null; maxUses: number | null; usedCount: number; active: boolean; startsAt: string; expiresAt: string | null };

const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Karachi" }) : "");

function describe(p: Promotion): string {
  const ended = p.expiresAt && new Date(p.expiresAt) < new Date();
  const used = p.maxUses ? `used ${p.usedCount} of ${p.maxUses} times` : `used ${p.usedCount} times`;
  return [
    p.type === "percentage" ? `${Number(p.value)}% off` : `${money(p.value)} off`,
    p.minOrder && `for orders over ${money(p.minOrder)}`,
    used,
    new Date(p.startsAt) > new Date() && `starts ${formatDate(p.startsAt)}`,
    p.expiresAt && `${ended ? "ended" : "ends"} ${formatDate(p.expiresAt)}`,
  ].filter(Boolean).join(", ");
}

export default function PromotionsPage() {
  return (
    <EntityManager<Promotion>
      title="Promotions" subtitle="Discount codes that customers enter at checkout." singular="code"
      path="/api/admin/content/promotions" nameKey="code"
      toggle={{ key: "active", label: "On" }}
      defaults={{ type: "percentage", active: true, startsAt: day(new Date().toISOString()) }}
      fields={[
        { key: "code", label: "Code", required: true, max: 50, placeholder: "WELCOME15", hint: "Letters, numbers, dashes and underscores." },
        { key: "type", label: "Discount", type: "select", options: [{ value: "percentage", label: "Percentage" }, { value: "fixed", label: "Fixed amount in rupees" }] },
        { key: "value", label: "Value", type: "number", required: true, max: 1000000 },
        { key: "minOrder", label: "Smallest order in rupees", type: "number", hint: "Leave empty for no minimum." },
        { key: "maxUses", label: "How many times it can be used", type: "number", min: 1, hint: "Leave empty for no limit." },
        { key: "startsAt", label: "First day", type: "date", required: true },
        { key: "expiresAt", label: "Last day", type: "date", hint: "Leave empty if it does not end." },
        { key: "active", label: "On", type: "toggle" },
      ]}
      toForm={(p) => ({ ...p, value: Number(p.value), minOrder: p.minOrder && Number(p.minOrder), startsAt: day(p.startsAt), expiresAt: day(p.expiresAt) })}
      check={(v) => (!(Number(v.value) > 0) ? "The value must be more than 0." : v.type === "percentage" && Number(v.value) > 100 ? "A percentage cannot be more than 100." : v.expiresAt && String(v.expiresAt) < String(v.startsAt) ? "The last day must be after the first day." : "")}
      describe={describe}
    />
  );
}
