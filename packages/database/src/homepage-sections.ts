/** The homepage of a new shop. db:upgrade adds the types that an older shop does not have yet. */
export const HOMEPAGE_SECTIONS: { type: string; order: number; config: Record<string, unknown> }[] = [
  { type: "hero_carousel", order: 0, config: { autoplay: true, interval: 5 } },
  { type: "brand_features", order: 1, config: {} },
  { type: "trending_products", order: 2, config: { count: 4 } },
  { type: "ai_tryon_banner", order: 3, config: { heading: "See It On You Before You Buy", ctaText: "Try Now" } },
  { type: "collections_grid", order: 4, config: {} },
  { type: "featured_products", order: 5, config: { count: 4 } },
  { type: "promo_banner", order: 6, config: {} },
  { type: "ai_features", order: 7, config: {} },
  { type: "designer_spotlight", order: 8, config: {} },
  { type: "why_us", order: 9, config: {} },
  { type: "newsletter", order: 10, config: {} },
];
