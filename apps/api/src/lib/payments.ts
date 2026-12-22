import { prisma } from "@varkaya/database";

export const PAYMENT_METHODS = ["cod", "jazzcash", "easypaisa"] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

const DEFAULT_LABELS: Record<PaymentMethod, string> = { cod: "Cash on Delivery", jazzcash: "JazzCash", easypaisa: "EasyPaisa" };

function parseConfig(config?: string): { accountNumber?: string; accountName?: string } {
  try {
    return JSON.parse(config || "{}") ?? {};
  } catch {
    return {};
  }
}

/** The methods checkout can process, minus those switched off in the admin panel. */
export async function enabledPaymentMethods() {
  const rows = await prisma.paymentMethodConfig.findMany({ where: { method: { in: [...PAYMENT_METHODS] } } });
  return PAYMENT_METHODS.map((method) => {
    const row = rows.find((r) => r.method === method);
    return { method, label: row?.label || DEFAULT_LABELS[method], icon: row?.icon ?? null, enabled: row?.enabled ?? true, order: row?.order ?? 99, ...parseConfig(row?.config) };
  })
    .filter((m) => m.enabled)
    .sort((a, b) => a.order - b.order);
}

export function walletInstructions(
  method: { label: string; accountNumber?: string; accountName?: string },
  order: { orderNumber: string; amount: number; balance: number }
): string {
  const rs = (n: number) => `Rs. ${n.toLocaleString("en-US")}`;
  const balance = order.balance > 0 ? ` The remaining ${rs(order.balance)} is due on delivery.` : "";
  if (!method.accountNumber) {
    return `Please keep ${rs(order.amount)} ready. We will contact you with the ${method.label} account details for order ${order.orderNumber}.${balance}`;
  }
  const account = method.accountName ? `${method.accountNumber} (${method.accountName})` : method.accountNumber;
  return `Send ${rs(order.amount)} to ${method.label} account ${account}. Use order number ${order.orderNumber} as the reference.${balance}`;
}
