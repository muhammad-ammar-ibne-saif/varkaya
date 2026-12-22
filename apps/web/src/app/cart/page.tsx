import type { Metadata } from "next";
import { getShipping } from "@/lib/site";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Shopping cart", robots: { index: false } };

export default async function CartPage() {
  return <CartView freeAbove={(await getShipping()).freeAbove} />;
}
