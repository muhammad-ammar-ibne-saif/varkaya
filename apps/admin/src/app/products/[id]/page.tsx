"use client";

import { useParams } from "next/navigation";
import { Load, Page } from "@/components/ui";
import { useLoad } from "@/lib/use-load";
import { ProductForm, SavedProduct } from "../product-form";

export default function EditProductPage() {
  const { id } = useParams<{ id: string }>();
  const state = useLoad<SavedProduct>(`/api/admin/products/${encodeURIComponent(id)}`);
  return <Page wide title={state.data?.name ?? "Edit product"}><Load state={state}>{(product) => <ProductForm key={product.id} saved={product} />}</Load></Page>;
}
