import { ReactNode } from "react";
import { Beam, Giant } from "./stage";

/** Signing in and everything around it: a figure and a greeting on one side, the form on the other. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div data-under-header="dark" className="relative bg-varkaya-primary text-white lg:grid lg:grid-cols-2 lg:min-h-[820px]">
      <div aria-hidden="true" className="relative h-[330px] lg:h-auto overflow-hidden pt-[var(--header-h)]">
        <Beam opacity={0.3} left="18%" width="70%" speed={0} />
        <img src="/images/pieces/wrap-blouse-cream-worn.webp" alt="" className="absolute right-0 lg:right-[8%] bottom-0 h-[215px] sm:h-[240px] lg:h-[78%] w-auto drop-shadow-[30px_22px_26px_rgba(20,10,8,.45)]" />
        <p className="giant absolute z-[2] left-4 lg:left-10 bottom-8 lg:bottom-24 text-[23vw] sm:text-[120px] lg:text-[min(12vw,190px)]">Come<br />on in</p>
      </div>
      <div className="bg-varkaya-cream text-varkaya-dark px-5 sm:px-8 lg:px-[7vw] py-9 lg:pt-[calc(var(--header-h)+4rem)] lg:pb-20">
        <div className="max-w-[560px]">
          <h1 className="display">{title}</h1>
          {subtitle && <p className="mt-3 text-lg">{subtitle}</p>}
          <div className="mt-7 lg:mt-9">{children}</div>
        </div>
      </div>
    </div>
  );
}

/** A page that asks for something and then shows the answer, such as an order. */
export function AskBand({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section data-under-header="dark" className="relative overflow-hidden bg-block-bark text-white pb-10 lg:pb-20">
      <Beam opacity={0.24} left="30%" width="60%" speed={0.05} />
      <div className="relative max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 pt-[calc(var(--header-h)+1.25rem)] lg:pt-[calc(var(--header-h)+1.75rem)]">
        <div className="-ml-1 lg:-ml-3 mb-7 lg:mb-12"><Giant max={270}>{title}</Giant></div>
        {children}
      </div>
    </section>
  );
}

export function FormError({ message }: { message: string }) {
  return message ? <p role="alert" className="border-l-4 border-red-700 bg-white p-4 text-red-800">{message}</p> : null;
}
