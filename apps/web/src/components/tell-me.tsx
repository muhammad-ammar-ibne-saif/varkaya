"use client";

import { useState } from "react";
import { formatPrice } from "@/lib/format";
import { NewsletterForm } from "./newsletter-form";

/** In the place of the cart button while a piece is not for sale yet. */
export function TellMe({ total }: { total?: number }) {
  const [open, setOpen] = useState(false);
  if (open) return <div className="w-full"><NewsletterForm placeholder="Your email address" buttonText="Tell me" /></div>;
  return <button type="button" onClick={() => setOpen(true)} className="buy-button"><span>Tell me when it arrives</span>{total !== undefined && <span className="tabular-nums">{formatPrice(total)}</span>}</button>;
}
