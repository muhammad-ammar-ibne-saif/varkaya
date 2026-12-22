"use client";

import { EntityManager } from "@/components/entity-manager";
import { money } from "@/lib/format";

type Method = { id: string; name: string; price: string; freeAbove: string | null; estimatedDays: string | null; enabled: boolean; order: number };

export default function ShippingPage() {
  return (
    <EntityManager<Method>
      title="Delivery" subtitle="The delivery options and prices at checkout. At least one must be on." singular="delivery option"
      path="/api/admin/content/shipping-methods" nameKey="name" reorder
      toggle={{ key: "enabled", label: "On" }}
      defaults={{ enabled: true }}
      fields={[
        { key: "name", label: "Name", required: true, max: 100, placeholder: "Standard delivery" },
        { key: "price", label: "Price in rupees", type: "number", required: true, max: 100000, hint: "Enter 0 for free delivery." },
        { key: "freeAbove", label: "Free for orders over (rupees)", type: "number", max: 10000000, hint: "Leave empty if it is never free." },
        { key: "estimatedDays", label: "Delivery time", max: 100, placeholder: "3-5 business days" },
        { key: "enabled", label: "Available at checkout", type: "toggle" },
      ]}
      describe={(m) => [Number(m.price) > 0 ? money(m.price) : "Free", m.freeAbove !== null && `free over ${money(m.freeAbove)}`, m.estimatedDays].filter(Boolean).join(", ")}
    />
  );
}
