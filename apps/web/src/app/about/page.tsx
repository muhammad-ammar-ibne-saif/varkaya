import Link from "next/link";
import { contentMetadata, getPage } from "@/components/content-page";
import { GarmentArt } from "@/components/garment-art";
import { RichText } from "@/components/rich-text";

export const generateMetadata = async () => ({ ...(await contentMetadata("about")), title: "Our story" });

export default async function AboutPage() {
  const page = await getPage("about");
  return (
    <>
      <section className="bg-[#E6DDD0] overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-16 sm:py-24 grid md:grid-cols-[1.2fr_1fr] gap-10 items-center">
          <h1 className="font-heading text-5xl sm:text-7xl font-light leading-[1.02] text-balance">{page.title}</h1>
          <div className="hidden md:flex justify-end gap-4 text-varkaya-dark/75"><GarmentArt name="architectural" className="h-72" /><GarmentArt name="wide" className="h-72" /></div>
        </div>
      </section>
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-14 sm:py-20">
        <RichText>{page.content}</RichText>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5 mt-12"><Link href="/collections" className="btn-primary">See the collections</Link><Link href="/custom-tailoring" className="text-link">Custom tailoring</Link></div>
      </div>
    </>
  );
}
