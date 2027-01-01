import { ReactNode } from "react";
import { Beam, Giant } from "./stage";

/** An empty hanger, for pages that do not exist or could not be loaded. */
export function Lost({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <section data-under-header="light" className="relative overflow-hidden bg-block-clay text-varkaya-dark min-h-[640px] lg:min-h-[820px]">
      <Beam speed={0} />
      <div className="relative max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-[calc(var(--header-h)+1.25rem)] lg:pt-[calc(var(--header-h)+2rem)] pb-14">
        <div aria-hidden="true" className="-ml-1 lg:-ml-3"><Giant as="p" max={300}>Nothing here</Giant></div>
        <svg aria-hidden="true" viewBox="0 0 300 150" className="w-[250px] lg:w-[420px] my-8 lg:my-10 mx-auto lg:mr-[8%]" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"><path d="M132 34c0-26 36-26 36 0 0 18-18 16-18 34L18 134h264L150 68" /></svg>
        <h1 className="display">{title}</h1>
        <p className="mt-4 mb-7 text-lg lg:text-xl">{text}</p>
        <div className="flex flex-wrap gap-2.5">{children}</div>
      </div>
    </section>
  );
}
