"use client";

import { useState } from "react";
import { Turning } from "@/components/turning";

/** A mirror with two pictures of the same person. The slider uncovers the second one. */
export function BeforeAfter() {
  const [at, setAt] = useState(52);
  const figure = (strip: string, frame: number) => <Turning strip={strip} frames={20} frame={frame} className="absolute left-1/2 bottom-2 h-[95%] aspect-[360/783] -translate-x-1/2" />;
  return (
    <div className="mirror relative w-full max-w-[350px] lg:max-w-none lg:w-[460px] h-[450px] lg:h-[640px] mx-auto overflow-hidden focus-within:outline focus-within:outline-2 focus-within:outline-white focus-within:outline-offset-[14px]">
      <span className="absolute inset-0">{figure("/images/fitting/top-0.webp", 0)}</span>
      <span className="mirror-wall absolute inset-0" style={{ clipPath: `inset(0 0 0 ${at}%)` }}>{figure("/images/fitting/top-2.webp", 9)}</span>
      <span aria-hidden="true" className="absolute inset-y-0 w-[3px] -ml-px bg-white" style={{ left: `${at}%` }} />
      <span className="absolute left-0 bottom-0 px-3 py-1.5 bg-varkaya-cream text-varkaya-dark text-sm">Example picture</span>
      <input type="range" min={0} max={100} value={at} onChange={(e) => setAt(Number(e.target.value))} aria-label="Slide between before and after" className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize" />
    </div>
  );
}
