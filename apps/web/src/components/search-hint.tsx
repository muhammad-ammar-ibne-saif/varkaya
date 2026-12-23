"use client";

import { useEffect, useState } from "react";

const CHANGE_AFTER = 2500;

/** Suggests one search after the other inside an empty search field: the old word leaves at the top, the next one comes from below. */
export function SearchHint({ words }: { words: string[] }) {
  // Counts up, so that every change gives the elements a new key and starts the animation again.
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (words.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => { if (!document.hidden) setStep((s) => s + 1); }, CHANGE_AFTER);
    return () => clearInterval(timer);
  }, [words.length]);

  const line = (at: number) => (
    <>Search {words.length > 0 ? <b className="font-semibold capitalize">&ldquo;{words[at % words.length]}&rdquo;</b> : "products"}</>
  );

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden text-sm text-varkaya-text-light">
      {step > 0 && <span key={step - 1} className="absolute inset-0 flex animate-hint-out items-center"><span className="truncate">{line(step - 1)}</span></span>}
      <span key={step} className={`absolute inset-0 flex items-center ${step > 0 ? "animate-hint-in" : ""}`}><span className="truncate">{line(step)}</span></span>
    </span>
  );
}
