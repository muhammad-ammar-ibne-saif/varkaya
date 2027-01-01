import Link from "next/link";
import { cache, ReactNode } from "react";
import { fetchProducts, orElse, orNull } from "@/lib/api";
import { getCategories } from "@/lib/catalog";
import { imageUrl, safeHref } from "@/lib/format";
import type { Product } from "@/lib/product";
import { list } from "@/lib/product-info";
import type { SectionConfig } from "@/lib/section-config";
import { BLOCKS, cutout, isCutout, OUTFITS, pieceOf, PIECES, picturesOf, worn } from "@/lib/standard-clothes";
import { Beam, Giant } from "@/components/stage";
import { BeforeAfter } from "./before-after";
import { ClothesRail, type RailItem } from "./clothes-rail";
import { CollectionFan, type FanCard } from "./collection-fan";
import { HeroOutfits, type HeroSlide } from "./hero-outfits";
import { type Outfit, OutfitBuilder } from "./outfit-builder";
import { OutfitPlan } from "./outfit-plan";

type Render = (props: { config: SectionConfig }) => Promise<ReactNode>;

export const findProduct = cache((slug: string) => (slug ? orElse(orNull(fetchProducts<Product>(`/${encodeURIComponent(slug)}`)), null) : Promise.resolve(null)));
const findAll = async (slugs: string[]) => (await Promise.all(slugs.map(findProduct))).filter((p): p is Product => !!p);
const sum = (products: Product[]) => products.reduce((total, p) => total + Number(p.price), 0);

/** Outfits of the opening. One is only shown when every piece of it is in the shop. */
const HERO = [
  { title: "Ruffle blouse, stone trousers", products: ["ruffle-blouse", "wide-leg-trouser"], strip: 0, left: BLOCKS.oxblood, right: BLOCKS.stone },
  { title: "White shirt, stone trousers", products: ["line-shirt", "wide-leg-trouser"], strip: 3, left: BLOCKS.oxblood, right: BLOCKS.steel },
  { title: "Wrap blouse with a scarf", products: ["wrap-blouse", "wide-leg-trouser", "scarf"], strip: 1, left: BLOCKS.clay, right: BLOCKS.oxblood },
  { title: "Oversized shirt, wide trousers", products: ["oversized-shirt", "wide-leg-trouser"], strip: 2, left: BLOCKS.bark, right: BLOCKS.sky },
];

/** Collections with a picture of their own. The category is the last part of its web address. */
const FAN: { title: string; key: string; category?: string; href?: string }[] = [
  { title: "Shirts", key: "line-shirt-pale-stripe", category: "shirts" },
  { title: "Trousers", key: "wide-leg-trouser-taupe", category: "bottoms" },
  { title: "Blouses", key: "ruffle-blouse-oxblood", category: "draped-blouses" },
  { title: "Skirts", key: "pinstripe-skirt-navy", category: "skirts" },
  { title: "Outfits", key: "scarf-oxblood", href: "/#outfits" },
  { title: "Tops", key: "draped-top-sky", category: "half-sleeve-tops" },
  { title: "Made to measure", key: "tie-oxblood", href: "/custom-tailoring" },
  { title: "Fitting room", key: "line-shirt-ink", href: "/fitting-room" },
];

/** Strips of pictures of these pieces turning on their hanger. */
const RAIL: { key: string; long?: boolean }[] = [
  { key: "line-shirt-white" }, { key: "straight-trouser-ink", long: true }, { key: "wrap-blouse-cream" }, { key: "wide-leg-trouser-stone", long: true }, { key: "oversized-shirt-brown" },
  { key: "pinstripe-skirt-navy", long: true }, { key: "ruffle-blouse-oxblood" }, { key: "wide-leg-trouser-taupe", long: true }, { key: "draped-top-black" },
];
const label = (p: Product, colour?: string) => (colour ? `${p.name}, ${colour.toLowerCase()}` : p.name);

export async function standardRail(leaveOut = ""): Promise<RailItem[]> {
  const items = await Promise.all(RAIL.map(async ({ key, long }, i): Promise<RailItem | null> => {
    const { slug, colour } = PIECES[key];
    const product = slug === leaveOut ? null : await findProduct(slug);
    return product && { name: label(product, colour), price: Number(product.price), href: `/products/${slug}`, strip: `/images/turn/rail-${i}.webp`, long };
  }));
  return items.filter((i): i is RailItem => !!i);
}

export const HOME_SECTIONS: Record<string, Render> = {
  async hero_outfits({ config }) {
    const cards = config.cards([]);
    const blocks: [string, string][] = HERO.map((h) => [h.left, h.right]);
    const slides = (await Promise.all(cards.length
      ? cards.slice(0, 6).map(async (card, i): Promise<HeroSlide | null> => {
        const products = await findAll(list(card.products).slice(0, 5));
        return card.image && products.length ? { title: card.title, total: sum(products), image: imageUrl(card.image, 1200), left: blocks[i % blocks.length][0], right: blocks[i % blocks.length][1] } : null;
      })
      : HERO.map(async (h): Promise<HeroSlide | null> => {
        const products = await findAll(h.products);
        return products.length === h.products.length ? { title: h.title, total: sum(products), strip: `/images/turn/hero-${h.strip}.webp`, left: h.left, right: h.right } : null;
      }))).filter((s): s is HeroSlide => !!s);
    if (!slides.length) return null;
    return <HeroOutfits slides={slides} title={config.text("title", "Made for you")} subtitle={config.text("subtitle", "Shirts and trousers, sewn after you order.")} button={config.text("ctaText", "Shop this outfit")} />;
  },

  async collection_fan({ config }) {
    const categories = await getCategories();
    const filled = (slug: string) => { const c = categories.find((x) => x.slug === slug); return !!c && [c, ...categories.filter((s) => s.parentId === c.id)].some((x) => x._count.products > 0); };
    const own = config.cards([]).filter((c) => c.image);
    const colours = Object.values(BLOCKS);
    const cards: FanCard[] = own.length
      ? own.slice(0, 10).map((c, i) => ({ title: c.title, image: c.image, href: safeHref(c.link, "/products"), block: colours[i % colours.length] }))
      : FAN.filter((f) => !f.category || filled(f.category)).map((f) => ({ title: f.title, image: worn(f.key), href: f.href ?? `/products?category=${f.category}`, block: PIECES[f.key].block }));
    return cards.length > 2 ? <CollectionFan title={config.text("title", "The collection")} cards={cards} /> : null;
  },

  async outfit_builder({ config }) {
    const [scarf, tie] = await Promise.all([findProduct("scarf"), findProduct("tie")]);
    const cards = config.cards([]).filter((c) => c.image);
    const outfits = (await Promise.all(cards.length
      ? cards.slice(0, 8).map(async (card): Promise<Outfit | null> => {
        const pieces = (await findAll(list(card.products).slice(0, 5))).map((product) => ({ product, colour: null }));
        return pieces.length ? { title: card.title, image: card.image, pieces } : null;
      })
      : OUTFITS.map(async (o): Promise<Outfit | null> => {
        const pieces = await Promise.all(o.pieces.map(async (key) => ({ product: await findProduct(PIECES[key].slug), colour: PIECES[key].colour })));
        return pieces.every((p) => p.product) ? { title: o.title, picture: o.picture, pieces: pieces as Outfit["pieces"] } : null;
      }))).filter((o): o is Outfit => !!o);
    return outfits.length ? <OutfitBuilder title={config.text("title", "The whole outfit")} outfits={outfits} scarf={scarf} tie={tie} /> : null;
  },

  async fitting_room({ config }) {
    return (
      <section aria-label="Fitting room" className="relative overflow-hidden bg-block-night text-white">
        <Beam opacity={0.26} left="34%" width="60%" speed={0.08} />
        <div className="relative max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-14 lg:py-[75px] grid lg:grid-cols-[1fr_auto] gap-8 lg:pr-[9vw]">
          <div className="flex flex-col justify-between gap-7 order-1">
            <h2 className="giant !whitespace-normal text-[min(23vw,244px)] lg:text-[min(17vw,244px)] !leading-[0.82] max-w-[3.15em]">{config.text("title", "See it on you")}</h2>
            <div className="hidden lg:block"><RoomText config={config} /></div>
          </div>
          <div className="order-2 w-full lg:w-auto"><BeforeAfter /></div>
          <div className="order-3 lg:hidden"><RoomText config={config} /></div>
        </div>
      </section>
    );
  },

  async the_cut({ config }) {
    const product = await findProduct(config.text("product", "oversized-shirt"));
    if (!product) return null;
    const key = pieceOf(product.slug);
    const pictures = config.cards([]).filter((c) => c.image).map((c) => c.image);
    const [large, small] = pictures.length ? pictures : key ? [worn(key), cutout(key)] : picturesOf(product);
    const words = config.text("title", "Room to move").split(" ");
    const last = words.pop();
    const picture = (url: string, className: string, speed: number, block: string) => (
      <Link href={`/products/${product.slug}`} aria-label={product.name} data-move={speed} className={`absolute overflow-hidden shadow-[0_40px_70px_rgba(20,10,8,.28)] ${className}`} style={{ background: block }}>
        <Beam opacity={0.35} speed={0} />
        <img src={imageUrl(url, 1200)} alt="" loading="lazy" className={`absolute inset-0 w-full h-full ${isCutout(url) ? "object-contain object-bottom pt-[6%]" : "object-cover"}`} />
      </Link>
    );
    return (
      <section aria-label={config.text("title", "Room to move")} className="relative overflow-hidden bg-block-sky h-[820px] lg:h-[1040px]">
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-[46%] lg:left-auto lg:top-0 lg:h-auto lg:w-[42%] bg-block-bark" />
        <Beam opacity={0.34} left="8%" width="50%" speed={0.12} />
        <h2 data-move="0.16" className="giant absolute z-[1] left-4 lg:left-7 top-16 lg:top-[110px] text-[15.3vw] lg:text-[min(15.8vw,270px)]">{words.join(" ")} <span className="lg:text-white">{last}</span></h2>
        {large && picture(large, "z-[3] left-5 top-[150px] w-[66vw] max-w-[420px] h-[390px] lg:left-[23%] lg:top-[min(25vw,350px)] lg:max-w-none lg:w-[32%] lg:h-[620px]", -0.05, BLOCKS.stone)}
        {small && small !== large && picture(small, "z-[4] right-0 top-[440px] w-[52vw] max-w-[320px] h-[260px] lg:right-[6.5%] lg:top-[430px] lg:max-w-none lg:w-[28%] lg:h-[440px]", -0.14, BLOCKS.clay)}
        <p className="absolute z-[5] left-5 bottom-8 w-[270px] lg:left-auto lg:right-[6.5%] lg:bottom-14 lg:w-[28%] text-[22px] lg:text-[26px] leading-[1.3] text-white">{config.text("subtitle", "Wide shoulders and long sleeves, held in at the waist.")}</p>
      </section>
    );
  },

  async clothes_rail({ config }) {
    const own = await Promise.all(config.cards([]).slice(0, 9).map(async (card): Promise<RailItem | null> => {
      const product = await findProduct(list(card.products)[0] ?? "");
      const image = card.image || (product ? picturesOf(product)[0] : "");
      return product && image ? { name: label(product, card.title), price: Number(product.price), href: `/products/${product.slug}`, image } : null;
    }));
    const items = own.some(Boolean) ? own.filter((i): i is RailItem => !!i) : await standardRail();
    return items.length > 2 ? <ClothesRail title={config.text("title", "On the rail")} items={items} /> : null;
  },

  async golden_hour({ config }) {
    const [first, ...rest] = config.text("title", "Nine to golden hour").split(/(?<=^\S+ \S+) /);
    const image = imageUrl(config.text("imageUrl"), 1400);
    const button = (className: string) => <Link href={safeHref(config.text("ctaLink"), "/#outfits")} className={`flex items-center min-h-16 px-6 bg-varkaya-dark text-white text-lg font-medium hover:opacity-90 ${className}`}>{config.text("ctaText", "See the outfits")}</Link>;
    return (
      <section data-sunset aria-label={config.text("title", "Nine to golden hour")} className="sunset relative overflow-hidden h-[740px] lg:h-[780px]">
        <div aria-hidden="true" className="gold" /><div aria-hidden="true" className="dusk" />
        <div aria-hidden="true" className="sun left-[35%] lg:left-[39%] top-0 w-[240px] h-[240px] lg:w-[420px] lg:h-[420px]" />
        <h2 className="giant absolute z-[1] left-4 lg:left-9 top-14 lg:top-20 text-white text-[18.5vw] lg:text-[min(12.4vw,200px)]">{first}<br />{rest.join(" ")}</h2>
        <div className="absolute z-[2] bottom-0 left-1/2 -translate-x-1/2 h-[500px] lg:translate-x-0 lg:left-auto lg:right-[9%] lg:h-[690px] aspect-[46/100]">
          <img src={image ?? "/images/outfits/l5.webp"} alt="" loading="lazy" className={`figure absolute inset-0 w-full h-full ${image && !isCutout(image) ? "object-cover" : "object-contain object-bottom"}`} />
        </div>
        <div className="absolute z-[3] inset-x-5 bottom-6 lg:right-auto lg:left-12 lg:bottom-[52px] lg:w-[340px]">
          <p className="line hidden lg:block text-[22px] leading-[1.35] mb-5">{config.text("description", "One outfit for the office and the evening after it.")}</p>
          {button("")}
        </div>
      </section>
    );
  },

  async outfit_plan({ config }) {
    return <OutfitPlan title={config.text("title", "Three pieces, five days")} text={config.text("description", "A free outfit plan for the working week. One shirt and two trousers, with a scarf or a tie to change them each morning.")} button={config.text("ctaText", "Send me the plan")} />;
  },
};

function RoomText({ config }: { config: SectionConfig }) {
  return (
    <>
      <p className="text-[19px] lg:text-[22px] leading-[1.4] max-w-[420px] mb-5">{config.text("description", "Choose a top, a bottom and a scarf, and see the whole outfit together before you order.")}</p>
      <Link href="/fitting-room" className="flex items-center min-h-16 px-6 max-w-[420px] bg-white text-varkaya-dark text-lg font-medium hover:opacity-90">{config.text("ctaText", "Open the fitting room")}</Link>
    </>
  );
}
