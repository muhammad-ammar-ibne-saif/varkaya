import type { Metadata } from "next";
import { Beam } from "@/components/stage";
import { findProduct } from "@/components/home/sections";
import { allProducts, getCategories } from "@/lib/catalog";
import { orElse } from "@/lib/api";
import { type FittingPiece, MODEL_BOTTOMS, MODEL_TOPS, type Slot } from "@/lib/fitting";
import type { Product } from "@/lib/product";
import { PIECES, pieceOf } from "@/lib/standard-clothes";
import { getAiSettings } from "@/lib/site";
import { FittingRoom } from "./fitting-room";

export const metadata: Metadata = { title: "Fitting room", description: "Put a top, a bottom and a scarf together and see the whole outfit before you order." };

/** What our model can wear, and everything else that the admin panel allows on a photo. */
async function pieces(ai: boolean): Promise<FittingPiece[]> {
  const fromModel = (keys: Record<string, number>, slot: Slot) => Promise.all(Object.entries(keys).map(async ([key, model]): Promise<FittingPiece | null> => {
    const product = await findProduct(PIECES[key].slug);
    return product && { key, slot, product, colour: PIECES[key].colour, model, photo: ai && product.aiTryOnEnabled && product.images.length > 0 };
  }));
  const extra = async (slot: "scarf" | "tie"): Promise<FittingPiece | null> => {
    const product = await findProduct(slot);
    return product && { key: pieceOf(slot) ?? slot, slot, product, colour: null, model: 1, photo: ai && product.aiTryOnEnabled && product.images.length > 0 };
  };
  const known = (await Promise.all([fromModel(MODEL_TOPS, "top"), fromModel(MODEL_BOTTOMS, "bottom"), extra("scarf"), extra("tie")])).flat().filter((p): p is FittingPiece => !!p);
  if (!ai) return known;

  const [all, categories] = await Promise.all([orElse(allProducts(), []), getCategories()]);
  const others = await Promise.all(all.filter((p) => p.aiTryOnEnabled && p.images.length && !known.some((k) => k.product.id === p.id)).slice(0, 24).map(async (p): Promise<FittingPiece | null> => {
    const category = categories.find((c) => c.slug === p.category?.slug);
    const parent = categories.find((c) => c.id === category?.parentId)?.slug ?? category?.slug;
    const product: Product | null = parent === "accessories" ? null : await findProduct(p.slug);
    return product && { key: p.slug, slot: parent === "bottoms" ? "bottom" : "top", product, colour: null, photo: true };
  }));
  return [...known, ...others.filter((p): p is FittingPiece => !!p)];
}

export default async function FittingRoomPage({ searchParams }: { searchParams: Promise<{ pieces?: string | string[] }> }) {
  const wanted = String([(await searchParams).pieces].flat()[0] ?? "").split(",").slice(0, 6);
  const list = await pieces((await getAiSettings()).tryOnEnabled);
  return (
    <section data-under-header="dark" aria-label="Fitting room" className="relative overflow-hidden bg-block-night text-white lg:min-h-[1000px]">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-[430px] lg:h-auto lg:bottom-0 lg:right-1/2 bg-varkaya-primary" />
      <Beam opacity={0.3} left="22%" width="56%" speed={0.05} />
      <FittingRoom pieces={list} wanted={wanted} />
    </section>
  );
}
