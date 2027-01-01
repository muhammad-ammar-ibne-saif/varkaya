import Link from "next/link";
import { contentMetadata, getPage } from "@/components/content-page";
import { Figure } from "@/components/figure";
import { RichText } from "@/components/rich-text";
import { Beam, Giant } from "@/components/stage";
import { BLOCKS, cutout, worn } from "@/lib/standard-clothes";

export const generateMetadata = async () => ({ ...(await contentMetadata("about")), title: "Our story" });

export default async function AboutPage() {
  const page = await getPage("about");
  return (
    <>
      <section data-under-header="dark" className="relative overflow-hidden min-h-[620px] lg:min-h-[900px] text-white" style={{ background: BLOCKS.oxblood }}>
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[34%] lg:h-auto lg:top-0 lg:left-auto lg:w-[38%]" style={{ background: BLOCKS.clay }} />
        <Beam />
        <div className="relative max-w-[1680px] mx-auto px-3 sm:px-7 lg:px-9 pt-[calc(var(--header-h)+1.25rem)] lg:pt-[calc(var(--header-h)+2rem)]"><Giant as="p" max={340}>Seen first</Giant></div>
        <Figure src={worn("line-shirt-white")} className="left-1/2 -translate-x-1/2 lg:translate-x-0 lg:left-auto lg:right-[12%] bottom-0 w-[300px] lg:w-[500px]" />
      </section>
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-28 grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-8 lg:gap-24">
        <h1 className="display !text-[44px] lg:!text-[84px] lg:sticky lg:top-[calc(var(--header-h)+2rem)] self-start">{page.title}</h1>
        <div className="max-w-[38em]"><RichText>{page.content}</RichText></div>
      </div>
      <section className="relative overflow-hidden" style={{ background: BLOCKS.stone }}>
        <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-12 lg:py-24 grid sm:grid-cols-2 gap-8 items-center">
          <div><h2 className="display">Find yours</h2><p className="mt-4 mb-7 max-w-[28em] text-lg lg:text-xl">Put a shirt and trousers together, and see the whole outfit before you order.</p><div className="flex flex-wrap gap-2.5"><Link href="/products" className="btn-primary">Shop all</Link><Link href="/fitting-room" className="btn-outline">Open the fitting room</Link></div></div>
          <div aria-hidden="true" className="flex justify-center"><img src={cutout("line-shirt-white")} alt="" loading="lazy" className="w-[46%] h-auto drop-shadow-[18px_18px_18px_rgba(23,24,26,.25)]" /><img src={cutout("straight-trouser-ink")} alt="" loading="lazy" className="w-[46%] h-auto -ml-[8%] drop-shadow-[18px_18px_18px_rgba(23,24,26,.25)]" /></div>
        </div>
      </section>
    </>
  );
}
