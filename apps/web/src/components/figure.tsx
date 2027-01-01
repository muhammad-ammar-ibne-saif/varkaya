/** A cut-out figure in front of a band of colour. */
export function Figure({ src, className = "" }: { src: string; className?: string }) {
  return <img src={src} alt="" className={`absolute z-[2] h-auto drop-shadow-[30px_22px_26px_rgba(20,10,8,.4)] ${className}`} />;
}
