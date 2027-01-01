import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { NewsletterForm } from "@/components/newsletter-form";
import { ProductGrid } from "@/components/product-grid";
import { Band } from "@/components/stage";
import { fetchContent, orNull } from "@/lib/api";
import { imageUrl } from "@/lib/format";
import { BLOCKS, isCutout, picturesOf } from "@/lib/standard-clothes";
import type { Collection, ProductSummary } from "@/lib/types";

type Props = { params: Promise<{ slug: string }> };

// Kept after the first visit and refreshed in the background, like the product pages.
export const generateStaticParams = () => [];

const getCollection = cache((slug: string) => orNull(fetchContent<Collection & { products: ProductSummary[] }>(`/collections/${slug}`)));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await getCollection((await params).slug);
  if (!collection) return { title: "Collection not found", robots: { index: false } };
  return { title: collection.name, description: collection.description || `Shop the ${collection.name} collection with delivery across Pakistan.` };
}

export default async function CollectionPage({ params }: Props) {
  const collection = await getCollection((await params).slug);
  if (!collection) notFound();
  const { name, description, products } = collection;
  const hanging = products.flatMap((p) => picturesOf(p).slice(0, 1)).filter(isCutout).slice(0, 3);
  return (
    <>
      <Band
        title={name} from={BLOCKS.sky} to={BLOCKS.clay} max={260} room={name.length < 9 ? 0.62 : 0.9}
        figure={collection.imageUrl ? <img src={imageUrl(collection.imageUrl, 1200)} alt="" className="absolute z-[2] right-5 lg:right-12 bottom-0 w-[44vw] lg:w-[28vw] h-[62%] lg:h-[78%] object-cover" />
          : hanging.length > 0 && <div aria-hidden="true" className="absolute z-[2] right-0 lg:right-[3%] bottom-[-14%] lg:bottom-[-6%] w-[76vw] lg:w-[50vw] max-w-[820px] flex">{hanging.map((src) => <img key={src} src={src} alt="" className="w-[46%] h-auto -mr-[19%] drop-shadow-[18px_18px_18px_rgba(20,10,8,.4)]" />)}</div>}
      >
        {description && <p className="absolute left-5 sm:left-8 lg:left-12 bottom-6 lg:bottom-10 max-w-[210px] lg:max-w-[430px] text-[17px] lg:text-[21px] leading-[1.4]">{description}</p>}
      </Band>
      <div className="max-w-[1680px] mx-auto px-5 sm:px-8 lg:px-12 py-8 lg:py-14 lg:pb-24">
        {products.length > 0 ? <ProductGrid products={products} /> : <div className="py-8 max-w-xl"><h2 className="display mb-6">These pieces are on their way</h2><NewsletterForm placeholder="Your email address" buttonText="Tell me first" /></div>}
      </div>
    </>
  );
}
