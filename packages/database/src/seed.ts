import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // ── Site Settings ──
  const settings = [
    { key: "brand_name", value: "VARKAYA" },
    { key: "tagline", value: "AI-Powered Pakistani Fashion" },
    { key: "logo_url", value: "/images/logo.svg" },
    { key: "favicon_url", value: "/favicon.ico" },
    {
      key: "colors",
      value: {
        primary: "#7B2332",
        background: "#FFFAF5",
        dark: "#1E0F0A",
        gold: "#B8956A",
        green: "#5B6B4A",
        text: "#4A3228",
        textLight: "#6B5B54",
      },
    },
    {
      key: "fonts",
      value: {
        heading: "Cormorant Garamond",
        body: "Inter",
      },
    },
    {
      key: "seo",
      value: {
        title: "Varkaya — AI-Powered Pakistani Fashion",
        description:
          "Discover student-designed fashion with AI Virtual Try-On. Shop curated Pakistani fashion from emerging designers.",
      },
    },
  ];

  for (const s of settings) {
    await prisma.siteSetting.upsert({
      where: { key: s.key },
      update: { value: s.value },
      create: { key: s.key, value: s.value },
    });
  }

  // ── Navigation ──
  const headerNav = [
    { label: "Home", href: "/", order: 0 },
    { label: "Shop", href: "/products", order: 1 },
    { label: "AI Try-On", href: "/ai-try-on", order: 2 },
    { label: "Contact", href: "/contact", order: 3 },
  ];
  for (const item of headerNav) {
    await prisma.navigationItem.create({
      data: { ...item, location: "header", visible: true },
    });
  }

  // ── Announcement Bar ──
  await prisma.announcementBar.create({
    data: {
      text: "Free Shipping on Orders Above Rs. 5,000 — Shop Now",
      link: "/products",
      visible: true,
    },
  });

  // ── Homepage Sections ──
  const sections = [
    { type: "announcement_bar", order: 0, config: {} },
    { type: "hero_carousel", order: 1, config: { autoplay: true, interval: 5000 } },
    { type: "brand_features", order: 2, config: { items: ["Free Shipping", "AI Try-On", "Student Designers", "Easy Returns"] } },
    { type: "ai_tryon_banner", order: 3, config: { heading: "See It On You Before You Buy", cta: "Try Now" } },
    { type: "trending_products", order: 4, config: { count: 4, sort: "trending" } },
    { type: "collections_grid", order: 5, config: { columns: 5 } },
    { type: "ai_features", order: 6, config: {} },
    { type: "designer_spotlight", order: 7, config: { stats: { designers: "12+", products: "80+", satisfaction: "100%" } } },
    { type: "newsletter", order: 8, config: { heading: "Stay in the Loop", subtitle: "Get updates on new collections and AI features" } },
  ];
  for (const s of sections) {
    await prisma.pageSection.create({
      data: { ...s, pageSlug: "homepage", visible: true, config: JSON.stringify(s.config) },
    });
  }

  // ── Carousel Slides ──
  const slides = [
    {
      title: "AI-Powered Fashion",
      subtitle: "Try before you buy with our Virtual Try-On",
      imageUrl: "/images/hero-1.svg",
      ctaText: "Shop Now",
      ctaLink: "/products",
      order: 0,
    },
    {
      title: "Student Designer Collection",
      subtitle: "Discover unique pieces from Pakistan's emerging talent",
      imageUrl: "/images/hero-2.svg",
      ctaText: "Explore",
      ctaLink: "/collections",
      order: 1,
    },
    {
      title: "New Arrivals",
      subtitle: "Fresh styles just landed",
      imageUrl: "/images/hero-3.svg",
      ctaText: "View All",
      ctaLink: "/products?sort=newest",
      order: 2,
    },
  ];
  for (const slide of slides) {
    await prisma.carouselSlide.create({ data: { ...slide, active: true } });
  }

  // ── Categories ──
  const categories = [
    { name: "Women", slug: "women" },
    { name: "Men", slug: "men" },
    { name: "Unisex", slug: "unisex" },
    { name: "Accessories", slug: "accessories" },
  ];
  for (const cat of categories) {
    await prisma.category.create({ data: cat });
  }

  // ── Collections ──
  const collections = [
    { name: "Formal Wear", slug: "formal-wear", featured: true, order: 0 },
    { name: "Casual Chic", slug: "casual-chic", featured: true, order: 1 },
    { name: "Bridal Collection", slug: "bridal", featured: true, order: 2 },
    { name: "Street Style", slug: "street-style", featured: true, order: 3 },
    { name: "Eastern Fusion", slug: "eastern-fusion", featured: true, order: 4 },
  ];
  for (const col of collections) {
    await prisma.collection.create({ data: col });
  }

  // ── Designers ──
  await prisma.designer.create({
    data: {
      name: "Ayesha Khan",
      slug: "ayesha-khan",
      bio: "A final year student at PIFD, specializing in sustainable fashion with a modern twist on traditional Pakistani aesthetics.",
      university: "PIFD",
    },
  });

  // ── Payment Methods ──
  const payments = [
    { method: "card", label: "Credit/Debit Card", order: 0, enabled: true },
    { method: "jazzcash", label: "JazzCash", order: 1, enabled: true },
    { method: "easypaisa", label: "EasyPaisa", order: 2, enabled: true },
    { method: "cod", label: "Cash on Delivery", order: 3, enabled: true },
  ];
  for (const p of payments) {
    await prisma.paymentMethodConfig.create({ data: p });
  }

  // ── Shipping Methods ──
  await prisma.shippingMethod.createMany({
    data: [
      { name: "Standard Delivery", description: "3-5 business days", price: 200, estimatedDays: "3-5 business days", order: 0, freeAbove: 5000 },
      { name: "Express Delivery", description: "1-2 business days", price: 500, estimatedDays: "1-2 business days", order: 1 },
    ],
  });

  // ── FAQ Categories ──
  const faqCat = await prisma.faqCategory.create({
    data: { name: "Orders & Shipping", icon: "package", order: 0 },
  });
  await prisma.faqEntry.createMany({
    data: [
      { question: "How long does shipping take?", answer: "Standard delivery takes 3-5 business days across Pakistan. Express delivery arrives in 1-2 business days.", order: 0, categoryId: faqCat.id },
      { question: "Do you offer free shipping?", answer: "Yes! All orders above Rs. 5,000 qualify for free standard shipping anywhere in Pakistan.", order: 1, categoryId: faqCat.id },
    ],
  });

  const faqCat2 = await prisma.faqCategory.create({
    data: { name: "AI Features", icon: "sparkles", order: 1 },
  });
  await prisma.faqEntry.createMany({
    data: [
      { question: "How does the Virtual Try-On work?", answer: "Upload a full-body photo and our AI will show you exactly how any outfit looks on you using advanced body mapping technology.", order: 0, categoryId: faqCat2.id },
      { question: "Is my photo safe and private?", answer: "Yes. Your photos are processed in real-time and never stored on our servers. We use end-to-end encryption.", order: 1, categoryId: faqCat2.id },
    ],
  });

  // ── AI Settings ──
  const aiSettings = [
    { key: "tryon_enabled", value: true },
    { key: "tryon_quality", value: "high" },
    { key: "style_match_enabled", value: true },
    { key: "search_trending_tags", value: ["kurta", "formal", "bridal", "casual", "summer"] },
  ];
  for (const s of aiSettings) {
    await prisma.aiSetting.create({ data: { key: s.key, value: s.value } });
  }

  // ── Admin User ──
  const passwordHash = await hash("admin123", 12);
  await prisma.adminUser.create({
    data: {
      email: "admin@varkaya.com",
      passwordHash,
      name: "Super Admin",
      role: "super_admin",
    },
  });

  // ── Sample Products ──
  const womenCat = await prisma.category.findUnique({ where: { slug: "women" } });
  const designer = await prisma.designer.findUnique({ where: { slug: "ayesha-khan" } });

  if (womenCat && designer) {
    await prisma.product.create({
      data: {
        name: "Embroidered Silk Kurta",
        slug: "embroidered-silk-kurta",
        description: "Hand-embroidered silk kurta with intricate threadwork. A perfect blend of tradition and contemporary design.",
        price: 8500,
        compareAtPrice: 12000,
        status: "published",
        aiTryOnEnabled: true,
        trending: true,
        categoryId: womenCat.id,
        designerId: designer.id,
        images: {
          create: [
            { url: "/images/products/kurta-1.svg", alt: "Embroidered Silk Kurta - Front", order: 0 },
            { url: "/images/products/kurta-2.svg", alt: "Embroidered Silk Kurta - Back", order: 1 },
          ],
        },
        variants: {
          create: [
            { size: "S", color: "Maroon", colorHex: "#7B2332", stock: 15, sku: "ESK-S-MAR" },
            { size: "M", color: "Maroon", colorHex: "#7B2332", stock: 20, sku: "ESK-M-MAR" },
            { size: "L", color: "Maroon", colorHex: "#7B2332", stock: 10, sku: "ESK-L-MAR" },
          ],
        },
      },
    });

    await prisma.product.create({
      data: {
        name: "Printed Lawn Suit",
        slug: "printed-lawn-suit",
        description: "Premium printed lawn suit with chiffon dupatta. Light and breathable for everyday wear.",
        price: 4200,
        status: "published",
        aiTryOnEnabled: true,
        trending: true,
        categoryId: womenCat.id,
        designerId: designer.id,
        images: {
          create: [
            { url: "/images/products/lawn-1.svg", alt: "Printed Lawn Suit", order: 0 },
          ],
        },
        variants: {
          create: [
            { size: "S", color: "Green", colorHex: "#5B6B4A", stock: 25, sku: "PLS-S-GRN" },
            { size: "M", color: "Green", colorHex: "#5B6B4A", stock: 30, sku: "PLS-M-GRN" },
            { size: "L", color: "Green", colorHex: "#5B6B4A", stock: 20, sku: "PLS-L-GRN" },
          ],
        },
      },
    });
  }

  console.log("Seed complete");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
