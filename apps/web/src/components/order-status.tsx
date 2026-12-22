const STATUSES: Record<string, { label: string; color: string }> = {
  pending: { label: "Waiting for payment", color: "bg-yellow-100 text-yellow-900" },
  needs_verification: { label: "Waiting for confirmation", color: "bg-yellow-100 text-yellow-900" },
  confirmed: { label: "Confirmed", color: "bg-blue-100 text-blue-900" },
  processing: { label: "Being prepared", color: "bg-indigo-100 text-indigo-900" },
  shipped: { label: "Shipped", color: "bg-purple-100 text-purple-900" },
  delivered: { label: "Delivered", color: "bg-green-100 text-green-900" },
  cancelled: { label: "Cancelled", color: "bg-red-100 text-red-900" },
};

export function OrderStatus({ status }: { status: string }) {
  const s = STATUSES[status] ?? { label: status, color: "bg-gray-100 text-gray-800" };
  return <span className={`inline-block px-2.5 py-1 text-xs rounded-full whitespace-nowrap ${s.color}`}>{s.label}</span>;
}

const METHODS: Record<string, string> = { cod: "Cash on delivery", jazzcash: "JazzCash", easypaisa: "EasyPaisa" };
const PAYMENT: Record<string, string> = { paid: "paid", refunded: "refunded" };

export function paymentText(method: string, status: string): string {
  return `${METHODS[method] ?? method}, ${PAYMENT[status] ?? (method === "cod" ? "pay on delivery" : "not received yet")}`;
}
