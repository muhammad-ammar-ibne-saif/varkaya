import type { Metadata } from "next";
import Link from "next/link";
import { Beam, Giant } from "@/components/stage";
import { categoryTree, getCategories, getCollections, shownCollections } from "@/lib/catalog";
import { imageUrl } from "@/lib/format";
import { BLOCKS, isDark, PIECES, worn } from "@/lib/standard-clothes";

export const metadata: Metadata = { title: "Collections", description: "Shirts, trousers and complete outfits, put together by Varkaya." };

const KEYS = ["line-shirt-white", "wide-leg-trouser-chocolate", "ruffle-blouse-oxblood", "draped-top-black", "pinstripe-skirt-navy", "line-shirt-ink", "wrap-blouse-cream", "straight-trouser-grey"];
/** Our own picture for a category, until the admin panel has a photograph of it. */
const BY_CATEGORY: Record<string, string> = { shirts: "line-shirt-white", "straight-pants": "straight-trouser-grey", "wide-leg-pants": "wide-leg-trouser-stone", bottoms: "wide-leg-trouser-chocolate", "formal-trousers": "straight-trouser-ink", "draped-blouses": "wrap-blouse-cream", "half-sleeve-tops": "draped-top-sky", "architectural-tops": "draped-top-black", skirts: "pinstripe-skirt-navy", scarves: "scarf-oxblood", ties: "tie-oxblood" };
// Seven tiles fill three rows. Then the pattern starts again.
const WIDE = ["lg:col-span-7", "lg:col-span-5", "lg:col-span-4", "lg:col-span-4", "lg:col-span-4", "lg:col-span-5", "lg:col-span-7"];

export default async function CollectionsPage() {
  const [categories, collections] = await Promise.all([getCategories(), getCollections()]);
  const kinds = categoryTree(categories).flatMap((c) => (c.subs.length ? c.subs : [c]));
  const tiles = [
    ...kinds.map((c) => ({ title: c.name, href: `/products?category=${c.slug}`, image: c.imageUrl, key: BY_CATEGORY[c.slug], empty: false })),
    { title: "Outfits", href: "/#outfits", image: null, key: "scarf-oxblood", empty: false },
    ...shownCollections(collections).filter((c) => c._count.products > 0).map((c) => ({ title: c.name, href: `/collections/${c.slug}`, image: c.imageUrl, key: undefined, empty: false })),
  ];
  const colours = Object.values(BLOCKS);

  return (
    <div data-under-header="light" className="bg-block-clay text-varkaya-dark pb-1.5 lg:pb-2.5">
      <div className="max-w-[1680px] mx-auto px-3.5 lg:px-9 pt-[calc(var(--header-h)+1.5rem)] lg:pt-[calc(var(--header-h)+2.5rem)] pb-8 lg:pb-14"><Giant max={290}>Collections</Giant></div>
      <div className="grid grid-cols-2 lg:grid-cols-12 gap-1.5 lg:gap-2.5 px-1.5 lg:px-2.5">
        {tiles.map((t, i) => {
          const key = t.key ?? KEYS[i % KEYS.length];
          const block = t.image ? "#1B1213" : t.key ? PIECES[key].block : colours[i % colours.length];
          const large = [0, 3, 6].includes(i % 7);
          return (
            <Link key={t.href} href={t.href} className={`group relative overflow-hidden ${large ? "col-span-2 h-[330px]" : "h-[250px]"} ${WIDE[i % 7]} lg:h-[560px] ${t.image || isDark(block) ? "text-white" : ""}`} style={{ background: block }}>
              {t.image ? <><img src={imageUrl(t.image, 1400)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" /><span aria-hidden="true" className="absolute inset-0 bg-gradient-to-b from-black/55 to-transparent to-50%" /></>
                : <><Beam speed={0} /><img src={worn(key)} alt="" loading="lazy" className="absolute left-1/2 top-[14%] w-auto h-[100%] max-w-none -translate-x-1/2 drop-shadow-[24px_18px_20px_rgba(20,10,8,.35)] transition-transform duration-700 group-hover:scale-[1.03]" /></>}
              <span className={`relative block p-3.5 lg:p-6 font-medium leading-[0.88] tracking-[-0.055em] ${large ? "text-[58px]" : "text-[36px]"} lg:text-[min(6.4vw,96px)]`}>{t.title}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
