"use client";

import { EntityManager } from "@/components/entity-manager";
import { plural } from "@/lib/format";
import { useLoad } from "@/lib/use-load";

type Category = { id: string; name: string; slug: string; parentId: string | null; order: number; _count: { products: number } };

export default function CategoriesPage() {
  const all = useLoad<Category[]>("/api/admin/content/categories");
  const main = all.data?.filter((c) => !c.parentId) ?? [];
  return (
    <EntityManager<Category>
      title="Categories" subtitle="Used in the shop menu and the product filters. Empty categories stay out of the menu." singular="category"
      path="/api/admin/content/categories" nameKey="name" addressPrefix="/products?category=" reorder
      fields={[
        { key: "name", label: "Name", required: true, max: 100 },
        { key: "parentId", label: "Part of", type: "select", options: [{ value: "", label: "None, this is a main category" }, ...main.map((c) => ({ value: c.id, label: c.name }))] },
        { key: "description", label: "Description", type: "textarea", max: 1000 },
      ]}
      check={(v) => (v.id && v.parentId === v.id ? "A category cannot be part of itself." : v.parentId && all.data?.some((c) => c.parentId === v.id) ? "This category has sub-categories, so it must stay a main category." : "")}
      describe={(c) => `${plural(c._count.products, "product")}${c.parentId ? `, part of ${all.data?.find((p) => p.id === c.parentId)?.name ?? "another category"}` : ""}`}
      deleteNote={(c) => (c._count.products ? `Its ${plural(c._count.products, "product")} will stay, without a category.` : "This cannot be undone.")}
    />
  );
}
