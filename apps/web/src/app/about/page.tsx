import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About Varkaya — Pakistan's AI-Powered Women's Formal Fashion Brand",
  description: "Varkaya is Pakistan's first AI-powered women's formal fashion brand. Luxury pant suits, blazers & office wear with virtual try-on and custom tailoring from Lahore.",
  keywords: ["about Varkaya", "Pakistani fashion brand", "women formal wear brand", "AI fashion Pakistan", "luxury fashion Lahore"],
};

export default function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="text-center mb-10 sm:mb-14">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">Our Story</div>
        <h1 className="font-heading text-3xl sm:text-5xl font-light mb-4">About Varkaya</h1>
        <p className="text-sm sm:text-base text-varkaya-text-light max-w-2xl mx-auto leading-relaxed">
          Where tradition meets innovation. Where emerging designers meet the world.
        </p>
      </div>

      <div className="space-y-10 sm:space-y-14 text-sm sm:text-base text-varkaya-text leading-relaxed">
        <section>
          <h2 className="font-heading text-xl sm:text-2xl font-light mb-4">Our Mission</h2>
          <p>
            Varkaya is a Pakistani fashion marketplace built to empower student designers and bring their creations to a wider audience. We believe the next generation of Pakistani fashion talent deserves a platform that matches their ambition — one that combines cutting-edge technology with the richness of our textile heritage.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-xl sm:text-2xl font-light mb-4">AI-Powered Shopping</h2>
          <p>
            We&apos;re pioneering the use of AI in Pakistani fashion retail. Our Virtual Try-On feature lets you upload a photo and see how any outfit looks on you before purchasing — reducing returns and increasing confidence in your choices. Our smart search understands natural language, so you can search for &ldquo;red formal dress under 5000&rdquo; and find exactly what you need.
          </p>
        </section>

        <section>
          <h2 className="font-heading text-xl sm:text-2xl font-light mb-4">Supporting Student Designers</h2>
          <p className="mb-4">
            Every designer on Varkaya is a student or recent graduate from Pakistan&apos;s leading design institutions. We provide them with a professional storefront, logistics support, and access to customers across Pakistan — so they can focus on what they do best: creating beautiful fashion.
          </p>
          <Link href="/designers" className="inline-block text-xs tracking-[0.1em] uppercase text-varkaya-primary font-semibold hover:underline">
            Meet Our Designers &rarr;
          </Link>
        </section>

        <section>
          <h2 className="font-heading text-xl sm:text-2xl font-light mb-4">Custom Sizing</h2>
          <p>
            We understand that one size does not fit all. Every garment on Varkaya can be ordered in custom measurements — bust, waist, hips, shoulder, length, and sleeves — tailored to your exact specifications. It takes a few extra days, but the fit is worth it.
          </p>
        </section>

        <section className="bg-varkaya-green/5 -mx-4 sm:-mx-8 px-4 sm:px-8 py-8 sm:py-10">
          <div className="grid grid-cols-3 gap-4 sm:gap-8 text-center max-w-md mx-auto">
            <div>
              <div className="text-2xl sm:text-3xl font-heading font-semibold text-varkaya-primary">12+</div>
              <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-1">Designers</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-heading font-semibold text-varkaya-primary">80+</div>
              <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-1">Products</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-heading font-semibold text-varkaya-primary">100%</div>
              <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-1">Satisfaction</div>
            </div>
          </div>
        </section>

        <section className="text-center">
          <h2 className="font-heading text-xl sm:text-2xl font-light mb-4">Ready to Explore?</h2>
          <p className="mb-6 text-varkaya-text-light">Discover curated Pakistani fashion from emerging designers, with AI-powered features to help you find your perfect look.</p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Link href="/products" className="px-8 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 transition-opacity">
              Shop Now
            </Link>
            <Link href="/contact" className="px-8 py-3.5 border border-varkaya-primary text-varkaya-primary text-xs tracking-[0.1em] uppercase font-semibold hover:bg-varkaya-primary hover:text-white transition-colors">
              Contact Us
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
