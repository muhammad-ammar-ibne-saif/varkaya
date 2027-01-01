import type { Metadata } from "next";
import { getShipping } from "@/lib/site";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Your cart", robots: { index: false } };

export default async function CartPage() {
  const { freeAbove, standardPrice } = await getShipping();
  return <CartView freeAbove={freeAbove} shippingFrom={standardPrice} />;
}
