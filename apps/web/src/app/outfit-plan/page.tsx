import type { Metadata } from "next";
import Link from "next/link";
import { Band } from "@/components/stage";
import { BLOCKS, isDark } from "@/lib/standard-clothes";
import { WEEK } from "@/lib/outfit-plan";

// Only for people who asked for it, so search engines do not list it.
export const metadata: Metadata = { title: "Three pieces, five days", description: "An outfit plan for the working week.", robots: { index: false } };

const COLOURS = [BLOCKS.sky, BLOCKS.stone, BLOCKS.bark, BLOCKS.clay, BLOCKS.oxblood];

export default function OutfitPlanPage() {
  return (
    <>
      <Band title="Your week" dark from={BLOCKS.oxblood} max={290}>
        <p className="max-w-[34em] text-lg lg:text-[22px] leading-snug">One white shirt, ink trousers and stone trousers. A scarf and a tie change them, so you get five different days out of three pieces.</p>
      </Band>
      <ol>
        {WEEK.map((d, i) => (
          <li key={d.day} className={`grid lg:grid-cols-2 items-center overflow-hidden ${isDark(COLOURS[i]) ? "text-white" : "text-varkaya-dark"}`} style={{ background: COLOURS[i] }}>
            <div className={`px-5 sm:px-8 lg:px-12 pt-11 lg:py-16 ${i % 2 ? "lg:order-2" : ""}`}>
              <h2 className="giant text-[19vw] lg:text-[min(10vw,150px)]">{d.day}</h2>
              <p className="mt-5 text-2xl lg:text-3xl font-medium tracking-[-0.03em]">{d.wear}</p>
              <p className="mt-3 max-w-[28em] text-lg lg:text-xl leading-snug">{d.change}</p>
            </div>
            <div className="h-[440px] lg:h-[680px] pt-7"><img src={d.picture} alt={d.wear} loading={i ? "lazy" : undefined} className="h-full w-auto mx-auto drop-shadow-[24px_18px_22px_rgba(20,10,8,.35)]" /></div>
          </li>
        ))}
      </ol>
      <section className="px-5 sm:px-8 lg:px-12 py-14 lg:py-24 max-w-[1680px] mx-auto">
        <h2 className="display">What you need</h2>
        <p className="mt-4 mb-7 max-w-[34em] text-lg">A white shirt, one dark and one light pair of trousers, a scarf and a tie. Use what you own, or start here.</p>
        <div className="flex flex-wrap gap-2.5"><Link href="/products/line-shirt" className="btn-primary">The shirt</Link><Link href="/products?category=bottoms" className="btn-outline">The trousers</Link><Link href="/fitting-room" className="btn-outline">See them together</Link></div>
      </section>
    </>
  );
}
