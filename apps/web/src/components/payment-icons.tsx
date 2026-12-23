import type { ReactNode } from "react";

const SANS = "Inter, Helvetica, Arial, sans-serif";

/** Drawn in a 60 by 38 box, so all of them have the same size in the footer. */
const ICONS: Record<string, { name: string; art: ReactNode }> = {
  jazzcash: {
    name: "JazzCash",
    art: (
      <>
        <g transform="translate(19.6 4) scale(.45)">
          <path fill="#ED1C24" d="M22 3C26 .8 30 0 34 0c5 0 9 .8 12 2.5C38 5.500 34 11.500 34 18.500S38 31.500 46 34.500C43 36.300 39 37 34 37s-8.500-.9-12-3z" />
          <path fill="#FFC20E" d="M12 0c11 0 16.500 8 16.500 18.500C28.500 31 19 37 0 37v-5.500C8.500 30.500 12.500 26 12.500 18z" />
        </g>
        <text x="30" y="31" textAnchor="middle" textLength="42" lengthAdjust="spacingAndGlyphs" fontFamily={SANS} fontSize="9.500" fontWeight="700" fill="#111">JazzCash</text>
      </>
    ),
  },
  easypaisa: {
    name: "easypaisa",
    art: (
      <>
        <g transform="translate(20.500 4) scale(.2)">
          <path fill="#2F2B3A" fillRule="evenodd" d="M4 52C2 22 20 0 48 0c26 0 42 14 42 34 0 19-17 30-43 30C28 64 12 60 4 52zm20-10c8 3 17 4 26 3 12-1 19-7 19-13s-7-11-19-11C36 21 27 30 24 42z" />
          <path fill="#00C261" d="M0 52c8 18 25 28 44 28 14 0 25-6 32-16l20 11C87 92 70 101 50 101 20 101 0 81 0 52z" />
        </g>
        <text x="30" y="32.500" textAnchor="middle" textLength="46" lengthAdjust="spacingAndGlyphs" fontFamily={SANS} fontSize="9.500" fontWeight="700" fill="#2F2B3A">easypaisa</text>
      </>
    ),
  },
  visa: {
    name: "Visa",
    art: <path transform="translate(9 -2) scale(1.750)" fill="#1434CB" d="M9.112 8.262L5.97 15.758H3.92L2.374 9.775c-.094-.368-.175-.503-.461-.658C1.447 8.864.677 8.627 0 8.479l.046-.217h3.3a.904.904 0 01.894.764l.817 4.338 2.018-5.102zm8.033 5.049c.008-1.979-2.736-2.088-2.717-2.972.006-.269.262-.555.822-.628a3.66 3.66 0 011.913.336l.34-1.59a5.207 5.207 0 00-1.814-.333c-1.917 0-3.266 1.02-3.278 2.479-.012 1.079.963 1.68 1.698 2.04.756.367 1.01.603 1.006.931-.005.504-.602.725-1.16.734-.975.015-1.54-.263-1.992-.473l-.351 1.642c.453.208 1.289.39 2.156.398 2.037 0 3.37-1.006 3.377-2.564m5.061 2.447H24l-1.565-7.496h-1.656a.883.883 0 00-.826.55l-2.909 6.946h2.036l.405-1.12h2.488zm-2.163-2.656l1.02-2.815.588 2.815zm-8.16-4.84l-1.603 7.496H8.34l1.605-7.496z" />,
  },
  mastercard: {
    name: "Mastercard",
    art: (
      <>
        <circle cx="23" cy="19" r="12" fill="#EB001B" />
        <circle cx="37" cy="19" r="12" fill="#F79E1B" />
        <path fill="#FF5F00" d="M30 9.253a12 12 0 010 19.494 12 12 0 010-19.494z" />
      </>
    ),
  },
  cod: {
    name: "Cash on Delivery",
    art: (
      <>
        <rect x="16" y="5" width="28" height="15" rx="2" fill="#2E7D4F" />
        <rect x="18" y="7" width="24" height="11" rx="1" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth=".8" />
        <circle cx="30" cy="12.500" r="3.800" fill="#fff" />
        <text x="30" y="14.300" textAnchor="middle" fontFamily={SANS} fontSize="5" fontWeight="700" fill="#2E7D4F">Rs</text>
        <text x="30" y="27" textAnchor="middle" textLength="21" lengthAdjust="spacingAndGlyphs" fontFamily={SANS} fontSize="6.500" fontWeight="700" fill="#1F2937">CASH ON</text>
        <text x="30" y="33.500" textAnchor="middle" textLength="28" lengthAdjust="spacingAndGlyphs" fontFamily={SANS} fontSize="6.500" fontWeight="700" fill="#1F2937">DELIVERY</text>
      </>
    ),
  },
};

const ORDER = ["jazzcash", "easypaisa", "visa", "mastercard", "cod"];
const position = (method: string) => (ORDER.includes(method) ? ORDER.indexOf(method) : ORDER.length);

/** Logos of the payment methods. A method without a drawing appears with its name. */
export function PaymentIcons({ methods }: { methods: { method: string; label: string }[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {[...methods].sort((a, b) => position(a.method) - position(b.method)).map(({ method, label }) => {
        const icon = Object.hasOwn(ICONS, method) ? ICONS[method] : null;
        return (
          <li key={method}>
            {icon ? (
              <svg viewBox="0 0 60 38" role="img" aria-label={icon.name} className="block h-[38px] w-[60px] rounded bg-white"><title>{icon.name}</title>{icon.art}</svg>
            ) : (
              <span className="flex h-[38px] items-center rounded bg-white/10 px-2.5 text-xs">{label}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
