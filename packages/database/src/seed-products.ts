import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  // This script starts by deleting every product and order line.
  if (await prisma.order.count()) throw new Error("This database has orders. The sample products are only for an empty shop.");

  // Clean existing products, designers, collection links
  await prisma.collectionProduct.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.productVariant.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.product.deleteMany();
  await prisma.designer.deleteMany();

  // ── Designers ──
  const designers = await Promise.all([
    prisma.designer.create({
      data: {
        name: "Ayesha Khan",
        slug: "ayesha-khan",
        bio: "Final year student at PIFD, specializing in sustainable fashion with modern twists on traditional Pakistani aesthetics. Her work blends eco-conscious fabrics with hand-embroidered motifs.",
        university: "Pakistan Institute of Fashion and Design",
        imageUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&h=400&fit=crop&crop=face",
      },
    }),
    prisma.designer.create({
      data: {
        name: "Hassan Raza",
        slug: "hassan-raza",
        bio: "Textile design graduate from NCA, known for bold prints and experimental silhouettes. Combines traditional block-printing with digital pattern design.",
        university: "National College of Arts",
        imageUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&h=400&fit=crop&crop=face",
      },
    }),
    prisma.designer.create({
      data: {
        name: "Sana Malik",
        slug: "sana-malik",
        bio: "Bridal and formal wear specialist studying at Indus Valley School. Her collections feature handcrafted zardozi and intricate threadwork on luxe fabrics.",
        university: "Indus Valley School of Art and Architecture",
        imageUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&h=400&fit=crop&crop=face",
      },
    }),
    prisma.designer.create({
      data: {
        name: "Omar Farooq",
        slug: "omar-farooq",
        bio: "Menswear designer from FAST, blending classic Pakistani silhouettes with streetwear influences. Known for minimalist kurtas with architectural details.",
        university: "FAST National University",
        imageUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face",
      },
    }),
  ]);

  const [ayesha, hassan, sana, omar] = designers;

  // Get categories
  const women = await prisma.category.upsert({ where: { slug: "women" }, update: {}, create: { name: "Women", slug: "women" } });
  const men = await prisma.category.upsert({ where: { slug: "men" }, update: {}, create: { name: "Men", slug: "men" } });
  const unisex = await prisma.category.upsert({ where: { slug: "unisex" }, update: {}, create: { name: "Unisex", slug: "unisex" } });
  const accessories = await prisma.category.upsert({ where: { slug: "accessories" }, update: {}, create: { name: "Accessories", slug: "accessories" } });

  if (!women || !men || !unisex || !accessories) {
    throw new Error("Categories not found — run the main seed first");
  }

  // Get collections
  const formalWear = await prisma.collection.findUnique({ where: { slug: "formal-wear" } });
  const casualChic = await prisma.collection.findUnique({ where: { slug: "casual-chic" } });
  const bridal = await prisma.collection.findUnique({ where: { slug: "bridal" } });
  const streetStyle = await prisma.collection.findUnique({ where: { slug: "street-style" } });
  const easternFusion = await prisma.collection.findUnique({ where: { slug: "eastern-fusion" } });

  // ── Products ──
  const products = [
    // ─── Women's ───
    {
      name: "Embroidered Chiffon Suit",
      slug: "embroidered-chiffon-suit",
      description: "Luxurious chiffon suit with intricate hand-embroidered motifs on the bodice and sleeves. Paired with matching raw silk trousers and a chiffon dupatta with delicate spray embroidery. Perfect for evening gatherings and formal occasions.",
      price: 7500,
      compareAtPrice: 9800,
      status: "published",
      aiTryOnEnabled: true,
      trending: true,
      featured: true,
      categoryId: women.id,
      designerId: ayesha.id,
      images: [
        { url: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&h=800&fit=crop", alt: "Embroidered Chiffon Suit - Front View", order: 0 },
        { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&h=800&fit=crop", alt: "Embroidered Chiffon Suit - Detail", order: 1 },
      ],
      variants: [
        { size: "XS", color: "Blush Pink", colorHex: "#E8B4B8", stock: 8, sku: "ECS-XS-PNK" },
        { size: "S", color: "Blush Pink", colorHex: "#E8B4B8", stock: 15, sku: "ECS-S-PNK" },
        { size: "M", color: "Blush Pink", colorHex: "#E8B4B8", stock: 20, sku: "ECS-M-PNK" },
        { size: "L", color: "Blush Pink", colorHex: "#E8B4B8", stock: 12, sku: "ECS-L-PNK" },
      ],
      collections: [formalWear?.id],
    },
    {
      name: "Printed Lawn 3-Piece",
      slug: "printed-lawn-3-piece",
      description: "Premium quality lawn suit featuring vibrant digital prints inspired by Mughal miniature art. Includes printed shirt, dyed cambric trousers, and a printed chiffon dupatta. Ideal for summer wear.",
      price: 3800,
      status: "published",
      aiTryOnEnabled: true,
      trending: true,
      categoryId: women.id,
      designerId: hassan.id,
      images: [
        { url: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?w=600&h=800&fit=crop", alt: "Printed Lawn 3-Piece - Front", order: 0 },
      ],
      variants: [
        { size: "S", color: "Teal", colorHex: "#2A9D8F", stock: 25, sku: "PL3-S-TEL" },
        { size: "M", color: "Teal", colorHex: "#2A9D8F", stock: 30, sku: "PL3-M-TEL" },
        { size: "L", color: "Teal", colorHex: "#2A9D8F", stock: 20, sku: "PL3-L-TEL" },
        { size: "S", color: "Coral", colorHex: "#E76F51", stock: 18, sku: "PL3-S-CRL" },
        { size: "M", color: "Coral", colorHex: "#E76F51", stock: 22, sku: "PL3-M-CRL" },
      ],
      collections: [casualChic?.id],
    },
    {
      name: "Bridal Red Lehenga",
      slug: "bridal-red-lehenga",
      description: "Regal bridal lehenga in deep crimson with gold zardozi embroidery and hand-stitched sequin work. Features a fitted choli with sweetheart neckline and a voluminous flared lehenga with cathedral-length dupatta.",
      price: 85000,
      compareAtPrice: 120000,
      status: "published",
      aiTryOnEnabled: true,
      featured: true,
      categoryId: women.id,
      designerId: sana.id,
      images: [
        { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&h=800&fit=crop", alt: "Bridal Red Lehenga - Full View", order: 0 },
        { url: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&h=800&fit=crop", alt: "Bridal Red Lehenga - Embroidery Detail", order: 1 },
      ],
      variants: [
        { size: "S", color: "Crimson Red", colorHex: "#8B0000", stock: 3, sku: "BRL-S-RED" },
        { size: "M", color: "Crimson Red", colorHex: "#8B0000", stock: 5, sku: "BRL-M-RED" },
        { size: "L", color: "Crimson Red", colorHex: "#8B0000", stock: 3, sku: "BRL-L-RED" },
      ],
      collections: [bridal?.id, formalWear?.id],
    },
    {
      name: "Casual Cotton Kurti",
      slug: "casual-cotton-kurti",
      description: "Relaxed-fit cotton kurti with hand-block printed geometric patterns. Features side slits, rolled sleeves, and a mandarin collar. Comfortable for daily wear and casual outings.",
      price: 1500,
      status: "published",
      aiTryOnEnabled: true,
      trending: true,
      categoryId: women.id,
      designerId: ayesha.id,
      images: [
        { url: "https://images.unsplash.com/photo-1572804013309-59a88b7e92f1?w=600&h=800&fit=crop", alt: "Casual Cotton Kurti", order: 0 },
      ],
      variants: [
        { size: "XS", color: "Indigo", colorHex: "#3F51B5", stock: 20, sku: "CCK-XS-IND" },
        { size: "S", color: "Indigo", colorHex: "#3F51B5", stock: 30, sku: "CCK-S-IND" },
        { size: "M", color: "Indigo", colorHex: "#3F51B5", stock: 35, sku: "CCK-M-IND" },
        { size: "L", color: "Indigo", colorHex: "#3F51B5", stock: 25, sku: "CCK-L-IND" },
        { size: "XL", color: "Indigo", colorHex: "#3F51B5", stock: 15, sku: "CCK-XL-IND" },
      ],
      collections: [casualChic?.id],
    },
    {
      name: "Silk Formal Gown",
      slug: "silk-formal-gown",
      description: "Floor-length silk gown with contemporary Eastern silhouette. Features tonal embroidery on the yoke, bell sleeves with pearl edging, and a matching silk stole. Designed for formal events and evening wear.",
      price: 18000,
      compareAtPrice: 24000,
      status: "published",
      aiTryOnEnabled: true,
      featured: true,
      categoryId: women.id,
      designerId: sana.id,
      images: [
        { url: "https://images.unsplash.com/photo-1518622358385-8ea7d0794bf6?w=600&h=800&fit=crop", alt: "Silk Formal Gown", order: 0 },
      ],
      variants: [
        { size: "S", color: "Emerald", colorHex: "#2E7D32", stock: 8, sku: "SFG-S-EMR" },
        { size: "M", color: "Emerald", colorHex: "#2E7D32", stock: 10, sku: "SFG-M-EMR" },
        { size: "L", color: "Emerald", colorHex: "#2E7D32", stock: 6, sku: "SFG-L-EMR" },
      ],
      collections: [formalWear?.id],
    },
    {
      name: "Organza Dupatta Set",
      slug: "organza-dupatta-set",
      description: "Lightweight organza shirt with digital floral print, paired with matching trousers and a heavily embroidered organza dupatta with four-sided border. A statement piece for semi-formal gatherings.",
      price: 5200,
      status: "published",
      aiTryOnEnabled: true,
      categoryId: women.id,
      designerId: hassan.id,
      images: [
        { url: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?w=600&h=800&fit=crop", alt: "Organza Dupatta Set", order: 0 },
      ],
      variants: [
        { size: "S", color: "Ivory", colorHex: "#FFFFF0", stock: 15, sku: "ODS-S-IVR" },
        { size: "M", color: "Ivory", colorHex: "#FFFFF0", stock: 20, sku: "ODS-M-IVR" },
        { size: "L", color: "Ivory", colorHex: "#FFFFF0", stock: 12, sku: "ODS-L-IVR" },
      ],
      collections: [easternFusion?.id],
    },
    {
      name: "Linen Winter Collection",
      slug: "linen-winter-collection",
      description: "Premium linen suit in rich winter tones with wool-blend shawl. Features embroidered neckline with mirror work and a warm pashmina shawl dupatta. Designed for the Pakistani winter season.",
      price: 4800,
      compareAtPrice: 6000,
      status: "published",
      aiTryOnEnabled: true,
      trending: true,
      categoryId: women.id,
      designerId: ayesha.id,
      images: [
        { url: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?w=600&h=800&fit=crop", alt: "Linen Winter Collection", order: 0 },
      ],
      variants: [
        { size: "S", color: "Rust", colorHex: "#BF360C", stock: 18, sku: "LWC-S-RST" },
        { size: "M", color: "Rust", colorHex: "#BF360C", stock: 22, sku: "LWC-M-RST" },
        { size: "L", color: "Rust", colorHex: "#BF360C", stock: 15, sku: "LWC-L-RST" },
      ],
      collections: [casualChic?.id],
    },
    {
      name: "Party Wear Sharara",
      slug: "party-wear-sharara",
      description: "Glamorous sharara set with sequin-encrusted net shirt, wide-leg sharara pants in raw silk, and a net dupatta with pearl spray. The perfect head-turning outfit for weddings and mehndis.",
      price: 12500,
      status: "published",
      aiTryOnEnabled: true,
      featured: true,
      categoryId: women.id,
      designerId: sana.id,
      images: [
        { url: "https://images.unsplash.com/photo-1469334031218-e382a71b716b?w=600&h=800&fit=crop", alt: "Party Wear Sharara", order: 0 },
      ],
      variants: [
        { size: "S", color: "Gold", colorHex: "#B8860B", stock: 10, sku: "PWS-S-GLD" },
        { size: "M", color: "Gold", colorHex: "#B8860B", stock: 12, sku: "PWS-M-GLD" },
        { size: "L", color: "Gold", colorHex: "#B8860B", stock: 8, sku: "PWS-L-GLD" },
      ],
      collections: [formalWear?.id, bridal?.id],
    },

    // ─── Men's ───
    {
      name: "Classic White Shalwar Kameez",
      slug: "classic-white-shalwar-kameez",
      description: "Pristine white cotton shalwar kameez with clean lines and minimalist design. Made from premium Egyptian cotton with French seams. A wardrobe essential for every Pakistani man.",
      price: 2800,
      status: "published",
      aiTryOnEnabled: true,
      trending: true,
      categoryId: men.id,
      designerId: omar.id,
      images: [
        { url: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=800&fit=crop", alt: "Classic White Shalwar Kameez", order: 0 },
      ],
      variants: [
        { size: "S", color: "White", colorHex: "#FFFFFF", stock: 30, sku: "WSK-S-WHT" },
        { size: "M", color: "White", colorHex: "#FFFFFF", stock: 40, sku: "WSK-M-WHT" },
        { size: "L", color: "White", colorHex: "#FFFFFF", stock: 35, sku: "WSK-L-WHT" },
        { size: "XL", color: "White", colorHex: "#FFFFFF", stock: 20, sku: "WSK-XL-WHT" },
      ],
      collections: [casualChic?.id],
    },
    {
      name: "Embroidered Sherwani",
      slug: "embroidered-sherwani",
      description: "Royal sherwani in midnight blue with gold tilla embroidery on the collar, cuffs, and front panel. Crafted from premium jacquard fabric with silk lining. Includes matching churidar pajama.",
      price: 35000,
      compareAtPrice: 45000,
      status: "published",
      aiTryOnEnabled: true,
      featured: true,
      categoryId: men.id,
      designerId: omar.id,
      images: [
        { url: "https://images.unsplash.com/photo-1593030761757-71fae45fa0e7?w=600&h=800&fit=crop", alt: "Embroidered Sherwani", order: 0 },
      ],
      variants: [
        { size: "M", color: "Midnight Blue", colorHex: "#191970", stock: 5, sku: "ESH-M-BLU" },
        { size: "L", color: "Midnight Blue", colorHex: "#191970", stock: 8, sku: "ESH-L-BLU" },
        { size: "XL", color: "Midnight Blue", colorHex: "#191970", stock: 4, sku: "ESH-XL-BLU" },
      ],
      collections: [formalWear?.id, bridal?.id],
    },
    {
      name: "Cotton Kurta Pajama",
      slug: "cotton-kurta-pajama",
      description: "Comfortable cotton kurta with relaxed fit, embroidered placket, and straight-cut pajama. Features subtle tonal thread embroidery on the neckline. Great for casual wear and Friday prayers.",
      price: 3200,
      status: "published",
      aiTryOnEnabled: true,
      trending: true,
      categoryId: men.id,
      designerId: omar.id,
      images: [
        { url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=600&h=800&fit=crop", alt: "Cotton Kurta Pajama", order: 0 },
      ],
      variants: [
        { size: "S", color: "Sky Blue", colorHex: "#87CEEB", stock: 20, sku: "CKP-S-SKY" },
        { size: "M", color: "Sky Blue", colorHex: "#87CEEB", stock: 25, sku: "CKP-M-SKY" },
        { size: "L", color: "Sky Blue", colorHex: "#87CEEB", stock: 20, sku: "CKP-L-SKY" },
        { size: "S", color: "Sage Green", colorHex: "#8FBC8F", stock: 15, sku: "CKP-S-SGE" },
        { size: "M", color: "Sage Green", colorHex: "#8FBC8F", stock: 20, sku: "CKP-M-SGE" },
      ],
      collections: [casualChic?.id, easternFusion?.id],
    },
    {
      name: "Formal Waistcoat Set",
      slug: "formal-waistcoat-set",
      description: "Three-piece formal set featuring a structured waistcoat in jacquard fabric, plain kameez, and tailored shalwar. The waistcoat features antique gold buttons and silk piping. Perfect for nikah ceremonies.",
      price: 8500,
      status: "published",
      aiTryOnEnabled: true,
      categoryId: men.id,
      designerId: omar.id,
      images: [
        { url: "https://images.unsplash.com/photo-1617137968427-85924c800a22?w=600&h=800&fit=crop", alt: "Formal Waistcoat Set", order: 0 },
      ],
      variants: [
        { size: "M", color: "Charcoal", colorHex: "#36454F", stock: 12, sku: "FWS-M-CHA" },
        { size: "L", color: "Charcoal", colorHex: "#36454F", stock: 15, sku: "FWS-L-CHA" },
        { size: "XL", color: "Charcoal", colorHex: "#36454F", stock: 8, sku: "FWS-XL-CHA" },
      ],
      collections: [formalWear?.id],
    },
    {
      name: "Street Style Kurta",
      slug: "street-style-kurta",
      description: "Contemporary short-length kurta with asymmetric hemline and contrast stitching. Made from washed cotton with a lived-in feel. Pairs perfectly with jeans or straight-cut trousers.",
      price: 2200,
      status: "published",
      aiTryOnEnabled: true,
      trending: true,
      categoryId: men.id,
      designerId: hassan.id,
      images: [
        { url: "https://images.unsplash.com/photo-1596783074918-c84cb06531ca?w=600&h=800&fit=crop", alt: "Street Style Kurta", order: 0 },
      ],
      variants: [
        { size: "S", color: "Olive", colorHex: "#556B2F", stock: 25, sku: "SSK-S-OLV" },
        { size: "M", color: "Olive", colorHex: "#556B2F", stock: 30, sku: "SSK-M-OLV" },
        { size: "L", color: "Olive", colorHex: "#556B2F", stock: 22, sku: "SSK-L-OLV" },
        { size: "S", color: "Black", colorHex: "#000000", stock: 20, sku: "SSK-S-BLK" },
        { size: "M", color: "Black", colorHex: "#000000", stock: 25, sku: "SSK-M-BLK" },
      ],
      collections: [streetStyle?.id],
    },

    // ─── Unisex ───
    {
      name: "Pashmina Shawl",
      slug: "pashmina-shawl",
      description: "Hand-woven pashmina shawl from Kashmir with traditional paisley embroidery along the border. Incredibly soft and warm, made from pure pashmina wool. A timeless accessory for winter.",
      price: 6000,
      compareAtPrice: 8500,
      status: "published",
      featured: true,
      categoryId: unisex.id,
      designerId: ayesha.id,
      images: [
        { url: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&h=800&fit=crop", alt: "Pashmina Shawl", order: 0 },
      ],
      variants: [
        { color: "Burgundy", colorHex: "#800020", stock: 15, sku: "PSH-BRG" },
        { color: "Navy", colorHex: "#000080", stock: 12, sku: "PSH-NVY" },
        { color: "Camel", colorHex: "#C19A6B", stock: 18, sku: "PSH-CML" },
      ],
      collections: [easternFusion?.id],
    },
    {
      name: "Handwoven Ajrak Stole",
      slug: "handwoven-ajrak-stole",
      description: "Traditional Sindhi ajrak stole handcrafted using centuries-old block printing technique. Natural dyes in deep indigo and crimson create the iconic geometric patterns. Lightweight and versatile.",
      price: 2000,
      status: "published",
      trending: true,
      categoryId: unisex.id,
      designerId: hassan.id,
      images: [
        { url: "https://images.unsplash.com/photo-1445205170230-053b83016050?w=600&h=800&fit=crop", alt: "Handwoven Ajrak Stole", order: 0 },
      ],
      variants: [
        { color: "Indigo & Red", colorHex: "#4B0082", stock: 30, sku: "AJS-IND" },
        { color: "Blue & White", colorHex: "#4169E1", stock: 25, sku: "AJS-BLU" },
      ],
      collections: [easternFusion?.id, streetStyle?.id],
    },

    // ─── Accessories ───
    {
      name: "Traditional Khussas",
      slug: "traditional-khussas",
      description: "Handcrafted leather khussas with intricate thread embroidery and mirror work. Made by artisans in Multan using traditional cobbling techniques. Comfortable cushioned sole for all-day wear.",
      price: 2800,
      status: "published",
      trending: true,
      categoryId: accessories.id,
      designerId: hassan.id,
      images: [
        { url: "https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=600&h=800&fit=crop", alt: "Traditional Khussas", order: 0 },
      ],
      variants: [
        { size: "38", color: "Tan", colorHex: "#D2691E", stock: 15, sku: "KHS-38-TAN" },
        { size: "39", color: "Tan", colorHex: "#D2691E", stock: 20, sku: "KHS-39-TAN" },
        { size: "40", color: "Tan", colorHex: "#D2691E", stock: 20, sku: "KHS-40-TAN" },
        { size: "41", color: "Tan", colorHex: "#D2691E", stock: 15, sku: "KHS-41-TAN" },
        { size: "42", color: "Tan", colorHex: "#D2691E", stock: 10, sku: "KHS-42-TAN" },
      ],
      collections: [easternFusion?.id],
    },
    {
      name: "Embroidered Velvet Clutch",
      slug: "embroidered-velvet-clutch",
      description: "Luxe velvet clutch bag with hand-embroidered floral motifs and antique gold clasp. Lined with satin, features a detachable chain strap. The perfect accessory for formal Pakistani events.",
      price: 3500,
      status: "published",
      categoryId: accessories.id,
      designerId: sana.id,
      images: [
        { url: "https://images.unsplash.com/photo-1566150905458-1bf1fc113f0d?w=600&h=800&fit=crop", alt: "Embroidered Velvet Clutch", order: 0 },
      ],
      variants: [
        { color: "Maroon", colorHex: "#7B2332", stock: 20, sku: "EVC-MAR" },
        { color: "Emerald", colorHex: "#50C878", stock: 15, sku: "EVC-EMR" },
        { color: "Navy", colorHex: "#000080", stock: 12, sku: "EVC-NVY" },
      ],
      collections: [formalWear?.id],
    },
    {
      name: "Jhumka Earrings Set",
      slug: "jhumka-earrings-set",
      description: "Handcrafted oxidized silver jhumka earrings with intricate filigree work and tiny ghungroo bells. A set of three designs — chandelier, dome, and lotus — versatile enough for both casual and formal looks.",
      price: 1200,
      status: "published",
      trending: true,
      categoryId: accessories.id,
      designerId: sana.id,
      images: [
        { url: "https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=600&h=800&fit=crop", alt: "Jhumka Earrings Set", order: 0 },
      ],
      variants: [
        { color: "Silver", colorHex: "#C0C0C0", stock: 40, sku: "JES-SLV" },
        { color: "Gold-plated", colorHex: "#FFD700", stock: 30, sku: "JES-GLD" },
      ],
      collections: [easternFusion?.id],
    },
  ];

  // Create all products with images, variants, and collection links
  for (const p of products) {
    const { images, variants, collections, ...productData } = p;
    const product = await prisma.product.create({
      data: {
        ...productData,
        images: { create: images },
        variants: { create: variants },
      },
    });

    // Link to collections
    const validCollections = (collections || []).filter((id): id is string => !!id);
    for (const colId of validCollections) {
      await prisma.collectionProduct.create({
        data: { collectionId: colId, productId: product.id },
      });
    }
  }

  // Also delete the old "test" product if it exists
  try {
    await prisma.product.delete({ where: { slug: "test" } });
  } catch { /* doesn't exist */ }

  console.log(`Seeded ${products.length} products and ${designers.length} designers`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
