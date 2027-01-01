"use client";

import Link from "next/link";
import { useState } from "react";
import { Beam } from "@/components/stage";
import { errorMessage, request } from "@/lib/client-api";
import { WEEK } from "@/lib/outfit-plan";

/** A free outfit plan for the working week, in exchange for an email address. */
export function OutfitPlan({ title, text, button }: { title: string; text: string; button: string }) {
  const [day, setDay] = useState(0);
  const [email, setEmail] = useState("");
  const [news, setNews] = useState(false);
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setStatus("sending");
    try {
      await request("/api/engagement/outfit-plan", { method: "POST", body: { email: email.trim(), news } });
      setStatus("sent");
    } catch (err) {
      setError(errorMessage(err));
      setStatus("idle");
    }
  }

  return (
    <section id="newsletter" aria-label={title} className="relative overflow-hidden grid lg:grid-cols-2 lg:min-h-[750px] scroll-mt-[var(--header-h)]">
      <div className="relative h-[460px] lg:h-auto bg-block-sky overflow-hidden">
        <Beam opacity={0.4} left="18%" width="70%" speed={0.05} />
        <div className="absolute z-[2] right-[2%] lg:right-[12%] bottom-4 lg:bottom-8 h-[400px] lg:h-[640px] aspect-[46/100]">
          <span aria-hidden="true" className="absolute left-[14%] right-[6%] bottom-0 h-6 rounded-full bg-[#170c0a]/40 blur-xl" />
          {WEEK.map((d, i) => <img key={d.day} src={d.picture} alt={i === day ? d.wear : ""} loading="lazy" className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${i === day ? "opacity-100" : "opacity-0"}`} />)}
        </div>
        <div role="group" aria-label="Day" className="absolute z-[3] left-5 sm:left-8 lg:left-12 top-1/2 -translate-y-1/2 flex flex-col items-start">
          {WEEK.map((d, i) => <button key={d.day} type="button" onClick={() => setDay(i)} onMouseEnter={() => setDay(i)} onFocus={() => setDay(i)} aria-pressed={i === day} className={`min-h-[50px] lg:min-h-[72px] text-[28px] lg:text-[46px] leading-none font-medium tracking-[-0.04em] transition-opacity ${i === day ? "" : "opacity-65"}`}>{d.day}</button>)}
        </div>
      </div>

      <div className="flex flex-col justify-center px-5 sm:px-8 lg:px-12 xl:px-20 py-10 lg:py-16">
        <h2 className="text-[13vw] sm:text-[64px] lg:text-[min(7vw,104px)] leading-[0.9] font-medium tracking-[-0.055em]">{title}</h2>
        <p className="mt-5 lg:mt-7 max-w-[34em] text-lg lg:text-[21px] leading-snug">{text}</p>
        <p aria-live="polite" className="mt-3.5 mb-6 lg:mb-8 text-[17px] text-varkaya-text-light">{WEEK[day].day}: {WEEK[day].wear}.</p>
        {status === "sent" ? (
          <div role="status">
            <p className="text-lg mb-4">We are sending the plan to {email.trim()}. You can also open it now.</p>
            <div className="flex flex-wrap gap-2.5"><Link href="/outfit-plan" className="btn-primary">Open the plan</Link><Link href="/size-guide" className="btn-outline">Get my size</Link></div>
          </div>
        ) : (
          <form onSubmit={submit} className="max-w-[592px]">
            <div className="flex flex-col sm:flex-row gap-2">
              <input type="email" required maxLength={254} autoComplete="email" aria-label="Email address" placeholder="Your email address" value={email} onChange={(e) => setEmail(e.target.value)} className="field flex-1 min-w-0 min-h-[60px]" />
              <button type="submit" disabled={status === "sending"} className="btn-primary min-h-[60px] px-7">{status === "sending" ? "Sending…" : button}</button>
            </div>
            <label className="grid grid-cols-[24px_1fr] gap-3 mt-4 leading-snug"><input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} className="w-[22px] h-[22px] accent-varkaya-primary" /><span>Also write to me when new pieces arrive. <Link href="/privacy" className="underline underline-offset-4">How we use your email</Link></span></label>
            {error && <p role="alert" className="mt-3 text-red-700">{error}</p>}
          </form>
        )}
      </div>
    </section>
  );
}
