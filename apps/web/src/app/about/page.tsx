import Link from "next/link";
import { contentMetadata, getPage } from "@/components/content-page";
import { RichText } from "@/components/rich-text";

export const generateMetadata = async () => ({ ...(await contentMetadata("about")), title: "Our story" });

export default async function AboutPage() {
  const page = await getPage("about");
  return (
    <>
      <section data-under-header className="relative overflow-hidden bg-[#D3D0CB]">
        <img src="/images/rail/evening.webp" alt="" fetchPriority="high" className="absolute inset-0 w-full h-full object-cover object-[57%_0] sm:object-right-top" />
        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 pt-32 lg:pt-44 min-h-[560px] lg:min-h-[760px]">
          <h1 className="font-heading text-5xl sm:text-7xl lg:text-[5.75rem] leading-none tracking-[-0.035em] text-balance max-w-[7.5em]">{page.title}</h1>
        </div>
      </section>
      <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16 sm:py-28 text-lg">
        <RichText>{page.content}</RichText>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-5 mt-12"><Link href="/products" className="btn-dark">See the clothes</Link><Link href="/size-guide" className="text-link">Find your fit</Link></div>
      </div>
    </>
  );
}
