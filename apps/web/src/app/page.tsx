import { fetchContent, fetchProducts } from "@/lib/api";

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
}

export default async function HomePage() {
  let sections: Section[] = [];
  let slides: Slide[] = [];
  let collections: Collection[] = [];
  let trendingProducts: Product[] = [];

  try {
    [sections, slides, collections] = await Promise.all([
      fetchContent<Section[]>("/sections/homepage"),
      fetchContent<Slide[]>("/carousel"),
      fetchContent<Collection[]>("/collections"),
    ]);
    const result = await fetchProducts<{ products: Product[] }>("?sort=newest&limit=4");
    trendingProducts = result.products;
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
    </div>
  );
}

function HeroCarousel({ slides }: { slides: Slide[] }) {
  const slide = slides[0];
  if (!slide) return null;
  return (
    <section className="relative h-[400px] sm:h-[500px] lg:h-[600px] flex items-center overflow-hidden">
      <img src={slide.imageUrl} alt="" className="absolute inset-0 w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-varkaya-dark/80 via-varkaya-dark/60 to-transparent" />
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-8 text-center w-full">
        <h1 className="font-heading text-3xl sm:text-5xl lg:text-6xl font-light mb-4 text-varkaya-cream drop-shadow-lg">{slide.title}</h1>
        {slide.subtitle && <p className="text-lg text-white/70 mb-8 max-w-lg mx-auto drop-shadow">{slide.subtitle}</p>}
        {slide.ctaText && (
          <a
            href={slide.ctaLink || "/products"}
            className="inline-block px-8 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 transition-opacity"
          >
            {slide.ctaText}
          </a>
        )}
      </div>
    </section>
  );
}

function BrandFeatures({ config }: { config: Record<string, unknown> }) {
  const items = (config.items as string[]) || ["Free Shipping", "AI Try-On", "Student Designers", "Easy Returns"];
  const icons = ["🚚", "✦", "🎓", "↺"];
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-12">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 sm:gap-6">
        {items.map((item, i) => (
          <div key={i} className="text-center py-6 border border-varkaya-primary/6">
            <div className="text-2xl mb-2">{icons[i] || "·"}</div>
            <div className="text-xs tracking-wider uppercase font-medium">{item}</div>
          </div>
        ))}
      </div>
    </section>
  );
}

function AiTryOnBanner({ config }: { config: Record<string, unknown> }) {
  const heading = (config.heading as string) || "See It On You Before You Buy";
  const cta = (config.cta as string) || "Try Now";
  return (
    <section className="mx-4 sm:mx-8 my-8 sm:my-12 py-12 sm:py-16 bg-gradient-to-r from-varkaya-dark to-[#3A1E24] text-center relative overflow-hidden">
      <div className="relative z-10">
        <div className="text-[10px] tracking-[0.2em] uppercase text-white/50 mb-3">AI-Powered</div>
        <h2 className="font-heading text-2xl sm:text-4xl font-light text-varkaya-cream mb-4 px-4">{heading}</h2>
        <p className="text-xs sm:text-sm text-white/50 mb-6 sm:mb-8 max-w-md mx-auto px-4">Upload your photo and see how any outfit looks on you. Powered by advanced AI technology.</p>
        <a
          href="/products"
          className="inline-block px-8 py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold"
        >
          {cta}
        </a>
      </div>
    </section>
  );
}

function TrendingProducts({ products }: { products: Product[] }) {
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="text-center mb-8 sm:mb-10">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">What&apos;s Hot</div>
        <h2 className="font-heading text-2xl sm:text-4xl font-light">Trending Now</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-6">
        {products.map((product) => (
          <a key={product.id} href={`/products/${product.slug}`} className="group">
            <div className="relative aspect-[3/4] bg-gray-100 mb-4 overflow-hidden">
              {product.images[0] && <img src={product.images[0].url} alt={product.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
              {product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price) && (
                <span className="absolute top-3 left-3 px-2 py-0.5 bg-varkaya-green text-white text-[10px] font-medium">
                  {Math.round(((Number(product.compareAtPrice) - Number(product.price)) / Number(product.compareAtPrice)) * 100)}% OFF
                </span>
              )}
            </div>
            <div className="text-sm font-medium">{product.name}</div>
            {product.designer && <div className="text-xs text-varkaya-text-light mt-0.5">by {product.designer.name}</div>}
            <div className="mt-1.5">
              <span className="text-sm font-semibold">Rs. {Number(product.price).toLocaleString()}</span>
              {product.compareAtPrice && (
                <span className="text-xs text-varkaya-text-light line-through ml-2">
                  Rs. {Number(product.compareAtPrice).toLocaleString()}
                </span>
              )}
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

function CollectionsGrid({ collections }: { collections: Collection[] }) {
  const featured = collections.filter((c) => c.featured !== false).slice(0, 5);
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16">
      <div className="text-center mb-8 sm:mb-10">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-primary mb-2">Curated For You</div>
        <h2 className="font-heading text-2xl sm:text-4xl font-light">Shop by Collection</h2>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
        {featured.map((col) => (
          <a key={col.id} href={`/collections/${col.slug}`} className="group text-center">
            <div
              className="aspect-square bg-gray-100 mb-3 bg-cover bg-center group-hover:opacity-90 transition-opacity"
              style={{ backgroundImage: col.imageUrl ? `url(${col.imageUrl})` : undefined }}
            />
            <div className="text-xs tracking-wider uppercase font-medium">{col.name}</div>
          </a>
        ))}
      </div>
    </section>
  );
}

function DesignerSpotlight({ config }: { config: Record<string, unknown> }) {
  const stats = (config.stats as Record<string, string>) || {};
  return (
    <section className="bg-varkaya-green/5 py-10 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-8 text-center">
        <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-green mb-2">Empowering Talent</div>
        <h2 className="font-heading text-2xl sm:text-4xl font-light mb-8 sm:mb-10">Student Designer Spotlight</h2>
        <div className="grid grid-cols-3 gap-4 sm:gap-8 max-w-lg mx-auto">
          <div>
            <div className="text-xl sm:text-3xl font-heading font-semibold text-varkaya-primary">{stats.designers || "12+"}</div>
            <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-1">Designers</div>
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-heading font-semibold text-varkaya-primary">{stats.products || "80+"}</div>
            <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-1">Products</div>
          </div>
          <div>
            <div className="text-xl sm:text-3xl font-heading font-semibold text-varkaya-primary">{stats.satisfaction || "100%"}</div>
            <div className="text-[10px] sm:text-xs text-varkaya-text-light mt-1">Satisfaction</div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Newsletter({ config }: { config: Record<string, unknown> }) {
  const heading = (config.heading as string) || "Stay in the Loop";
  const subtitle = (config.subtitle as string) || "Get updates on new collections and AI features";
  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16 text-center">
      <h2 className="font-heading text-2xl sm:text-3xl font-light mb-3">{heading}</h2>
      <p className="text-sm text-varkaya-text-light mb-6">{subtitle}</p>
      <form className="flex max-w-md mx-auto gap-0">
        <input
          type="email"
          placeholder="Your email address"
          className="flex-1 px-4 py-3 border border-varkaya-primary/10 text-sm focus:outline-none focus:border-varkaya-primary"
        />
        <button
          type="submit"
          className="px-6 py-3 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.08em] uppercase font-semibold"
        >
          Subscribe
        </button>
      </form>
    </section>
  );
}
