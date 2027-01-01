import type { Metadata } from "next";
import { Figure } from "@/components/figure";
import { RichText } from "@/components/rich-text";
import { Band } from "@/components/stage";
import { BLOCKS, worn } from "@/lib/standard-clothes";
import { fetchContent, orElse } from "@/lib/api";
import { RequestForm } from "./request-form";

export const metadata: Metadata = { title: "Custom tailoring", description: "Coats and selected pieces made to your measurements. Ask for a quotation and approve it before you pay." };

const STEPS = [
  { title: "Choose a design", text: "Start from one of our pieces or describe what you have in mind." },
  { title: "Pick fabric and colour", text: "Tell us what you like, or let us suggest something for the season." },
  { title: "Send your measurements", text: "Use the form below. We help you if you are not sure." },
  { title: "Review the quotation", text: "You see the final price and the time it takes before you decide." },
  { title: "Approve and pay 50%", text: "Work begins once we have your approval and the advance." },
  { title: "Receive your piece", text: "We check it before it leaves us. The rest is due as agreed." },
];
const FALLBACK = { title: "Made to your measure.", content: "Thoughtful tailoring, shaped around your measurements and your personal style." };

export default async function CustomTailoringPage() {
  // The title and text can be edited in the admin panel under Pages.
  const { title, content } = await orElse(fetchContent<{ title: string; content: string }>("/pages/custom-tailoring"), FALLBACK);
  return (
    <>
      <Band title="Made to measure" dark from={BLOCKS.night} to={BLOCKS.stone} max={250} figure={<Figure src={worn("ruffle-blouse-oxblood")} className="right-[-4%] bottom-0 w-[58%] max-w-[300px] lg:max-w-none lg:right-[9%] lg:w-[360px]" />} />
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-11 lg:py-24 grid lg:grid-cols-2 gap-8 lg:gap-24">
        <h2 className="display">{title}</h2>
        <div><div className="max-w-[34em] mb-8"><RichText>{content}</RichText></div><a href="#request" className="btn-primary">Start a request</a></div>
      </div>
      <section className="text-varkaya-dark" style={{ background: BLOCKS.sky }}>
        <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-11 lg:py-24">
          <h2 className="display mb-8 lg:mb-12">How it works</h2>
          <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-9">
            {STEPS.map((s, i) => <li key={s.title} className="border-t-2 border-varkaya-dark pt-4"><h3 className="text-2xl lg:text-[28px] font-medium tracking-[-0.03em]">{i + 1}. {s.title}</h3><p className="mt-2 text-lg leading-snug">{s.text}</p></li>)}
          </ol>
        </div>
      </section>
      <section id="request" className="scroll-mt-28">
        <div className="max-w-[1100px] mx-auto px-5 sm:px-8 py-11 lg:py-24"><h2 className="display mb-8 lg:mb-12">Ask for a quotation</h2><RequestForm /></div>
      </section>
    </>
  );
}
