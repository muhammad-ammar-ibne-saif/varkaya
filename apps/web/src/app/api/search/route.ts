import { NextRequest, NextResponse } from "next/server";
import { allProducts, getCategories } from "@/lib/catalog";
import { searchProducts } from "@/lib/search";

/** Results for the search field in the header. */
export async function GET(req: NextRequest) {
  const query = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 200);
  if (query.length < 2) return NextResponse.json({ products: [], total: 0 });
  try {
    const [all, categories] = await Promise.all([allProducts({ sort: "trending" }), getCategories()]);
    const { products } = searchProducts(query, all, categories);
    return NextResponse.json({ products: products.slice(0, 6).map(({ description: _description, ...p }) => p), total: products.length });
  } catch {
    return NextResponse.json({ error: "Search is not available right now" }, { status: 503 });
  }
}
