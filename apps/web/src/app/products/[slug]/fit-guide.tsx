const SHIRT = "M166 58C150 66 118 76 96 90C78 104 72 140 66 190C60 240 54 290 50 336L88 344C94 290 102 240 114 196C116 260 112 330 106 404C130 424 166 434 200 434C234 434 270 424 294 404C288 330 284 260 286 196C298 240 306 290 312 344L350 336C346 290 340 240 334 190C328 140 322 104 304 90C282 76 250 66 234 58C222 72 178 72 166 58Z";
const line = "stroke-varkaya-primary fill-none";
const label = "fill-varkaya-primary font-medium";

/** Shows where each measurement of a shirt or trousers is taken. */
function Drawing({ kind }: { kind: "shirt" | "trousers" }) {
  if (kind === "trousers") {
    return (
      <svg role="img" aria-label="Drawing of trousers that shows where the waist and hips are measured" viewBox="0 -30 340 480" className="w-full max-w-[400px] mx-auto">
        <g className="stroke-varkaya-dark fill-white" strokeWidth="1.3">
          <path d="M122 0H238C243 32 249 64 251 96C252 224 249 340 245 438L197 440C197 330 195 230 180 126C165 230 163 330 163 440L115 438C111 340 108 224 109 96C111 64 117 32 122 0Z" />
          <path d="M119 20H241M180 20V126M128 24C126 44 122 60 114 72M232 24C234 44 238 60 246 72" fill="none" strokeWidth="0.8" />
        </g>
        <g className={line} strokeWidth="1.6"><path d="M122 10H238M122 3v14M238 3v14M109 96H251M109 89v14M251 89v14" /></g>
        <g className={label} fontSize="17"><text x="252" y="16">Waist</text><text x="262" y="102">Hips</text></g>
      </svg>
    );
  }
  return (
    <svg role="img" aria-label="Drawing of a shirt that shows where the bust, shoulder, sleeve and length are measured" viewBox="-20 20 440 450" className="w-full max-w-[560px] mx-auto">
      <g className="stroke-varkaya-dark fill-white" strokeWidth="1.3">
        <path d={SHIRT} />
        <path d="M171 48C162 56 156 66 154 78L178 112L200 78L222 112L246 78C244 66 238 56 229 48C216 60 184 60 171 48Z" />
        <path d="M191 84V433M209 84V433M54 306L92 313M346 306L308 313M128 78C126 120 118 160 114 196M272 78C274 120 282 160 286 196" fill="none" strokeWidth="0.8" />
      </g>
      <g className={line} strokeWidth="1.6"><path d="M114 200H286M114 193v14M286 193v14M128 66L164 50M124 59l7 14M160 43l7 14M318 74C346 130 358 240 366 340M311 78l14-7M358 341l15-2M26 58V434M19 58h14M19 434h14" /></g>
      <rect x="164" y="205" width="72" height="24" className="fill-white" />
      <g className={label} fontSize="17"><text x="200" y="223" textAnchor="middle">Bust</text><text x="140" y="40" textAnchor="end">Shoulder</text><text x="364" y="150">Sleeve</text><text x="2" y="460">Length</text></g>
    </svg>
  );
}

const ONLY = { shirt: ["Bust", "Shoulder", "Sleeve", "Length"], trousers: ["Waist", "Hips"] };

/** The measurements of one size at a time. The table has headings first and then one row for each size. */
export function FitGuide({ table, finished, kind, size, onSize }: { table: string[][]; finished: boolean; kind: "shirt" | "trousers" | null; size: string; onSize: (size: string) => void }) {
  const [head, ...rows] = table;
  const row = rows.find((r) => r[0] === size) ?? rows[Math.floor((rows.length - 1) / 2)];
  // The size chart covers the whole body, and a shirt has no use for hips.
  const columns = head.map((name, i) => ({ name, i })).slice(1).filter(({ name }) => finished || !kind || ONLY[kind].includes(name));

  return (
    <section id="fit" className="scroll-mt-24 w-full max-w-[1240px] mx-auto px-4 sm:px-8 lg:px-12 py-16 lg:py-32 grid lg:grid-cols-2 gap-10 lg:gap-24 items-center">
      <div className={kind ? "" : "lg:col-span-2 w-full max-w-2xl mx-auto"}>
        <h2 className="font-heading text-4xl sm:text-6xl leading-[1.04]">Size {row[0]}, in inches</h2>
        <p className="mt-4 mb-6 max-w-[38ch] text-varkaya-text-light">{finished ? "The finished piece, laid flat. Compare it with one you like to wear." : "Our size chart. Measure around your body, with the tape level but not tight."}</p>
        <div role="group" aria-label="Show the measurements of size" className="flex flex-wrap gap-2 mb-6">
          {rows.map((r) => <button key={r[0]} onClick={() => onSize(r[0])} aria-pressed={r === row} className={`min-w-12 h-11 px-3 border ${r === row ? "bg-varkaya-dark text-white border-varkaya-dark" : "border-varkaya-dark/40 hover:border-varkaya-dark"}`}>{r[0]}</button>)}
        </div>
        <dl aria-live="polite" className="text-lg">
          {columns.map(({ name, i }) => <div key={name} className="flex justify-between border-t border-varkaya-dark py-3.5"><dt>{name}</dt><dd className="font-medium tabular-nums">{row[i]}</dd></div>)}
        </dl>
      </div>
      {kind && <Drawing kind={kind} />}
    </section>
  );
}
