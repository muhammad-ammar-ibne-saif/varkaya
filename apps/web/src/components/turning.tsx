import { CSSProperties } from "react";

/** One picture out of a strip of pictures taken around the same piece. */
export function Turning({ strip, frames, frame, label, className = "", style }: { strip: string; frames: number; frame: number; label?: string; className?: string; style?: CSSProperties }) {
  return (
    <div
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={className}
      style={{ backgroundImage: `url(${strip})`, backgroundSize: `${frames * 100}% 100%`, backgroundPosition: `${(frame / (frames - 1)) * 100}% 0`, backgroundRepeat: "no-repeat", ...style }}
    />
  );
}
