const STEPS = ["Order placed", "Confirmed", "Processing", "Dispatched", "Delivered"];
const REACHED: Record<string, number> = { pending: 0, needs_verification: 0, confirmed: 1, processing: 2, shipped: 3, delivered: 4 };

/** How far an order has come. A cancelled order has no timeline. */
export function OrderTimeline({ status }: { status: string }) {
  const reached = REACHED[status];
  if (reached === undefined) return null;
  return (
    <ol className="grid grid-cols-5 gap-1.5" aria-label="Progress of the order">
      {STEPS.map((step, i) => (
        <li key={step} aria-current={i === reached ? "step" : undefined} className={`border-t-2 pt-2 text-[11px] sm:text-xs leading-tight ${i <= reached ? "border-varkaya-dark text-varkaya-dark" : "border-varkaya-dark/15 text-varkaya-text-light"} ${i === reached ? "font-medium" : ""}`}>{step}{i <= reached && <span className="sr-only"> (done)</span>}</li>
      ))}
    </ol>
  );
}
