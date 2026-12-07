"use client";

import { useParams } from "next/navigation";
import { ProductForm } from "../product-form";

export default function EditProductPage() {
  const params = useParams();
  return <ProductForm productSlug={params.id as string} />;
}
