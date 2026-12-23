"use client";

import { EntityManager } from "@/components/entity-manager";

type Slide = { id: string; title: string; subtitle: string | null; imageUrl: string; ctaLink: string | null; active: boolean; order: number };

export default function CarouselPage() {
  return (
    <EntityManager<Slide>
      title="Hero slides" subtitle="The large pictures at the top of the homepage." singular="slide"
      path="/api/admin/content/carousel" nameKey="title" imageKey="imageUrl" reorder
      toggle={{ key: "active", label: "Visible" }}
      defaults={{ ctaText: "Shop now", ctaLink: "/products", active: true }}
      fields={[
        { key: "imageUrl", label: "Picture", type: "image", folder: "carousel", required: true, hint: "A wide picture works best, for example 2000 by 1000 pixels. For a bright picture, add #light to the end of its address to get dark text." },
        { key: "title", label: "Title", required: true, max: 120 },
        { key: "subtitle", label: "Text below the title", max: 300 },
        { key: "ctaText", label: "Button text", max: 40 },
        { key: "ctaLink", label: "Button link", type: "link" },
        { key: "active", label: "Visible in the shop", type: "toggle" },
      ]}
      describe={(s) => s.subtitle}
    />
  );
}
