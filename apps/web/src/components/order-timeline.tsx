import { cutout, pieceOf } from "@/lib/standard-clothes";

const STEPS = [
  { name: "Order placed", text: "We have your order." }, { name: "Confirmed", text: "Your sizes are checked." }, { name: "Being sewn", text: "Your pieces are made." },
  { name: "On its way", text: "With the courier." }, { name: "Delivered", text: "Yours." },
];
const REACHED: Record<string, number> = { pending: 0, needs_verification: 0, confirmed: 1, processing: 2, shipped: 3, delivered: 4 };

/** How far an order has come, with its pieces above the current step. A cancelled order has no timeline. */
export function OrderTimeline({ status, slugs = [] }: { status: string; slugs?: string[] }) {
  const reached = REACHED[status];
  if (reached === undefined) return null;
  const pieces = slugs.flatMap((s) => pieceOf(s) ?? []).slice(0, 3);
  return (
    <ol className="grid sm:grid-cols-5 sm:gap-3 border-l-4 sm:border-l-0 border-varkaya-dark ml-2 sm:ml-0" aria-label="Progress of the order">
      {STEPS.map((step, i) => (
        <li key={step.name} aria-current={i === reached ? "step" : undefined} className={`relative pl-6 pb-6 sm:pl-0 sm:pb-0 flex flex-col justify-end ${i > reached ? "opacity-65" : ""}`}>
          <span aria-hidden="true" className={`sm:hidden absolute -left-3 top-1.5 w-5 h-5 rounded-full ring-[3px] ring-varkaya-dark ${i <= reached ? "bg-varkaya-primary" : "bg-varkaya-cream"}`} />
          {i === reached && pieces.length > 0 && <span aria-hidden="true" className="order-last sm:order-none flex h-[190px] sm:h-[240px] mt-3 sm:mt-0 sm:mb-3">{pieces.map((p) => <img key={p} src={cutout(p)} alt="" className="h-full w-auto -mr-[22%] drop-shadow-[12px_12px_12px_rgba(23,24,26,.3)]" />)}</span>}
          <span className={`sm:border-t-[6px] sm:pt-3.5 ${i <= reached ? "border-varkaya-primary" : "border-varkaya-dark/25"}`}><span className="block text-2xl lg:text-[27px] font-medium leading-tight tracking-[-0.03em]">{step.name}</span>{step.text}</span>
        </li>
      ))}
    </ol>
  );
}
