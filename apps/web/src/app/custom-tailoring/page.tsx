import type { Metadata } from "next";
import { GarmentArt } from "@/components/garment-art";
import { RichText } from "@/components/rich-text";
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
      <section className="bg-[#D3D6D3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid md:grid-cols-2 gap-10 items-center py-14 sm:py-20">
          <div>
            <h1 className="font-heading text-5xl sm:text-7xl font-normal mb-6 text-balance leading-[1.02]">{title}</h1>
            <div className="max-w-md mb-8"><RichText>{content}</RichText></div>
            <a href="#request" className="btn-primary">Start a request</a>
          </div>
          <div className="hidden sm:flex justify-center gap-6 text-varkaya-dark/80"><GarmentArt name="blazer" className="h-80 lg:h-[420px]" /><GarmentArt name="skirt" className="h-80 lg:h-[420px] hidden lg:block" /></div>
        </div>
      </section>
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
        <h2 className="font-heading text-4xl sm:text-5xl font-normal mb-10">How it works</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
          {STEPS.map((s, i) => <li key={s.title} className="border-t border-varkaya-dark/20 pt-4"><span className="font-heading text-2xl text-varkaya-text-light">{i + 1}</span><h3 className="font-medium text-varkaya-dark mt-2">{s.title}</h3><p className="text-sm text-varkaya-text-light mt-1">{s.text}</p></li>)}
        </ol>
      </section>
      <section id="request" className="bg-white scroll-mt-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-8 py-16 sm:py-24">
          <h2 className="font-heading text-4xl sm:text-5xl font-normal mb-10">Ask for a quotation</h2>
          <RequestForm />
        </div>
      </section>
    </>
  );
}
