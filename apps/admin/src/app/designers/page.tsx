"use client";

import { EntityManager } from "@/components/entity-manager";
import { plural } from "@/lib/format";

type Designer = { id: string; name: string; slug: string; university: string | null; imageUrl: string | null; _count: { products: number } };

export default function DesignersPage() {
  return (
    <EntityManager<Designer>
      title="Designers" subtitle="Each designer gets a page in the shop." singular="designer"
      path="/api/admin/content/designers" nameKey="name" addressPrefix="/designers/" imageKey="imageUrl"
      fields={[
        { key: "name", label: "Name", required: true, max: 100 },
        { key: "imageUrl", label: "Photo", type: "image", folder: "designers" },
        { key: "bio", label: "About", type: "textarea", max: 3000 },
        { key: "university", label: "University", max: 200, placeholder: "PIFD Lahore" },
        { key: "graduationYear", label: "Graduation year", type: "number", min: 1950, max: 2100 },
        { key: "specialties", label: "Specialties", max: 300, placeholder: "Embroidery, formal wear" },
      ]}
      describe={(d) => [d.university, plural(d._count.products, "design")].filter(Boolean).join(", ")}
      deleteNote={(d) => (d._count.products ? `Their ${plural(d._count.products, "product")} will stay, without a designer.` : "This cannot be undone.")}
    />
  );
}
