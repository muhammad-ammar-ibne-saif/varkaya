"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { imageUrl, safeHref } from "@/lib/format";
import { GarmentArt } from "./garment-art";

export interface Slide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string | null;
  ctaText: string | null;
  ctaLink: string | null;
}

export function HeroCarousel({ slides, autoplay, interval, showDots, second }: { slides: Slide[]; autoplay: boolean; interval: number; showDots: boolean; second: { text: string; link: string } }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(autoplay);
  const [hovered, setHovered] = useState(false);
  const many = slides.length > 1;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
  }, []);

  useEffect(() => {
    if (!playing || hovered || !many) return;
    const timer = setInterval(() => setIndex((i) => (i + 1) % slides.length), interval);
    return () => clearInterval(timer);
  }, [playing, hovered, many, slides.length, interval]);

  if (slides.length === 0) return null;
  const go = (step: number) => setIndex((i) => (i + step + slides.length) % slides.length);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Highlights"
      className="relative h-[78svh] min-h-[460px] max-h-[820px] overflow-hidden bg-varkaya-dark"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {slides.map((slide, i) => {
        const Heading = i === 0 ? "h1" : "h2";
        // This plain background holds the place of a campaign photograph. Photographs need a shade to keep the text readable.
        const drawing = slide.imageUrl === "/images/hero.svg";
        // "#light" at the end of the address marks a bright picture, which needs dark text instead.
        const light = drawing || slide.imageUrl.endsWith("#light");
        return (
          <div key={slide.id} inert={i !== index} className={`absolute inset-0 transition-opacity duration-700 ${light ? "bg-varkaya-cream" : ""} ${i === index ? "opacity-100" : "opacity-0"}`}>
            <img src={imageUrl(slide.imageUrl, 2000)} alt="" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} className={`absolute inset-x-0 top-0 w-full object-cover ${light && !drawing ? "h-[56%] sm:h-full" : "h-full"}`} />
            {drawing && (
              <div className="absolute inset-x-0 top-5 h-[40%] sm:inset-y-0 sm:h-auto sm:left-1/2 sm:right-[6%] flex items-center justify-center gap-4 sm:gap-8 text-varkaya-dark/80">
                <GarmentArt name="shirt" className="h-full sm:h-[62%] min-w-0" /><GarmentArt name="wide" className="h-full sm:h-[78%] min-w-0" />
              </div>
            )}
            {light && !drawing && <div className="absolute inset-0 hidden sm:block bg-gradient-to-r from-varkaya-cream/80 via-varkaya-cream/20 to-transparent" />}
            {!light && <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent sm:bg-gradient-to-r sm:from-black/55 sm:via-black/20" />}
            <div className={`relative h-full max-w-7xl mx-auto px-6 sm:px-14 pb-20 sm:pb-0 flex flex-col justify-end sm:justify-center items-start ${light ? "text-varkaya-dark" : "text-white"}`}>
              <Heading className="font-heading text-5xl sm:text-6xl lg:text-7xl font-normal mb-4 leading-[1.02] max-w-xl sm:max-w-[46%] lg:max-w-xl text-balance">{slide.title}</Heading>
              {slide.subtitle && <p className="text-base sm:text-lg opacity-90 mb-8 max-w-sm sm:max-w-[38%] lg:max-w-sm">{slide.subtitle}</p>}
              <div className="flex flex-wrap items-center gap-x-8 gap-y-4 sm:flex-col sm:items-start lg:flex-row lg:items-center">
                <Link href={safeHref(slide.ctaLink, "/products")} className={light ? "btn-primary" : "btn-primary !bg-white !text-varkaya-dark"}>{slide.ctaText || "Shop the collection"}</Link>
                {second.text && <Link href={second.link} className={`text-link ${light ? "" : "!text-white !border-white/60"}`}>{second.text}</Link>}
              </div>
            </div>
          </div>
        );
      })}

      {many && (
        <>
          <button onClick={() => go(-1)} aria-label="Previous slide" className="absolute left-2 bottom-2 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center z-10"><ChevronLeft size={20} /></button>
          <button onClick={() => go(1)} aria-label="Next slide" className="absolute right-2 bottom-2 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2 w-10 h-10 rounded-full bg-black/35 hover:bg-black/60 text-white flex items-center justify-center z-10"><ChevronRight size={20} /></button>
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center rounded-full bg-black/35">
            {showDots && slides.map((slide, i) => (
              <button key={slide.id} onClick={() => setIndex(i)} aria-label={`Slide ${i + 1}`} aria-current={i === index} className="p-3"><span className={`block h-2 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-2 bg-white/50"}`} /></button>
            ))}
            {autoplay && <button onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause slides" : "Play slides"} className="p-3 text-white/80 hover:text-white">{playing ? <Pause size={14} /> : <Play size={14} />}</button>}
          </div>
        </>
      )}
    </section>
  );
}
