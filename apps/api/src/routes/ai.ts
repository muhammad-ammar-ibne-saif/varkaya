import { prisma, Prisma } from "@varkaya/database";
import type { RequestHandler } from "express";
import Replicate from "replicate";
import multer from "multer";
import { SITE_URL } from "../lib/config";
import { createRouter, HttpError, parsePagination, queryString } from "../lib/http";
import { tryOnDailyCap, tryOnLimiter } from "../middleware/rate-limit";
import { productCardInclude, searchFilter } from "./products";

export const aiRouter = createRouter();

const PHOTO_MIMES = ["image/jpeg", "image/png", "image/webp"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (PHOTO_MIMES.includes(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, "Please upload a JPG, PNG or WebP photo"));
  },
});

const TRY_ON_MODEL = "cuuupid/idm-vton:0513734a452173b8173e907e3a59d19a36266e55b48528559432bd21c7d7e985";

const checkTryOn: RequestHandler = async (req, res, next) => {
  const productId = queryString(req.body.productId, 50);
  if (!req.file || !productId) throw new HttpError(400, "A photo and a product are required");

  const [settings, product] = await Promise.all([
    prisma.aiSetting.findMany({ where: { key: { in: ["tryon_enabled", "tryon_quality"] } } }),
    prisma.product.findFirst({
      where: { id: productId, status: "published", aiTryOnEnabled: true },
      include: { images: { orderBy: { order: "asc" }, take: 1 } },
    }),
  ]);
  const setting = (key: string) => settings.find((s) => s.key === key)?.value;
  if (setting("tryon_enabled") === false) throw new HttpError(503, "Virtual try-on is switched off at the moment");
  const image = product?.images[0]?.url;
  if (!product || !image) throw new HttpError(404, "Virtual try-on is not available for this product");
  if (!process.env.REPLICATE_API_TOKEN) throw new HttpError(503, "Virtual try-on is not available right now");

  res.locals.steps = { low: 20, medium: 30, high: 40 }[String(setting("tryon_quality"))] ?? 30;
  res.locals.garment = { description: product.name, url: image.startsWith("http") ? image : `${SITE_URL}${image}` };
  next();
};

// The daily cap comes after the checks, so only requests that will really cost money count towards it.
aiRouter.post("/try-on", tryOnLimiter, upload.single("photo"), checkTryOn, tryOnDailyCap, async (req, res) => {
  const file = req.file!;
  const garment = res.locals.garment as { description: string; url: string };
  try {
    const output = await new Replicate({ auth: process.env.REPLICATE_API_TOKEN }).run(TRY_ON_MODEL, {
      input: {
        human_img: `data:${file.mimetype};base64,${file.buffer.toString("base64")}`,
        garm_img: garment.url,
        garment_des: garment.description,
        category: "upper_body",
        seed: 42,
        steps: res.locals.steps as number,
      },
    });
    // The SDK returns file objects, whose address is only available through toString()
    const first = Array.isArray(output) ? output[0] : output;
    res.json({ result: String(first), success: true });
  } catch (err) {
    console.error("AI try-on error:", err instanceof Error ? err.message : err);
    throw new HttpError(503, "Virtual try-on is temporarily unavailable. Please try again later.");
  }
});

const COLORS = ["red", "blue", "green", "black", "white", "pink", "yellow", "maroon", "gold", "beige", "brown", "navy", "cream", "orange", "purple", "grey", "gray", "charcoal", "ivory", "taupe", "camel"];
const CATEGORIES: Record<string, string[]> = {
  formal: ["formal", "wedding", "bridal", "party", "evening", "gala"],
  casual: ["casual", "everyday", "daily", "basic", "simple"],
  summer: ["summer", "light", "cool", "breathable", "cotton", "lawn"],
  winter: ["winter", "warm", "heavy", "wool", "sweater"],
  traditional: ["traditional", "cultural", "ethnic", "desi", "pakistani", "shalwar", "kameez", "kurta", "lehenga", "gharara"],
};
const MAX_PRICE = /\b(?:under|below|less than)\s+(?:rs\.?\s*)?([\d,]+)/i;
const MIN_PRICE = /\b(?:above|over|more than)\s+(?:rs\.?\s*)?([\d,]+)/i;

/** Splits "maroon kurta under 9000" into colour, price limit and the words left to search for. */
export function parseSearch(query: string) {
  const price = (pattern: RegExp) => {
    const n = Number(query.match(pattern)?.[1]?.replace(/,/g, ""));
    return n > 0 && n <= 100_000_000 ? n : undefined;
  };
  const words = query.replace(MAX_PRICE, " ").replace(MIN_PRICE, " ").toLowerCase().split(/[^\p{L}\p{N}-]+/u).filter(Boolean);
  return {
    maxPrice: price(MAX_PRICE),
    minPrice: price(MIN_PRICE),
    colors: COLORS.filter((c) => words.includes(c)),
    categories: Object.keys(CATEGORIES).filter((c) => CATEGORIES[c].some((k) => words.includes(k))),
    text: words.filter((w) => !COLORS.includes(w)).join(" "),
  };
}

aiRouter.get("/search", async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 12, 50);
  const query = queryString(req.query.q);
  if (!query) {
    res.json({ products: [], total: 0, page: 1, pages: 0 });
    return;
  }

  const { text, ...parsed } = parseSearch(query);
  const filters: Prisma.ProductWhereInput[] = [];
  if (text) filters.push(searchFilter(text));
  if (parsed.colors.length) {
    filters.push({
      OR: parsed.colors.flatMap((color) => [
        { variants: { some: { color: { contains: color, mode: "insensitive" as const } } } },
        { name: { contains: color, mode: "insensitive" as const } },
      ]),
    });
  }
  if (parsed.maxPrice) filters.push({ price: { lte: parsed.maxPrice } });
  if (parsed.minPrice) filters.push({ price: { gte: parsed.minPrice } });
  const where: Prisma.ProductWhereInput = { status: "published", AND: filters };

  const [products, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take, include: productCardInclude }),
    prisma.product.count({ where }),
  ]);
  res.json({ products, total, page, pages: Math.ceil(total / take), parsed: { ...parsed, query } });
});

aiRouter.get("/recommendations/:productId", async (req, res) => {
  const product = await prisma.product.findFirst({ where: { id: req.params.productId, status: "published" } });
  if (!product) throw new HttpError(404, "Product not found");
  const price = Number(product.price);
  const recommendations = await prisma.product.findMany({
    where: {
      status: "published",
      id: { not: product.id },
      OR: [
        ...(product.categoryId ? [{ categoryId: product.categoryId }] : []),
        ...(product.designerId ? [{ designerId: product.designerId }] : []),
        { price: { gte: price * 0.7, lte: price * 1.3 } },
      ],
    },
    take: 8,
    include: productCardInclude,
  });
  res.json({ recommendations });
});
