import { Gem, Package, RotateCcw, Ruler, Search, ShieldCheck, Shirt, Sparkles, Truck, Wand2 } from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";
import { DesignerAvatar } from "@/components/designer-avatar";
import { HeroCarousel, Slide } from "@/components/hero-carousel";
import { NewsletterForm } from "@/components/newsletter-form";
import { ProductGrid } from "@/components/product-grid";
import { RichText } from "@/components/rich-text";
import { fetchContent, fetchProducts, orElse } from "@/lib/api";
import { formatPrice, imageUrl, safeHref } from "@/lib/format";
import { Section, SectionConfig, sectionConfig } from "@/lib/section-config";
import { getAiSettings, getShipping, getSite } from "@/lib/site";
import type { Collection, Designer, ProductPage } from "@/lib/types";

const wrap = "max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16";

function Heading({ title, subtitle, href, linkText = "View all" }: { title: string; subtitle?: string; href?: string; linkText?: string }) {
  return (
    <div className={`mb-8 sm:mb-10 ${href ? "flex items-end justify-between gap-4" : "text-center"}`}>
      <div>
        <h2 className="font-heading text-3xl sm:text-4xl font-light">{title}</h2>
        {subtitle && <p className={`text-sm text-varkaya-text-light mt-2 max-w-lg ${href ? "" : "mx-auto"}`}>{subtitle}</p>}
      </div>
      {href && <Link href={href} className="text-sm text-varkaya-primary font-medium hover:underline whitespace-nowrap">{linkText}</Link>}
    </div>
  );
}

/** Every section is chosen, ordered and worded in the admin panel under Homepage. */
const SECTIONS: Record<string, (props: { config: SectionConfig }) => Promise<ReactNode>> = {
  async hero_carousel({ config }) {
    const slides = await orElse(fetchContent<Slide[]>("/carousel"), []);
    if (slides.length === 0) return null;
    const interval = config.number("interval", 5000, 1, 60_000);
    // Accepts seconds as well as milliseconds.
    return <HeroCarousel slides={slides} autoplay={config.flag("autoplay", true)} interval={Math.max(interval < 100 ? interval * 1000 : interval, 2000)} showDots={config.flag("showDots", true)} />;
  },

  async brand_features({ config }) {
    const { freeAbove } = await getShipping();
    const icons = [Truck, Sparkles, Ruler, RotateCcw];
    const items = config.items([
      { title: freeAbove !== null ? "Free shipping" : "Delivery across Pakistan", text: freeAbove ? `On orders over ${formatPrice(freeAbove)}` : "" },
      { title: "AI virtual try-on", text: "See it on you first" },
      { title: "Custom sizing", text: "Made to your measurements" },
      { title: "Easy returns", text: "7-day return policy" },
    ]);
    const title = config.text("title");
    return (
      <section className={wrap}>
        {title && <Heading title={title} subtitle={config.text("subtitle")} />}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
          {items.map((item, i) => {
            const Icon = icons[i % icons.length];
            return (
              <div key={i} className="text-center">
                <Icon size={26} strokeWidth={1.25} className="mx-auto mb-3 text-varkaya-primary" />
                <h3 className="text-sm font-semibold">{item.title}</h3>
                {item.text && <p className="text-xs text-varkaya-text-light mt-1">{item.text}</p>}
              </div>
            );
          })}
        </div>
      </section>
    );
  },

  async ai_tryon_banner({ config }) {
    if (!(await getAiSettings()).tryOnEnabled) return null;
    return (
      <section className="bg-varkaya-dark">
        <div className="max-w-3xl mx-auto px-4 sm:px-8 py-12 sm:py-16 flex flex-col sm:flex-row items-center gap-8 text-center sm:text-left">
          <Shirt size={72} strokeWidth={0.75} className="text-varkaya-cream flex-shrink-0" />
          <div>
            <h2 className="font-heading text-3xl sm:text-4xl font-light text-varkaya-cream mb-3">{config.text("heading", "See it on you before you buy")}</h2>
            <p className="text-sm text-white/75 mb-6">{config.text("description", "Upload your photo on a product page and see how the outfit could look on you.")}</p>
            <Link href={safeHref(config.text("ctaLink"), "/products?tryon=true")} className="btn-primary">{config.text(["ctaText", "cta"], "Browse and try on")}</Link>
          </div>
        </div>
      </section>
    );
  },

  trending_products: ({ config }) => productSection(config, "Trending now", "trending=true", "/products?sort=trending"),
  featured_products: ({ config }) => productSection(config, "Featured", "featured=true", "/products?featured=true"),

  async collections_grid({ config }) {
    const all = await orElse(fetchContent<Collection[]>("/collections"), []);
    const collections = all.filter((c) => c.featured || !config.flag("showFeaturedOnly", true)).slice(0, config.number("maxDisplay", 6, 1, 24));
    if (collections.length === 0) return null;
    return (
      <section className={wrap}>
        <Heading title={config.text("title", "Shop by collection")} subtitle={config.text("subtitle")} />
        <div className="flex flex-wrap justify-center gap-6 sm:gap-10">
          {collections.map((c) => (
            <Link key={c.id} href={`/collections/${c.slug}`} className="group text-center w-28 sm:w-32">
              <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-full overflow-hidden mb-3 bg-varkaya-primary/10 flex items-center justify-center">
                {c.imageUrl ? <img src={imageUrl(c.imageUrl, 300)} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" /> : <span aria-hidden="true" className="font-heading text-4xl text-varkaya-primary/60">{c.name[0]}</span>}
              </div>
              <div className="text-sm group-hover:text-varkaya-primary transition-colors">{c.name}</div>
            </Link>
          ))}
        </div>
      </section>
    );
  },

  async ai_features({ config }) {
    const icons = [Shirt, Search, Wand2];
    const items = config.items([
      { title: "Virtual try-on", text: "Upload a photo and see the outfit on you before you order." },
      { title: "Smart search", text: "Search the way you speak, such as “maroon kurta under 9000”." },
      { title: "Style match", text: "Every product page suggests pieces that go with it." },
    ]);
    return (
      <section className={wrap}>
        <Heading title={config.text("heading", "Smarter shopping")} subtitle={config.text("description")} />
        <IconRow items={items} icons={icons} />
      </section>
    );
  },

  async why_us({ config }) {
    const { brandName } = await getSite();
    const items = config.items([
      { title: "Designer pieces", text: "Created by emerging Pakistani fashion designers." },
      { title: "Custom sizing", text: "Order any piece in your own measurements." },
      { title: "Pay your way", text: "Cash on delivery, JazzCash or EasyPaisa." },
    ]);
    return (
      <section className={wrap}>
        <Heading title={config.text("title", `Why choose ${brandName}?`)} subtitle={config.text("subtitle")} />
        <IconRow items={items} icons={[Gem, Ruler, ShieldCheck, Package]} />
      </section>
    );
  },

  async promo_banner({ config }) {
    const code = config.text("code");
    // A code that has ended or was never created must not be advertised.
    if (code && !(await orElse(fetchContent(`/promotions/${encodeURIComponent(code)}`), null))) return null;
    const heading = config.text("heading");
    if (!heading) return null;
    return (
      <section className="bg-varkaya-primary text-center px-4 py-12 sm:py-16">
        <h2 className="font-heading text-3xl sm:text-4xl font-light text-white mb-3">{heading}</h2>
        {config.text("description") && <p className="text-sm text-white/85 mb-4 max-w-md mx-auto">{config.text("description")}</p>}
        {code && <p className="text-sm text-white mb-6">Use code <strong className="font-mono bg-white/20 px-2 py-1 rounded">{code.toUpperCase()}</strong> at checkout</p>}
        <Link href={safeHref(config.text("ctaLink"), "/products")} className="inline-block px-8 py-3.5 bg-white text-varkaya-primary text-xs tracking-[0.1em] uppercase font-semibold hover:bg-white/90">{config.text("ctaText", "Shop now")}</Link>
      </section>
    );
  },

  async designer_spotlight({ config }) {
    const all = await orElse(fetchContent<Designer[]>("/designers"), []);
    const designers = all.sort((a, b) => b._count.products - a._count.products).slice(0, config.number("maxDisplay", 4, 1, 12));
    if (designers.length === 0) return null;
    return (
      <section className={wrap}>
        <Heading title={config.text("title", "Meet our designers")} subtitle={config.text("subtitle", "Discover pieces created by Pakistan's emerging fashion designers.")} />
        <div className="flex flex-wrap justify-center gap-8 sm:gap-12 mb-8">
          {designers.map((d) => (
            <Link key={d.id} href={`/designers/${d.slug}`} className="group text-center w-32">
              <DesignerAvatar designer={d} className="w-28 h-28 mx-auto mb-3" />
              <div className="text-sm font-medium group-hover:text-varkaya-primary">{d.name}</div>
              {d.university && <div className="text-xs text-varkaya-text-light mt-0.5">{d.university}</div>}
            </Link>
          ))}
        </div>
        <div className="text-center"><Link href="/designers" className="btn-outline">All designers</Link></div>
      </section>
    );
  },

  async text_block({ config }) {
    const content = config.text("content");
    const heading = config.text("heading");
    const image = imageUrl(config.text("imageUrl"), 1000);
    if (!content && !heading && !image) return null;
    return (
      <section className={`${wrap} grid gap-8 items-center ${image ? "md:grid-cols-2" : ""}`}>
        {image && <img src={image} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover" />}
        <div className={image ? "" : "max-w-3xl mx-auto w-full"}>
          {heading && <h2 className="font-heading text-3xl sm:text-4xl font-light mb-4">{heading}</h2>}
          {content && <RichText>{content}</RichText>}
          {config.text("ctaText") && <Link href={safeHref(config.text("ctaLink"), "/products")} className="btn-primary mt-6">{config.text("ctaText")}</Link>}
        </div>
      </section>
    );
  },

  async newsletter({ config }) {
    return (
      <section className="bg-varkaya-dark px-4 py-12 sm:py-16 text-center">
        <h2 className="font-heading text-3xl font-light mb-3 text-varkaya-cream">{config.text("heading", "Stay in the loop")}</h2>
        <p className="text-sm text-white/75 mb-6 max-w-lg mx-auto">{config.text(["description", "subtitle"], "Hear about new collections and offers.")}</p>
        <NewsletterForm placeholder={config.text("placeholder", "Your email address")} buttonText={config.text("buttonText", "Subscribe")} />
      </section>
    );
  },
};

function IconRow({ items, icons }: { items: { title: string; text: string }[]; icons: (typeof Gem)[] }) {
  return (
    <div className="grid sm:grid-cols-3 gap-8 sm:gap-10">
      {items.map((item, i) => {
        const Icon = icons[i % icons.length];
        return (
          <div key={i} className="text-center">
            <Icon size={30} strokeWidth={1.25} className="mx-auto mb-4 text-varkaya-primary" />
            <h3 className="font-semibold mb-2">{item.title}</h3>
            <p className="text-sm text-varkaya-text-light leading-relaxed max-w-xs mx-auto">{item.text}</p>
          </div>
        );
      })}
    </div>
  );
}

async function productSection(config: SectionConfig, title: string, filter: string, href: string) {
  const count = config.number("count", 4, 1, 24);
  const { products } = await orElse(fetchProducts<ProductPage>(`?${filter}&limit=${count}`), { products: [], total: 0, page: 1, pages: 0 });
  if (products.length === 0) return null;
  return (
    <section className={wrap}>
      <Heading title={config.text("title", title)} subtitle={config.text("subtitle")} href={href} />
      <ProductGrid products={products} />
    </section>
  );
}

export default async function HomePage() {
  const [sections, { brandName, tagline, logoUrl }] = await Promise.all([orElse(fetchContent<Section[]>("/sections/homepage"), []), getSite()]);
  const blocks = await Promise.all(
    sections.map(async (section) => ({ id: section.id, type: section.type, block: Object.hasOwn(SECTIONS, section.type) ? await SECTIONS[section.type]({ config: sectionConfig(section.config) }) : null }))
  );
  const shown = blocks.filter((b) => b.block);

  return (
    <>
      {!shown.some((b) => b.type === "hero_carousel") && <h1 className="sr-only">{brandName}{tagline && ` — ${tagline}`}</h1>}
      {shown.map((b) => <div key={b.id}>{b.block}</div>)}
      {shown.length === 0 && (
        <div className="text-center px-4 py-24">
          <img src={imageUrl(logoUrl)} alt={brandName} className="h-10 w-auto max-w-full object-contain mx-auto mb-8" />
          <Link href="/products" className="btn-primary">Shop all products</Link>
        </div>
      )}
    </>
  );
}
