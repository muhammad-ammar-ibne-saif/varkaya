import { CSSProperties, ReactNode } from "react";

/** Light through a window, lying over a block of colour. It moves a little slower than the page. */
export function Beam({ opacity = 0.32, left = "24%", width = "62%", speed = 0.06 }: { opacity?: number; left?: string; width?: string; speed?: number }) {
  return <div aria-hidden="true" data-move={speed} className="beam" style={{ opacity, left, width }} />;
}

/** One line of very large type that always fits the width of the screen. */
export function Giant({ children, as: Tag = "h1", max = 300, room = 0.93, className = "", style }: { children: string; as?: "h1" | "h2" | "p" | "span"; max?: number; room?: number; className?: string; style?: CSSProperties }) {
  // A letter of the typeface is about half as wide as it is high.
  const size = `min(${max}px, ${((100 / (children.length * 0.505)) * room).toFixed(2)}vw)`;
  return <Tag className={`giant ${className}`} style={{ fontSize: size, ...style }}>{children}</Tag>;
}

/** The top of a page: hard blocks of colour with the title across them, and a figure in front. */
export function Band({ title, dark = false, from, to, max, room, figure, children, className = "" }: {
  title: string;
  /** White words, for dark colours. */
  dark?: boolean;
  from: string;
  /** The second block, on the right, or below on a phone. */
  to?: string;
  max?: number;
  room?: number;
  figure?: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <section data-under-header={dark ? "dark" : "light"} className={`relative overflow-hidden ${dark ? "text-white" : "text-varkaya-dark"} ${figure ? "min-h-[430px] lg:min-h-[560px]" : ""} ${className}`} style={{ background: from }}>
      {to && <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[38%] lg:left-auto lg:right-0 lg:top-0 lg:h-auto lg:w-[40%]" style={{ background: to }} />}
      {(to || figure) && <Beam />}
      <div className="relative z-[1] max-w-[1680px] mx-auto px-3 sm:px-7 lg:px-9 pt-[calc(var(--header-h)+1.25rem)] lg:pt-[calc(var(--header-h)+2rem)]">
        <Giant max={max} room={room}>{title}</Giant>
      </div>
      {figure}
      {children && <div className="relative z-[3] max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-4 pb-7 lg:pb-12">{children}</div>}
    </section>
  );
}
