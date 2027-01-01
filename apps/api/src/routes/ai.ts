import { prisma, Prisma } from "@varkaya/database";
import type { RequestHandler } from "express";
import Replicate from "replicate";
import multer from "multer";
import { publicCache } from "../lib/cache";
import { SITE_URL } from "../lib/config";
import { containsText, createRouter, HttpError, parsePagination, queryString } from "../lib/http";
import { tryOnDailyCap, tryOnLimiter } from "../middleware/rate-limit";
import { countProducts, productCardInclude, searchFilter } from "./products";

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

// This model may be used in a shop, and it takes several pictures at once. The one before it was for research only.
const TRY_ON_MODEL = (process.env.TRYON_MODEL || "google/nano-banana") as `${string}/${string}`;
/** A top, a bottom, a scarf and a tie. */
export const MAX_PIECES = 4;

/** Which products were sent: one id in "productId", or several in "productIds" with commas between them. */
export function requestedPieces(body: { productId?: unknown; productIds?: unknown } | undefined): string[] {
  const ids = [body?.productIds, body?.productId].flatMap((v) => (typeof v === "string" ? v.split(",") : [])).map((id) => id.trim()).filter((id) => id && id.length <= 50);
  return [...new Set(ids)];
}

export function tryOnPrompt(names: string[]): string {
  const pieces = names.map((name, i) => `picture ${i + 2} shows "${name.replace(/["\n]/g, " ")}"`).join(", ");
  return [
    "Picture 1 is a photo of a person.", `The other pictures are clothes: ${pieces}.`,
    "Make a realistic photo of the same person wearing all of these clothes together as one outfit.",
    "Keep the face, hair, head covering, skin, body shape, pose, background and light of picture 1 exactly as they are.",
    "Keep the colour, pattern, collar, sleeves and length of every piece as in its picture. Clothes that are not replaced stay as they are in picture 1.",
    "Ignore the mannequin, hanger and background in the pictures of the clothes. Show the person fully dressed from head to toe. Add no text.",
  ].join(" ");
}

/** The type that a browser sends can be anything, so look at how the file begins. */
function isPhoto(file: Buffer) {
  return file.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) // JPG
    || file.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])) // PNG
    || (file.toString("latin1", 0, 4) === "RIFF" && file.toString("latin1", 8, 12) === "WEBP");
}

// Every photo is held in memory until the picture is ready, so only a few can be made at the same time.
const MAX_AT_ONCE = 8;
let running = 0;
const oneOfFew: RequestHandler = (_req, res, next) => {
  if (running >= MAX_AT_ONCE) throw new HttpError(503, "The fitting room is busy. Please try again in a minute.");
  running++;
  res.on("close", () => { running--; });
  next();
};

const checkTryOn: RequestHandler = async (req, res, next) => {
  const ids = requestedPieces(req.body);
  if (!req.file || !ids.length) throw new HttpError(400, "A photo and a product are required");
  if (ids.length > MAX_PIECES) throw new HttpError(400, `Please choose ${MAX_PIECES} pieces at most`);
  if (!isPhoto(req.file.buffer)) throw new HttpError(400, "Please upload a JPG, PNG or WebP photo");

  const [enabled, found] = await Promise.all([
    prisma.aiSetting.findUnique({ where: { key: "tryon_enabled" } }),
    prisma.product.findMany({
      where: { id: { in: ids }, status: "published", aiTryOnEnabled: true },
      include: { images: { orderBy: { order: "asc" }, take: 1 } },
    }),
  ]);
  if (enabled?.value === false) throw new HttpError(503, "The fitting room is closed at the moment");
  // In the order in which they were sent, so the same outfit always asks the same question.
  const garments = ids.flatMap((id) => { const p = found.find((x) => x.id === id); return p?.images[0]?.url ? [{ name: p.name, url: p.images[0].url.startsWith("http") ? p.images[0].url : `${SITE_URL}${p.images[0].url}` }] : []; });
  if (garments.length !== ids.length) throw new HttpError(404, ids.length > 1 ? "One of these pieces cannot be shown on a photo yet" : "This piece cannot be shown on a photo yet");
  if (!process.env.REPLICATE_API_TOKEN) throw new HttpError(503, "The fitting room is not available right now");

  res.locals.garments = garments;
  next();
};

// The daily cap comes after the checks, so only requests that will really cost money count towards it.
aiRouter.post("/try-on", tryOnLimiter, oneOfFew, upload.single("photo"), checkTryOn, tryOnDailyCap, async (req, res) => {
  const file = req.file!;
  const garments = res.locals.garments as { name: string; url: string }[];
  try {
    const output = await new Replicate({ auth: process.env.REPLICATE_API_TOKEN }).run(TRY_ON_MODEL, {
      input: {
        prompt: tryOnPrompt(garments.map((g) => g.name)),
        image_input: [`data:${file.mimetype};base64,${file.buffer.toString("base64")}`, ...garments.map((g) => g.url)],
        aspect_ratio: "match_input_image",
        output_format: "jpg",
      },
    });
    // The SDK returns file objects, whose address is only available through toString()
    const first = Array.isArray(output) ? output[0] : output;
    if (!first) throw new Error("The model returned no picture");
    res.json({ result: String(first), success: true });
  } catch (err) {
    console.error("AI try-on error:", err instanceof Error ? err.message : err);
    throw new HttpError(503, "The picture could not be made. Please try again, or use another photo.");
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

aiRouter.get("/search", publicCache(15), async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 12, 50);
  const query = queryString(req.query.q);
  if (!query) {
    res.json({ products: [], total: 0, page: 1, pages: 0 });
    return;
  }

  const { text, ...parsed } = parseSearch(query);
  const filters: Prisma.ProductWhereInput[] = [];
  if (text) filters.push(await searchFilter(text));
  if (parsed.colors.length) {
    filters.push({
      OR: parsed.colors.flatMap((color) => [
        { variants: { some: { color: containsText(color) } } },
        { name: containsText(color) },
      ]),
    });
  }
  if (parsed.maxPrice) filters.push({ price: { lte: parsed.maxPrice } });
  if (parsed.minPrice) filters.push({ price: { gte: parsed.minPrice } });
  const where: Prisma.ProductWhereInput = { status: "published", AND: filters };

  const [products, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip, take, include: productCardInclude }),
    countProducts(where),
  ]);
  res.json({ products, total, page, pages: Math.ceil(total / take), parsed: { ...parsed, query } });
});

const SUGGESTIONS = 8;

aiRouter.get("/recommendations/:productId", publicCache(60), async (req, res) => {
  const product = await prisma.product.findFirst({
    where: { id: String(req.params.productId), status: "published" },
    select: { id: true, categoryId: true, price: true },
  });
  if (!product) throw new HttpError(404, "Product not found");

  const find = (where: Prisma.ProductWhereInput, skip: string[], take: number) => prisma.product.findMany({
    where: { ...where, status: "published", id: { notIn: skip } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take, include: productCardInclude,
  });
  // The same kind of piece first, and then what costs about as much. Two simple questions are faster than one with "or".
  const similar = product.categoryId ? await find({ categoryId: product.categoryId }, [product.id], SUGGESTIONS) : [];
  const price = Number(product.price);
  const others = similar.length < SUGGESTIONS
    ? await find({ price: { gte: price * 0.7, lte: price * 1.3 } }, [product.id, ...similar.map((p) => p.id)], SUGGESTIONS - similar.length)
    : [];
  res.json({ recommendations: [...similar, ...others] });
});
