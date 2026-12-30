const INCHES = 24;

/** A tape measure that slowly moves past. Only decoration, so it is hidden from screen readers. */
export function Tape() {
  const piece = (key: number) => (
    <svg key={key} width={INCHES * 120} height="72" viewBox={`0 0 ${INCHES * 120} 72`} className="flex-none" fill="currentColor">
      <path stroke="currentColor" strokeWidth="1.2" d={Array.from({ length: INCHES * 8 }, (_, i) => `M${i * 15 + 0.6} 0V${i % 8 === 0 ? 36 : i % 4 === 0 ? 24 : 14}`).join("")} />
      {Array.from({ length: INCHES }, (_, i) => <text key={i} x={i * 120 + 8} y="63" fontSize="20">{i + 1}</text>)}
    </svg>
  );
  return (
    <div aria-hidden="true" className="overflow-hidden bg-white border-y border-t-varkaya-dark border-b-varkaya-dark/20 text-varkaya-dark">
      <div className="flex w-max animate-tape">{[0, 1].map(piece)}</div>
    </div>
  );
}
