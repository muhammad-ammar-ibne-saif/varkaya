import { Gem, Package, RotateCcw, Ruler, Search, ShieldCheck, Shirt, Sparkles, Truck, Wand2 } from "lucide-react";
import Link from "next/link";
import { ReactNode } from "react";
import { ColourStudio } from "@/components/colour-studio";
import { Garment, GarmentArt } from "@/components/garment-art";
import { HeroCarousel, Slide } from "@/components/hero-carousel";
import { findProduct, HOME_SECTIONS } from "@/components/home/sections";
import { LookPieces } from "@/components/look-card";
import { NewsletterForm } from "@/components/newsletter-form";
import { OutfitRail, RailPiece } from "@/components/outfit-rail";
import { ProductGrid } from "@/components/product-grid";
import { RichText } from "@/components/rich-text";
import { Tape } from "@/components/tape";
import { fetchContent, fetchProducts, orElse, orNull } from "@/lib/api";
import { getCollections, shownCollections } from "@/lib/catalog";
import { formatPrice, imageUrl, safeHref } from "@/lib/format";
import { isComingSoon, type Product } from "@/lib/product";
import { STANDARD_BOTTOMS, STANDARD_LOOKS, STANDARD_SHADES, STANDARD_TOPS, swatch } from "@/lib/standard-looks";
import { list } from "@/lib/product-info";
import { CardItem, Section, SectionConfig, sectionConfig } from "@/lib/section-config";
import { getAiSettings, getShipping, getSite } from "@/lib/site";
import type { Collection, ProductPage, ProductSummary } from "@/lib/types";

const wrap = "max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-16 sm:py-28";

function Heading({ title, subtitle, eyebrow, href, linkText = "View all", align = "center" }: { title: string; subtitle?: string; eyebrow?: string; href?: string; linkText?: string; align?: "left" | "center" }) {
  return (
    <div className={`mb-8 sm:mb-14 ${href ? "flex items-end justify-between gap-4" : align === "center" ? "text-center" : ""}`}>
      <div>
        {eyebrow && <p className="eyebrow mb-3">{eyebrow}</p>}
        <h2 className="font-heading text-4xl sm:text-6xl leading-[1.04] font-normal text-balance">{title}</h2>
        {subtitle && <p className={`text-sm sm:text-base text-varkaya-text-light mt-3 max-w-lg ${href || align === "left" ? "" : "mx-auto"}`}>{subtitle}</p>}
      </div>
      {href && <Link href={href} className="text-link whitespace-nowrap">{linkText}</Link>}
    </div>
  );
}

const TONES = ["bg-[#E1E3E0]", "bg-[#D3D6D3]", "bg-[#E9EBE8]", "bg-[#C9CCCB]", "bg-[#DCDEDB]"];

/** The photograph of a card, or a garment drawing on a plain colour until there is one. */
function CardPicture({ card, art, tone, className }: { card: CardItem; art: Garment[]; tone: number; className: string }) {
  return (
    <div className={`overflow-hidden ${TONES[tone % TONES.length]} ${className}`}>
      {card.image ? <img src={imageUrl(card.image, 900)} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-700" /> : (
        <div className="w-full h-full flex items-center justify-center gap-[6%] p-[9%] text-varkaya-dark/75 group-hover:text-varkaya-dark transition-colors">{art.map((a) => <GarmentArt key={a} name={a} className="h-full min-w-0 flex-1 max-h-72" />)}</div>
      )}
    </div>
  );
}

/** Free pictures from Unsplash until there are photographs of our own. Pictures chosen in the admin panel replace them. */
const photo = (id: string) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=900&q=75`;

const CATEGORY_TILES: { card: Partial<CardItem> & { title: string }; art: Garment[] }[] = [
  { card: { title: "Tops", image: photo("1674384613407-43e021208955"), link: "/products?category=tops" }, art: ["blouse"] },
  { card: { title: "Trousers & skirts", image: photo("1767362828069-3a8c5324be53"), link: "/products?category=bottoms" }, art: ["trouser"] },
  { card: { title: "Shirts & polos", image: photo("1598992616544-87216d4f4a8b"), link: "/products?category=shirts,polos" }, art: ["polo"] },
  { card: { title: "Statement pieces", image: photo("1704775983078-6e9ee94aff4d"), link: "/products?category=draped-blouses,architectural-tops" }, art: ["architectural"] },
  { card: { title: "Tailoring", image: photo("1616715623022-65d18f0042ae"), link: "/products?category=tailoring" }, art: ["blazer"] },
];
const EDITS: { card: Partial<CardItem> & { title: string }; art: Garment[] }[] = [
  { card: { title: "The Everyday Edit", image: photo("1717377247014-88a3197c185f"), text: "Polos, shirts and trousers.", link: "/collections/everyday-edit" }, art: ["polo", "trouser"] },
  { card: { title: "The Statement Edit", image: photo("1704775983313-756dd3ac2569"), text: "Draped blouses and architectural tops.", link: "/collections/statement-edit" }, art: ["blouse", "wide"] },
  { card: { title: "The Tailored Edit", image: photo("1618333452884-5c8d211ed2ad"), text: "Skirts, blazers and custom coats.", link: "/collections/tailored-edit" }, art: ["blazer", "skirt"] },
];
/** Every section is chosen, ordered and worded in the admin panel under Homepage. */
const SECTIONS: Record<string, (props: { config: SectionConfig }) => Promise<ReactNode>> = {
  ...HOME_SECTIONS,

  async hero_carousel({ config }) {
    const slides = await orElse(fetchContent<Slide[]>("/carousel"), []);
    if (slides.length === 0) return null;
    const interval = config.number("interval", 5000, 1, 60_000);
    // Accepts seconds as well as milliseconds.
    return <HeroCarousel slides={slides} autoplay={config.flag("autoplay", true)} interval={Math.max(interval < 100 ? interval * 1000 : interval, 2000)} showDots={config.flag("showDots", true)} second={{ text: config.text("secondText", "Explore Varkaya"), link: safeHref(config.text("secondLink"), "/about") }} />;
  },

  async category_tiles({ config }) {
    const cards = config.cards(CATEGORY_TILES.map((t) => t.card));
    return (
      <section className={wrap}>
        <Heading title={config.text("title", "Shop by category")} subtitle={config.text("subtitle")} />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-5">
          {cards.map((card, i) => (
            <Link key={i} href={safeHref(card.link, "/products")} className={`group block ${i === 0 && cards.length % 2 ? "col-span-2 lg:col-span-1" : ""}`}>
              <CardPicture card={card} art={CATEGORY_TILES[i % CATEGORY_TILES.length].art} tone={i} className={i === 0 && cards.length % 2 ? "aspect-[3/2] lg:aspect-[3/4]" : "aspect-[3/4]"} />
              <h3 className="mt-3 text-sm tracking-wide text-varkaya-dark group-hover:underline underline-offset-4">{card.title}</h3>
              {card.text && <p className="text-xs text-varkaya-text-light mt-1">{card.text}</p>}
            </Link>
          ))}
        </div>
      </section>
    );
  },

  async new_collection({ config }) {
    const count = config.number("count", 4, 1, 12);
    const slug = config.text("collection", "chapter-01");
    const chosen = await orElse(orNull(fetchContent<Collection & { products: ProductSummary[] }>(`/collections/${encodeURIComponent(slug)}`)), null);
    let products = chosen?.products ?? [];
    if (products.length === 0) products = (await orElse(fetchProducts<ProductPage>(`?sort=newest&limit=${count}`), { products: [], total: 0, page: 1, pages: 0 })).products;
    const title = config.text("title", "Beyond the ordinary");
    const text = config.text("subtitle", "A curated collection introducing our approach to contemporary dressing.");
    const eyebrow = config.text("eyebrow", "Chapter 01");
    if (products.length === 0) {
      return (
        <section className="bg-varkaya-dark text-varkaya-cream">
          <div className="max-w-3xl mx-auto px-4 sm:px-8 py-16 sm:py-24 text-center">
            <p className="text-sm opacity-70 mb-4">{eyebrow}</p>
            <h2 className="font-heading text-4xl sm:text-6xl font-normal mb-4 text-balance">{title}</h2>
            <p className="opacity-80 mb-8 max-w-md mx-auto">Our first collection is on its way. Leave your email and be the first to see it.</p>
            <Link href="#newsletter" className="text-link !text-varkaya-cream !border-varkaya-cream/50">Tell me when it arrives</Link>
          </div>
        </section>
      );
    }
    return (
      <section className={wrap}>
        <Heading eyebrow={eyebrow} title={title} subtitle={text} href={chosen?.products.length ? `/collections/${slug}` : "/products?sort=newest"} linkText="See the collection" />
        <ProductGrid products={products.slice(0, count)} />
      </section>
    );
  },

  async wardrobe_edits({ config }) {
    return (
      <section className={wrap}>
        <Heading title={config.text("title", "One wardrobe. Every season.")} subtitle={config.text("subtitle", "From lightweight summer essentials to refined tailoring, discover pieces that move effortlessly between work, everyday life and everything in between.")} />
        <div className="grid md:grid-cols-3 gap-8 sm:gap-6">
          {config.cards(EDITS.map((e) => e.card)).map((card, i) => (
            <Link key={i} href={safeHref(card.link, "/collections")} className="group block">
              <CardPicture card={card} art={EDITS[i % EDITS.length].art} tone={i + 1} className="aspect-[4/5]" />
              <h3 className="font-heading text-2xl sm:text-3xl font-normal mt-5">{card.title}</h3>
              {card.text && <p className="text-sm text-varkaya-text-light mt-1 mb-4">{card.text}</p>}
              <span className="text-link">Discover</span>
            </Link>
          ))}
        </div>
      </section>
    );
  },

  async outfit_rail({ config }) {
    const hang = async (key: string, standard: typeof STANDARD_TOPS): Promise<RailPiece[]> => {
      const pieces = await Promise.all(config.cards(standard, key).slice(0, 6).map(async (card) => ({ colour: card.title, image: imageUrl(card.image, 800) ?? "", product: await findProduct(list(card.products)[0] ?? "") })));
      return pieces.filter((p): p is RailPiece => !!p.product && !!p.image);
    };
    const [tops, bottoms] = await Promise.all([hang("tops", STANDARD_TOPS), hang("bottoms", STANDARD_BOTTOMS)]);
    if (!tops.length || !bottoms.length) return null;
    const wall = imageUrl(config.text("imageUrl"), 2000);
    return <OutfitRail tops={tops} bottoms={bottoms} title={config.text("title", "Made when you order.")} subtitle={config.text("subtitle", "Take a shirt from the left and trousers from the right.")} wall={wall ?? "/images/rail/wall.webp"} phoneWall={wall ?? "/images/rail/wall-phone.webp"} />;
  },

  async shop_the_look({ config }) {
    const looks = await Promise.all(config.cards(STANDARD_LOOKS).slice(0, 8).map(async (card) => {
      const pieces = await Promise.all(list(card.products).slice(0, 5).map(findProduct));
      return { card, pieces: pieces.filter((p): p is Product => !!p) };
    }));
    return (
      <section id="outfits" className={`${wrap} scroll-mt-10`}>
        <Heading align="left" title={config.text("title", "Two outfits to start with")} subtitle={config.text("subtitle")} />
        <div className="grid lg:grid-cols-12 gap-x-8 gap-y-14 items-end">
          {looks.map(({ card, pieces }, i) => {
            // A large and a smaller picture take turns, so the rows do not all look the same.
            const large = i % 4 === 0 || i % 4 === 3;
            return (
              <div key={i} className={large ? "lg:col-span-7" : "lg:col-span-5"}>
                <CardPicture card={card} art={["shirt", "trouser"]} tone={i} className={large ? "aspect-[4/5] lg:aspect-[17/20]" : "aspect-[4/5] lg:aspect-[19/25]"} />
                {card.title && <h3 className="sr-only">{card.title}</h3>}
                {card.text && <p className="mt-4">{card.text}</p>}
                {pieces.length > 0 && <div className="mt-2"><LookPieces pieces={pieces} /></div>}
              </div>
            );
          })}
        </div>
      </section>
    );
  },

  async colour_studio({ config }) {
    const product = await findProduct(config.text("product", "line-shirt"));
    const shades = config.cards(STANDARD_SHADES).filter((c) => c.title && c.image).slice(0, 8);
    if (!product || shades.length === 0) return null;
    return (
      <ColourStudio
        title={config.text("title", product.name)} price={formatPrice(product.price)} wall={imageUrl(config.text("imageUrl"), 2000) ?? "/images/rail/wall.webp"}
        shades={shades.map((s) => ({ name: s.title, image: imageUrl(s.image, 1000)!, swatch: swatch(s.text) }))}
        href={`/products/${product.slug}`} linkText={config.text("ctaText", isComingSoon(product) ? "See the details" : "Choose your size")}
      />
    );
  },

  async made_to_order({ config }) {
    const steps = config.items([
      { title: "Choose", text: "A shirt, trousers, or the two together." },
      { title: "Find your size", text: "Use the measurements, or ask us for help." },
      { title: "We sew it", text: "Your piece is made after you order." },
      { title: "It arrives", text: "Delivered across Pakistan." },
    ]);
    return (
      <section className="py-16 sm:py-28 overflow-hidden">
        <h2 className="font-heading text-4xl sm:text-6xl leading-[1.04] text-balance max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12"><span className="block max-w-[13em]">{config.text("title", "Nothing is sewn until you order it")}</span></h2>
        <div className="my-9 sm:my-16"><Tape /></div>
        <ol className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-7">
          {steps.map((step, i) => (
            <li key={i} className="grid grid-cols-[2.25rem_1fr]">
              <span aria-hidden="true" className="text-xl leading-snug text-varkaya-primary">{i + 1}</span>
              <div><h3 className="text-xl leading-snug font-medium mb-1.5">{step.title}</h3>{step.text && <p className="text-varkaya-text-light max-w-[17em]">{step.text}</p>}</div>
            </li>
          ))}
        </ol>
      </section>
    );
  },

  async brand_story({ config }) {
    const image = imageUrl(config.text("imageUrl", photo("1539533113208-f6df8cc8b543")), 1200);
    const details = config.items([
      { title: "Fabric", text: "Chosen for the season and the way it falls." },
      { title: "Collars and sleeves", text: "Shapes that hold their line through the day." },
      { title: "Waistbands", text: "Finished to sit flat and stay comfortable." },
      { title: "Drape", text: "Volume where it flatters, and nowhere else." },
      { title: "Seams and buttons", text: "Small parts, considered as carefully as the silhouette." },
    ]);
    return (
      <section className={`${wrap} grid lg:grid-cols-2 gap-10 lg:gap-20 items-center`}>
        <div className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-[4/5] overflow-hidden bg-[#D3D6D3] flex items-center justify-center text-varkaya-dark/80">
          {image ? <img src={image} alt="" loading="lazy" className="w-full h-full object-cover" /> : <GarmentArt name="shirt" className="h-[78%]" />}
        </div>
        <div>
          <h2 className="font-heading text-4xl sm:text-5xl font-normal mb-5 text-balance">{config.text("heading", "Beyond the basics.")}</h2>
          <p className="text-varkaya-text leading-relaxed mb-8 max-w-lg">{config.text("description", "We believe everyday clothing deserves thoughtful design. Through considered silhouettes, refined details and versatile pieces, Varkaya brings a contemporary perspective to the modern wardrobe.")}</p>
          <dl className="border-t border-varkaya-dark/15 mb-8">
            {details.map((d) => <div key={d.title} className="grid sm:grid-cols-[170px_1fr] gap-x-6 gap-y-1 py-3.5 border-b border-varkaya-dark/15 text-sm"><dt className="text-varkaya-dark font-medium">{d.title}</dt><dd className="text-varkaya-text-light">{d.text}</dd></div>)}
          </dl>
          <Link href={safeHref(config.text("ctaLink"), "/about")} className="text-link">{config.text("ctaText", "Our story")}</Link>
        </div>
      </section>
    );
  },

  async gallery({ config }) {
    const cards = config.cards([]).filter((c) => c.image);
    if (cards.length === 0) return null;
    const { social } = await getSite();
    return (
      <section className={wrap}>
        <Heading title={config.text("title", "Worn by you")} subtitle={config.text("subtitle", "Real outfits, shared with permission.")} href={/^https:/.test(social.instagram) ? social.instagram : undefined} linkText="Follow on Instagram" />
        <ul className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-3">
          {cards.slice(0, 12).map((c, i) => {
            const picture = <img src={imageUrl(c.image, 500)} alt={c.title || "Customer wearing Varkaya"} loading="lazy" className="w-full aspect-[4/5] object-cover hover:opacity-85 transition-opacity" />;
            return <li key={i}>{c.link ? <a href={safeHref(c.link)} target="_blank" rel="noopener noreferrer">{picture}</a> : picture}</li>;
          })}
        </ul>
      </section>
    );
  },

  async brand_features({ config }) {
    const { freeAbove } = await getShipping();
    const icons = [Truck, Sparkles, Ruler, RotateCcw];
    const items = config.items([
      { title: freeAbove !== null ? "Free shipping" : "Delivery across Pakistan", text: freeAbove ? `On orders over ${formatPrice(freeAbove)}` : "" },
      { title: "Every season", text: "Pieces for the whole year" },
      { title: "Custom tailoring", text: "Made to your measurements" },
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
            <h2 className="font-heading text-3xl sm:text-4xl font-normal text-varkaya-cream mb-3">{config.text("heading", "See it on you before you buy")}</h2>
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
    const all = shownCollections(await getCollections());
    const collections = all.filter((c) => c.featured || !config.flag("showFeaturedOnly", true)).slice(0, config.number("maxDisplay", 6, 1, 24));
    if (collections.length === 0) return null;
    return (
      <section className={wrap}>
        <Heading title={config.text("title", "Collections")} subtitle={config.text("subtitle")} href="/collections" />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6">
          {collections.map((c, i) => (
            <Link key={c.id} href={`/collections/${c.slug}`} className="group block">
              <CardPicture card={{ title: c.name, text: "", image: c.imageUrl ?? "", link: "", products: "" }} art={EDITS[i % EDITS.length].art} tone={i} className="aspect-[4/5]" />
              <h3 className="font-heading text-xl sm:text-2xl font-normal mt-4 group-hover:underline underline-offset-4 decoration-1">{c.name}</h3>
            </Link>
          ))}
        </div>
      </section>
    );
  },

  async ai_features({ config }) {
    const { tryOnEnabled, styleMatchEnabled } = await getAiSettings();
    const features = [
      { title: "Smart search", text: "Search the way you speak, such as “black trousers under 7000”.", icon: Search },
      ...(styleMatchEnabled ? [{ title: "Style match", text: "See the pieces that go with the one you are looking at.", icon: Wand2 }] : []),
      ...(tryOnEnabled ? [{ title: "Fitting room", text: "Get an idea of how a piece could look on your own photo.", icon: Shirt }] : []),
    ];
    return (
      <section className={wrap}>
        <Heading title={config.text("heading", "Shopping, made easier")} subtitle={config.text("description")} />
        <IconRow items={config.items(features)} icons={features.map((f) => f.icon)} />
      </section>
    );
  },

  async why_us({ config }) {
    const { brandName } = await getSite();
    const items = config.items([
      { title: "Our own designs", text: "Every piece is designed and sold by Varkaya." },
      { title: "Custom tailoring", text: "Coats and selected pieces in your own measurements." },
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
        <h2 className="font-heading text-3xl sm:text-4xl font-normal text-white mb-3">{heading}</h2>
        {config.text("description") && <p className="text-sm text-white/85 mb-4 max-w-md mx-auto">{config.text("description")}</p>}
        {code && <p className="text-sm text-white mb-6">Use code <strong className="font-mono bg-white/20 px-2 py-1 rounded">{code.toUpperCase()}</strong> at checkout</p>}
        <Link href={safeHref(config.text("ctaLink"), "/products")} className="inline-block px-8 py-3.5 bg-white text-varkaya-primary font-medium hover:bg-white/90">{config.text("ctaText", "Shop now")}</Link>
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
          {heading && <h2 className="font-heading text-3xl sm:text-4xl font-normal mb-4">{heading}</h2>}
          {content && <RichText>{content}</RichText>}
          {config.text("ctaText") && <Link href={safeHref(config.text("ctaLink"), "/products")} className="btn-primary mt-6">{config.text("ctaText")}</Link>}
        </div>
      </section>
    );
  },

  async newsletter({ config }) {
    return (
      <section id="newsletter" className="relative overflow-hidden bg-[#D3D0CB] scroll-mt-10">
        <img src={imageUrl(config.text("imageUrl"), 2000) ?? "/images/rail/evening.webp"} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover object-[57%_0] sm:object-right-top" />
        <div className="relative max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12 py-16 lg:py-24 min-h-[640px] lg:min-h-[820px] flex flex-col justify-between gap-16">
          <h2 className="font-heading text-[2.6rem] sm:text-7xl lg:text-[5.75rem] leading-none tracking-[-0.035em] text-balance max-w-[7.5em]">{config.text("heading", "Be first to wear it.")}</h2>
          <div className="max-w-md">
            <p className="text-lg mb-5">{config.text(["description", "subtitle"], "Leave your email and we will write when the first pieces are ready to order.")}</p>
            <NewsletterForm placeholder={config.text("placeholder", "Your email address")} buttonText={config.text("buttonText", "Tell me")} />
          </div>
        </div>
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

/** The homepage of a shop that has not saved one yet. */
const DEFAULT_SECTIONS: Section[] = ["hero_outfits", "collection_fan", "outfit_builder", "fitting_room", "the_cut", "clothes_rail", "golden_hour", "gallery", "outfit_plan"].map((type, order) => ({ id: type, type, order, config: {} }));

export default async function HomePage() {
  const [saved, { brandName, tagline, logoUrl }] = await Promise.all([orElse(fetchContent<Section[]>("/sections/homepage"), []), getSite()]);
  const sections = saved.length ? saved : DEFAULT_SECTIONS;
  const blocks = await Promise.all(
    sections.map(async (section) => ({ id: section.id, type: section.type, block: Object.hasOwn(SECTIONS, section.type) ? await SECTIONS[section.type]({ config: sectionConfig(section.config) }) : null }))
  );
  const shown = blocks.filter((b) => b.block);

  return (
    <>
      {!shown.some((b) => ["hero_carousel", "outfit_rail", "hero_outfits"].includes(b.type)) && <h1 className="sr-only">{brandName}{tagline && ` — ${tagline}`}</h1>}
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
