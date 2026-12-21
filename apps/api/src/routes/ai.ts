import { Router } from "express";
import { prisma } from "@varkaya/database";
import Replicate from "replicate";
import multer from "multer";

export const aiRouter = Router();

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

aiRouter.post("/try-on", upload.single("photo"), async (req, res) => {
  try {
    const garmentUrl = req.body.garmentUrl;
    if (!req.file || !garmentUrl) {
      res.status(400).json({ error: "Both a photo upload and garmentUrl are required" });
      return;
    }

    const apiKey = process.env.REPLICATE_API_TOKEN;
    if (!apiKey) {
      res.status(503).json({ error: "AI Try-On service is not configured. Set REPLICATE_API_TOKEN." });
      return;
    }

    const replicate = new Replicate({ auth: apiKey });

    const photoBase64 = `data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;

    const output = await replicate.run("cuuupid/idm-vton:0513734a452173b8173e907e3a59d19a36266e55b48528559432bd21c7d7e985", {
      input: {
        human_img: photoBase64,
        garm_img: garmentUrl,
        garment_des: req.body.garmentDescription || "fashionable outfit",
        category: req.body.category || "upper_body",
        seed: 42,
        steps: 30,
      },
    });

    res.json({ result: output, success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("AI Try-On error:", message);
    if (message.includes("Insufficient credit") || message.includes("402")) {
      res.status(503).json({ error: "AI Try-On service is temporarily unavailable. Please try again later." });
    } else {
      res.status(500).json({ error: `AI processing failed: ${message}` });
    }
  }
});

aiRouter.get("/search", async (req, res) => {
  const { q, page = "1", limit = "12" } = req.query;
  const query = (q as string || "").trim();
  const take = Math.min(Number(limit), 50);
  const skip = (Number(page) - 1) * take;

  if (!query) {
    res.json({ products: [], total: 0, page: 1, pages: 0 });
    return;
  }

  const lowerQuery = query.toLowerCase();
  const colorKeywords = ["red", "blue", "green", "black", "white", "pink", "yellow", "maroon", "gold", "beige", "brown", "navy", "cream", "orange", "purple", "grey", "gray"];
  const categoryKeywords: Record<string, string[]> = {
    formal: ["formal", "wedding", "bridal", "party", "evening", "gala"],
    casual: ["casual", "everyday", "daily", "basic", "simple"],
    summer: ["summer", "light", "cool", "breathable", "cotton"],
    winter: ["winter", "warm", "heavy", "wool", "sweater"],
    traditional: ["traditional", "cultural", "ethnic", "desi", "pakistani", "shalwar", "kameez", "kurta", "lehenga", "gharara"],
  };

  const detectedColors = colorKeywords.filter((c) => lowerQuery.includes(c));
  const detectedCategories: string[] = [];
  for (const [cat, keywords] of Object.entries(categoryKeywords)) {
    if (keywords.some((k) => lowerQuery.includes(k))) detectedCategories.push(cat);
  }

  const priceMatch = lowerQuery.match(/under\s+(?:rs\.?\s*)?(\d+)/i) || lowerQuery.match(/below\s+(?:rs\.?\s*)?(\d+)/i);
  const maxPrice = priceMatch ? Number(priceMatch[1]) : undefined;
  const minPriceMatch = lowerQuery.match(/above\s+(?:rs\.?\s*)?(\d+)/i) || lowerQuery.match(/over\s+(?:rs\.?\s*)?(\d+)/i);
  const minPrice = minPriceMatch ? Number(minPriceMatch[1]) : undefined;

  const conditions: Record<string, unknown>[] = [
    { name: { contains: query } },
    { description: { contains: query } },
    { category: { name: { contains: query } } },
    { designer: { name: { contains: query } } },
  ];

  if (detectedColors.length > 0) {
    conditions.push({ variants: { some: { color: { in: detectedColors } } } });
  }

  const where: Record<string, unknown> = {
    status: "published",
    OR: conditions,
  };

  if (maxPrice) where.price = { ...(where.price as object || {}), lte: maxPrice };
  if (minPrice) where.price = { ...(where.price as object || {}), gte: minPrice };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      include: {
        images: { orderBy: { order: "asc" }, take: 1 },
        category: { select: { name: true, slug: true } },
        designer: { select: { name: true, slug: true } },
        variants: { select: { size: true, color: true, colorHex: true, stock: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  res.json({
    products,
    total,
    page: Number(page),
    pages: Math.ceil(total / take),
    parsed: { colors: detectedColors, categories: detectedCategories, maxPrice, minPrice, query },
  });
});

aiRouter.get("/recommendations/:productId", async (req, res) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.productId },
      include: { category: true, designer: true },
    });

    if (!product) {
      res.status(404).json({ error: "Product not found" });
      return;
    }

    const recommendations = await prisma.product.findMany({
      where: {
        status: "published",
        id: { not: product.id },
        OR: [
          product.categoryId ? { categoryId: product.categoryId } : {},
          product.designerId ? { designerId: product.designerId } : {},
          { price: { gte: Number(product.price) * 0.7, lte: Number(product.price) * 1.3 } },
        ].filter((c) => Object.keys(c).length > 0),
      },
      take: 8,
      include: {
        images: { orderBy: { order: "asc" }, take: 1 },
        category: { select: { name: true, slug: true } },
        designer: { select: { name: true, slug: true } },
      },
    });

    res.json({ recommendations });
  } catch (err) {
    console.error("Recommendations error:", err);
    res.status(500).json({ error: "Failed to get recommendations" });
  }
});
