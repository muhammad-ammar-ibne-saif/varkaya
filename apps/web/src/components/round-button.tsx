import { ChevronLeft, ChevronRight } from "lucide-react";

/** The previous and next buttons of everything that can be browsed. */
export function Steps({ name, onStep, className = "" }: { name: string; onStep: (by: -1 | 1) => void; className?: string }) {
  const button = "w-[52px] h-[52px] rounded-full border border-current flex items-center justify-center hover:bg-black/5 flex-shrink-0";
  return (
    <div className={`flex gap-2.5 ${className}`}>
      <button type="button" onClick={() => onStep(-1)} aria-label={`Previous ${name}`} className={button}><ChevronLeft size={22} strokeWidth={1.5} /></button>
      <button type="button" onClick={() => onStep(1)} aria-label={`Next ${name}`} className={button}><ChevronRight size={22} strokeWidth={1.5} /></button>
    </div>
  );
}

/** The same two buttons with the name of what is shown between them. */
export function StepsAround({ name, onStep, children }: { name: string; onStep: (by: -1 | 1) => void; children: React.ReactNode }) {
  const button = "w-[52px] h-[52px] rounded-full border border-current flex items-center justify-center hover:bg-black/5 flex-shrink-0";
  return (
    <div className="flex items-center justify-center gap-4 sm:gap-8 px-5">
      <button type="button" onClick={() => onStep(-1)} aria-label={`Previous ${name}`} className={button}><ChevronLeft size={22} strokeWidth={1.5} /></button>
      <div aria-live="polite" className="min-w-[180px] sm:min-w-[260px] text-center text-lg leading-snug">{children}</div>
      <button type="button" onClick={() => onStep(1)} aria-label={`Next ${name}`} className={button}><ChevronRight size={22} strokeWidth={1.5} /></button>
    </div>
  );
}
