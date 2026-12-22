import type { BadgeColor } from "@/components/ui";

export const ORDER_STATUSES: { value: string; label: string; color: BadgeColor }[] = [
  { value: "pending", label: "Waiting for payment", color: "yellow" },
  { value: "needs_verification", label: "Confirm with customer", color: "yellow" },
  { value: "confirmed", label: "Confirmed", color: "blue" },
  { value: "processing", label: "Being prepared", color: "purple" },
  { value: "shipped", label: "Shipped", color: "purple" },
  { value: "delivered", label: "Delivered", color: "green" },
  { value: "cancelled", label: "Cancelled", color: "red" },
];

export const orderStatus = (value: string) => ORDER_STATUSES.find((s) => s.value === value) ?? { value, label: value, color: "gray" as const };

const METHODS: Record<string, string> = { cod: "Cash on delivery", jazzcash: "JazzCash", easypaisa: "EasyPaisa" };
export const paymentMethod = (value: string) => METHODS[value] ?? value;
