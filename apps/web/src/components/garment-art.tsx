const ART = {
  shirt: <><path className="f" d="M72 38 42 56 18 112l30 12 10-22v128h84V102l10 22 30-12-24-56-30-18-28 24z" /><path d="M72 38l8-10 20 16 20-16 8 10-28 24zM100 62v168M58 102l-2-20M142 102l2-20M112 108h20v20l-10 6-10-6z" /><path d="M96 88h0M96 118h0M96 148h0M96 178h0M96 208h0" strokeWidth="4" /></>,
  polo: <><path className="f" d="M74 40 44 56 24 104l28 12 8-18v128h80V98l8 18 28-12-20-48-30-16-26 14z" /><path d="M74 40l6-10h40l6 10-26 16zM92 56v46h16V56M27 97l28 12M173 97l-28 12M60 216h80" /><path d="M100 72h0M100 90h0" strokeWidth="4" /></>,
  blouse: <><path className="f" d="M70 40 44 60c-10 26-16 62-14 100l22 4c0-20 2-38 8-54l-4 108c30 10 58 10 88 0l-4-108c6 16 8 34 8 54l22-4c2-38-4-74-14-100l-26-20c-14 26-46 26-60 0z" /><path d="M70 40c10 46 50 46 60 0M66 58c14 48 58 44 72 2M62 82c20 48 66 42 78-6M60 112c24 40 66 34 80-10M76 150c14 20 34 50 40 74M62 150c10 24 22 50 26 74" /></>,
  architectural: <><path className="f" d="M66 44 22 72l22 38 16-10-4 118h88l-4-118 16 10 22-38-44-28-34 10z" /><path d="M66 44l34 10 34-10M66 44l74 72M60 100l62 118M134 44l-40 40M56 160l50 58M22 72l38 28M178 72l-38 28" /></>,
  trouser: <><path className="f" d="M62 28h76l10 210h-38l-10-138-10 138H52z" /><path d="M61 44h78M100 44v56M80 58l-9 180M120 58l9 180M66 48c2 14 0 22-6 30M134 48c-2 14 0 22 6 30" /><path d="M100 36h0" strokeWidth="4" /></>,
  wide: <><path className="f" d="M66 28h68l34 210h-60l-8-130-8 130H32z" /><path d="M65 44h70M100 44v64M84 58 62 238M116 58l22 180M74 56 46 238M126 56l28 182" /><path d="M100 36h0" strokeWidth="4" /></>,
  skirt: <><path className="f" d="M68 40h64l26 176c-38 12-78 12-116 0z" /><path d="M66 56h68M84 56 72 220M100 56v168M116 56l12 164M132 56l16 160M68 56 52 216" /></>,
  blazer: <><path className="f" d="M74 34 40 52 22 198l26 4 10-92-4 122h92l-4-122 10 92 26-4-18-146-34-18-26 16z" /><path d="M74 34l26 100 26-100M74 34l-12 36 18 8-6 12 26 44M126 34l12 36-18 8 6 12-26 44M100 134v98M66 176h22M112 176h22M116 108h16" /><path d="M94 150h0M94 172h0" strokeWidth="4" /></>,
  scarf: <><path className="f" d="M58 60c26-26 58-26 84 0 8 20-4 34-22 36l16 118-34 6-14-122c-20-2-36-16-30-38z" /><path d="M64 66c22 22 50 22 72 0M70 84c18 12 42 12 60 0M106 218v14M116 216v14M126 214v14M134 212v12M88 98l14 122" /></>,
};
export type Garment = keyof typeof ART;
export const isGarment = (name: string): name is Garment => Object.hasOwn(ART, name);

/** Line drawings that hold the place of photographs until there are some. */
export function GarmentArt({ name, className = "" }: { name: Garment; className?: string }) {
  return (
    <svg viewBox="0 0 200 260" aria-hidden="true" className={`garment ${className}`} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">{ART[name]}</svg>
  );
}
