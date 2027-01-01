const STATUSES: Record<string, { label: string; color: string }> = {
  pending: { label: "Waiting for payment", color: "text-[#7A4B00]" },
  needs_verification: { label: "Waiting for confirmation", color: "text-[#7A4B00]" },
  confirmed: { label: "Confirmed", color: "text-varkaya-primary" },
  processing: { label: "Being sewn", color: "text-varkaya-primary" },
  shipped: { label: "On its way", color: "text-varkaya-primary" },
  delivered: { label: "Delivered", color: "text-[#3F5A48]" },
  cancelled: { label: "Cancelled", color: "text-red-800" },
};

export function OrderStatus({ status }: { status: string }) {
  const s = STATUSES[status] ?? { label: status, color: "" };
  return <span className={`block text-[28px] lg:text-[40px] leading-none font-medium tracking-[-0.04em] ${s.color}`}>{s.label}</span>;
}

const METHODS: Record<string, string> = { cod: "Cash on delivery", jazzcash: "JazzCash", easypaisa: "EasyPaisa" };
const PAYMENT: Record<string, string> = { paid: "paid", refunded: "refunded" };

export function paymentText(method: string, status: string): string {
  return `${METHODS[method] ?? method}, ${PAYMENT[status] ?? (method === "cod" ? "pay on delivery" : "not received yet")}`;
}
