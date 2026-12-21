import { fetchContent, fetchProducts } from "@/lib/api";
import { ProductGrid } from "@/components/product-grid";

interface Section {
  id: string;
  type: string;
  order: number;
  visible: boolean;
  config: Record<string, unknown>;
}

interface Slide {
  id: string;
  imageUrl: string;
  title: string;
  subtitle: string | null;
  ctaText: string | null;
  ctaLink: string | null;
  active: boolean;
}

interface Collection {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
  featured?: boolean;
}

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  images: { url: string }[];
  designer: { name: string } | null;
  aiTryOnEnabled?: boolean;
  variants?: { color: string | null; colorHex: string | null }[];
}

export default async function HomePage() {
  let sections: Section[] = [];
  let slides: Slide[] = [];
  let collections: Collection[] = [];
  let trendingProducts: Product[] = [];
  let featuredProducts: Product[] = [];

  try {
    [sections, slides, collections] = await Promise.all([
      fetchContent<Section[]>("/sections/homepage"),
      fetchContent<Slide[]>("/carousel"),
      fetchContent<Collection[]>("/collections"),
    ]);
    const [trending, featured] = await Promise.all([
      fetchProducts<{ products: Product[] }>("?sort=newest&limit=4"),
      fetchProducts<{ products: Product[] }>("?sort=popular&limit=4"),
    ]);
    trendingProducts = trending.products;
    featuredProducts = featured.products;
  } catch (err) {
    console.error("Homepage fetch failed:", err);
  }

  const visibleSections = sections.filter((s) => s.visible).sort((a, b) => a.order - b.order);
  const activeSlides = slides.filter((s) => s.active);

  return (
    <div>
      {visibleSections.map((section) => {
        switch (section.type) {
          case "hero_carousel":
            return <HeroCarousel key={section.id} slides={activeSlides} />;
          case "brand_features":
            return <BrandFeatures key={section.id} config={section.config} />;
          case "ai_tryon_banner":
            return <AiTryOnBanner key={section.id} config={section.config} />;
          case "trending_products":
            return <TrendingProducts key={section.id} products={trendingProducts} />;
          case "collections_grid":
            return <CollectionsGrid key={section.id} collections={collections} />;
          case "designer_spotlight":
            return <DesignerSpotlight key={section.id} config={section.config} />;
          case "newsletter":
            return <Newsletter key={section.id} config={section.config} />;
          default:
            return null;
        }
      })}

      {/* Extra sections not in CMS */}
      <FeaturedProducts products={featuredProducts} />
      <SaleBanner />
      <WhyVarkaya />
    </div>
  );
}

function HeroCarousel({ slides }: { slides: Slide[] }) {
  const slide = slides[0];
  if (!slide) return null;
  return (
    <section className="relative h-[420px] sm:h-[520px] lg:h-[620px] flex items-center overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-varkaya-dark via-varkaya-dark/95 to-[#3A1E24]" />
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-20 right-20 w-72 h-72 rounded-full bg-varkaya-primary/30 blur-3xl" />
        <div className="absolute bottom-10 left-10 w-56 h-56 rounded-full bg-varkaya-cream/20 blur-3xl" />
      </div>
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 text-center w-full">
        <div className="inline-block px-4 py-1.5 border border-white/20 rounded-full text-[10px] tracking-[0.2em] uppercase text-white/60 mb-6">
          New Collection 2026
        </div>
        <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-light mb-4 text-varkaya-cream drop-shadow-lg leading-tight">
          {slide.title}
        </h1>
        {slide.subtitle && <p className="text-base sm:text-lg text-white/60 mb-8 max-w-lg mx-auto">{slide.subtitle}</p>}
        <div className="flex gap-4 justify-center">
          <a
            href={slide.ctaLink || "/products"}
            className="inline-block px-8 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:bg-varkaya-primary/90 transition-colors"
          >
            {slide.ctaText || "Shop Now"}
          </a>
          <a
            href="/collections"
            className="inline-block px-8 py-3.5 border border-white/30 text-white text-xs tracking-[0.1em] uppercase font-semibold hover:bg-white/10 transition-colors"
          >
            Explore
          </a>
        </div>
      </div>
    </section>
  );
}

function BrandFeatures({}: { config: Record<string, unknown> }) {
  const features = [
    {
      icon: (
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path d="M4 12h24l-2 14H6L4 12z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
          <path d="M12 12V8a4 4 0 118 0v4" stroke="currentColor" strokeWidth="1.5"/>
          <circle cx="16" cy="20" r="2" fill="currentColor" className="animate-pulse"/>
        </svg>
      ),
      label: "Free Shipping",
      sub: "On orders over Rs. 5,000",
    },
    {
      icon: (
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <rect x="6" y="4" width="20" height="24" rx="3" stroke="currentColor" strokeWidth="1.5"/>
          <circle cx="16" cy="16" r="5" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" className="animate-spin" style={{ animationDuration: "8s" }}/>
          <circle cx="16" cy="16" r="2" fill="currentColor"/>
          <path d="M14 24h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        </svg>
      ),
      label: "AI Virtual Try-On",
      sub: "See it on you first",
    },
    {
      icon: (
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path d="M16 4l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
          <circle cx="16" cy="16" r="3" stroke="currentColor" strokeWidth="1" className="animate-ping" style={{ animationDuration: "3s" }}/>
        </svg>
      ),
      label: "Custom Tailoring",
      sub: "Perfect fit, every time",
    },
    {
      icon: (
        <svg className="w-7 h-7" viewBox="0 0 32 32" fill="none">
          <path d="M6 16a10 10 0 0120 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          <path d="M26 16a10 10 0 01-20 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="3 3"/>
          <path d="M12 14l4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      ),
      label: "Easy Returns",
      sub: "7-day return policy",
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
        {features.map((f, i) => (
          <div key={i} className="text-center py-5 sm:py-7 px-3 rounded-xl bg-gradient-to-b from-white to-varkaya-cream/50 border border-varkaya-primary/5 hover:border-varkaya-primary/15 hover:shadow-lg transition-all duration-300 group">
            <div className="text-varkaya-primary mb-3 flex justify-center group-hover:scale-110 transition-transform duration-300">{f.icon}</div>
            <div className="text-xs tracking-wider uppercase font-semibold mb-1">{f.label}</div>
            <div className="text-[10px] text-gray-400 hidden sm:block">{f.sub}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CollectionsGrid({ collections }: { collections: Collection[] }) {
  const featured = collections.filter((c) => c.featured !== false).slice(0, 6);
  const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="text-center mb-10">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">Curated For You</div>
        <h2 className="font-heading text-2xl sm:text-4xl font-light">Shop by Collection</h2>
      </div>
      <div className="flex flex-wrap justify-center gap-6 sm:gap-10">
        {featured.map((col) => {
          const imgUrl = col.imageUrl
            ? col.imageUrl.startsWith("http") ? col.imageUrl : `${API_URL}${col.imageUrl}`
            : null;
          return (
            <a key={col.id} href={`/collections/${col.slug}`} className="group text-center flex-shrink-0">
              <div className="w-24 h-24 sm:w-28 sm:h-28 lg:w-32 lg:h-32 rounded-full overflow-hidden border-2 border-varkaya-primary/10 group-hover:border-varkaya-primary/40 transition-all duration-300 group-hover:shadow-xl group-hover:scale-105 mx-auto mb-3 bg-gradient-to-br from-gray-100 to-gray-50">
                {imgUrl && (
                  <img src={imgUrl} alt={col.name} className="w-full h-full object-cover" />
                )}
              </div>
              <div className="text-xs tracking-wider uppercase font-medium group-hover:text-varkaya-primary transition-colors">{col.name}</div>
            </a>
          );
        })}
      </div>
    </section>
  );
}

function TrendingProducts({ products }: { products: Product[] }) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="flex items-end justify-between mb-8 sm:mb-10">
        <div>
          <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            Trending Now
          </div>
          <h2 className="font-heading text-2xl sm:text-4xl font-light">What&apos;s Hot</h2>
        </div>
        <a href="/products?sort=newest" className="text-xs text-varkaya-primary font-medium hover:underline hidden sm:block">
          View All &rarr;
        </a>
      </div>
      <ProductGrid products={products} columns="2-4" />
    </section>
  );
}

function FeaturedProducts({ products }: { products: Product[] }) {
  if (!products.length) return null;
  return (
    <section className="bg-gradient-to-b from-white to-varkaya-cream/30 py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        <div className="flex items-end justify-between mb-8 sm:mb-10">
          <div>
            <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">Staff Picks</div>
            <h2 className="font-heading text-2xl sm:text-4xl font-light">Featured Collection</h2>
          </div>
          <a href="/products?sort=popular" className="text-xs text-varkaya-primary font-medium hover:underline hidden sm:block">
            Shop All &rarr;
          </a>
        </div>
        <ProductGrid products={products} columns="2-4" />
      </div>
    </section>
  );
}

function SaleBanner() {
  return (
    <section className="mx-4 sm:mx-8 my-8 sm:my-12 rounded-2xl overflow-hidden relative">
      <div className="bg-gradient-to-r from-varkaya-primary via-[#9B3348] to-[#7B2332] py-12 sm:py-16 px-6 sm:px-12 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute -top-10 -right-10 w-40 h-40 rounded-full bg-white/30 blur-2xl" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 rounded-full bg-white/20 blur-2xl" />
        </div>
        <div className="relative z-10">
          <div className="inline-block px-4 py-1 bg-white/20 rounded-full text-[10px] tracking-[0.2em] uppercase text-white mb-4">
            Limited Time
          </div>
          <h2 className="font-heading text-2xl sm:text-4xl font-light text-white mb-3">
            First Order? Get 15% Off
          </h2>
          <p className="text-sm text-white/70 mb-6 max-w-md mx-auto">
            Use code <span className="font-mono font-bold text-white bg-white/20 px-2 py-0.5 rounded">WELCOME15</span> at checkout
          </p>
          <a
            href="/products"
            className="inline-block px-8 py-3.5 bg-white text-varkaya-primary text-xs tracking-[0.1em] uppercase font-semibold hover:bg-white/90 transition-colors rounded"
          >
            Shop Now
          </a>
        </div>
      </div>
    </section>
  );
}

function AiTryOnBanner({}: { config: Record<string, unknown> }) {
  return (
    <section className="mx-4 sm:mx-8 my-8 sm:my-12 rounded-2xl overflow-hidden">
      <div className="bg-gradient-to-r from-varkaya-dark to-[#3A1E24] py-12 sm:py-16 px-6 sm:px-12 relative overflow-hidden">
        <div className="absolute inset-0 opacity-5">
          <div className="absolute top-0 right-0 w-96 h-96 rounded-full bg-varkaya-primary/50 blur-3xl" />
        </div>
        <div className="relative z-10 max-w-3xl mx-auto flex flex-col sm:flex-row items-center gap-8">
          <div className="flex-shrink-0">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-white/10 flex items-center justify-center">
              <svg className="w-10 h-10 sm:w-12 sm:h-12 text-varkaya-cream" viewBox="0 0 48 48" fill="none">
                <rect x="10" y="6" width="28" height="36" rx="4" stroke="currentColor" strokeWidth="1.5"/>
                <circle cx="24" cy="22" r="8" stroke="currentColor" strokeWidth="1.5" strokeDasharray="4 3" className="animate-spin" style={{ animationDuration: "10s" }}/>
                <path d="M20 34h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                <circle cx="24" cy="22" r="3" fill="currentColor" opacity="0.5"/>
              </svg>
            </div>
          </div>
          <div className="text-center sm:text-left flex-1">
            <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">AI-Powered</div>
            <h2 className="font-heading text-2xl sm:text-3xl font-light text-varkaya-cream mb-3">
              Virtual Try-On
            </h2>
            <p className="text-sm text-white/50 mb-5">
              Upload your photo and see how any outfit looks on you. Available on every product page.
            </p>
            <a
              href="/products"
              className="inline-block px-6 py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:bg-varkaya-primary/90 transition-colors rounded"
            >
              Browse & Try On
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function WhyVarkaya() {
  const reasons = [
    {
      icon: (
        <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.2">
          <path d="M16 4l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" strokeLinejoin="round"/>
        </svg>
      ),
      title: "Premium Quality",
      desc: "Handcrafted by talented student designers using the finest fabrics",
    },
    {
      icon: (
        <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.2">
          <circle cx="16" cy="13" r="5"/>
          <path d="M6 26c0-5.5 4.5-9 10-9s10 3.5 10 9"/>
          <path d="M22 10l3-3M25 10l-3-3" strokeLinecap="round"/>
        </svg>
      ),
      title: "Custom Sizing",
      desc: "Every piece tailored to your exact measurements for the perfect fit",
    },
    {
      icon: (
        <svg className="w-8 h-8" viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.2">
          <rect x="4" y="8" width="24" height="16" rx="2"/>
          <path d="M4 14h24M10 20h4"/>
        </svg>
      ),
      title: "Secure Payment",
      desc: "JazzCash, EasyPaisa, bank transfer or cash on delivery",
    },
  ];

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="text-center mb-10">
        <h2 className="font-heading text-2xl sm:text-3xl font-light">Why Choose Varkaya?</h2>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-10">
        {reasons.map((r, i) => (
          <div key={i} className="text-center group">
            <div className="w-16 h-16 rounded-2xl bg-varkaya-primary/5 flex items-center justify-center mx-auto mb-4 text-varkaya-primary group-hover:bg-varkaya-primary group-hover:text-white transition-all duration-300">
              {r.icon}
            </div>
            <h3 className="text-sm font-semibold tracking-wider uppercase mb-2">{r.title}</h3>
            <p className="text-xs text-gray-400 leading-relaxed max-w-xs mx-auto">{r.desc}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function DesignerSpotlight({ config }: { config: Record<string, unknown> }) {
  const stats = (config.stats as Record<string, string>) || {};
  return (
    <section className="bg-gradient-to-b from-varkaya-cream/30 to-white py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 text-center">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">Empowering Talent</div>
        <h2 className="font-heading text-2xl sm:text-4xl font-light mb-4">Student Designer Spotlight</h2>
        <p className="text-sm text-gray-400 mb-10 max-w-lg mx-auto">
          Discover unique pieces created by Pakistan&apos;s most talented emerging fashion designers.
        </p>
        <div className="grid grid-cols-3 gap-4 sm:gap-8 max-w-lg mx-auto mb-8">
          <div>
            <div className="text-xl sm:text-3xl font-heading font-semibold text-varkaya-primary">{stats.designers || "12+"}</div>
            <div className="text-[10px] sm:text-xs text-gray-400 mt-1">Designers</div>
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-heading font-semibold text-varkaya-primary">{stats.products || "80+"}</div>
            <div className="text-[10px] sm:text-xs text-gray-400 mt-1">Products</div>
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-heading font-semibold text-varkaya-primary">{stats.satisfaction || "100%"}</div>
            <div className="text-[10px] sm:text-xs text-gray-400 mt-1">Satisfaction</div>
          </div>
        </div>
        <a href="/designers" className="inline-block px-6 py-3 border border-varkaya-primary/20 text-xs tracking-[0.1em] uppercase font-semibold text-varkaya-primary hover:bg-varkaya-primary hover:text-white transition-all rounded">
          Meet Our Designers
        </a>
      </div>
    </section>
  );
}

function Newsletter({ config }: { config: Record<string, unknown> }) {
  const heading = (config.heading as string) || "Stay in the Loop";
  const subtitle = (config.subtitle as string) || "Get updates on new collections, exclusive offers & AI features";
  return (
    <section className="bg-varkaya-dark py-10 sm:py-14">
      <div className="max-w-xl mx-auto px-4 sm:px-8 text-center">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-3">Newsletter</div>
        <h2 className="font-heading text-2xl sm:text-3xl font-light mb-3 text-varkaya-cream">{heading}</h2>
        <p className="text-sm text-white/40 mb-6">{subtitle}</p>
        <form className="flex max-w-md mx-auto gap-0 rounded-lg overflow-hidden">
          <input
            type="email"
            placeholder="Your email address"
            className="flex-1 px-4 py-3.5 bg-white/10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:bg-white/15 border border-white/10 border-r-0"
          />
          <button
            type="submit"
            className="px-6 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.08em] uppercase font-semibold hover:bg-varkaya-primary/90 transition-colors"
          >
            Subscribe
          </button>
        </form>
        <p className="text-[10px] text-white/20 mt-3">No spam. Unsubscribe anytime.</p>
      </div>
    </section>
  );
}
