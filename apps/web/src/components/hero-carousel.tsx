"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { imageUrl, safeHref } from "@/lib/format";

export interface Slide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string | null;
  ctaText: string | null;
  ctaLink: string | null;
}

export function HeroCarousel({ slides, autoplay, interval, showDots }: { slides: Slide[]; autoplay: boolean; interval: number; showDots: boolean }) {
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
      className="relative h-[440px] sm:h-[520px] lg:h-[620px] overflow-hidden bg-varkaya-dark"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {slides.map((slide, i) => {
        const Heading = i === 0 ? "h1" : "h2";
        return (
          <div key={slide.id} inert={i !== index} className={`absolute inset-0 transition-opacity duration-700 ${i === index ? "opacity-100" : "opacity-0"}`}>
            <img src={imageUrl(slide.imageUrl, 2000)} alt="" loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"} className="absolute inset-0 w-full h-full object-cover" />
            <div className="absolute inset-0 bg-black/50" />
            <div className="relative h-full max-w-4xl mx-auto px-14 flex flex-col items-center justify-center text-center">
              <Heading className="font-heading text-4xl sm:text-5xl lg:text-6xl font-light mb-4 text-white leading-tight">{slide.title}</Heading>
              {slide.subtitle && <p className="text-base sm:text-lg text-white/85 mb-8 max-w-lg">{slide.subtitle}</p>}
              <Link href={safeHref(slide.ctaLink, "/products")} className="btn-primary">{slide.ctaText || "Shop now"}</Link>
            </div>
          </div>
        );
      })}

      {many && (
        <>
          <button onClick={() => go(-1)} aria-label="Previous slide" className="absolute left-2 sm:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center"><ChevronLeft size={20} /></button>
          <button onClick={() => go(1)} aria-label="Next slide" className="absolute right-2 sm:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center"><ChevronRight size={20} /></button>
          <div className="absolute bottom-3 inset-x-0 flex justify-center items-center">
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
