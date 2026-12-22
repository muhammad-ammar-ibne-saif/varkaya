import { prisma } from "@varkaya/database";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";
import { createRouter, HttpError, parsePagination } from "../lib/http";

const ALLOWED_MIMES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "video/mp4"];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIMES.includes(file.mimetype)) cb(null, true);
    else cb(new HttpError(400, "This file type is not allowed. Use JPG, PNG, WebP, GIF, SVG or MP4."));
  },
});

// The SDK reads CLOUDINARY_URL by itself. Passing undefined values here would erase it.
if (process.env.CLOUDINARY_CLOUD_NAME) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

function uploadToCloudinary(buffer: Buffer, folder: string): Promise<{ secure_url: string; bytes: number }> {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream(
        { folder: `varkaya/${folder}`, resource_type: "auto", quality: "auto", fetch_format: "auto", transformation: [{ width: 2000, crop: "limit" }] },
        (error, result) => (error || !result ? reject(error ?? new Error("Upload failed")) : resolve(result))
      )
      .end(buffer);
  });
}

/** "/products", "products" and "Products/" are one folder. An empty result means no folder. */
function folderName(value: unknown): string {
  return typeof value === "string" ? value.replace(/[^a-zA-Z0-9_-]/g, "").toLowerCase().slice(0, 50) : "";
}

export const mediaRouter = createRouter();

mediaRouter.get("/", async (req, res) => {
  const { page, take, skip } = parsePagination(req.query, 24, 100);
  const folder = folderName(req.query.folder);
  // Older uploads were saved with a leading slash.
  const where = folder ? { folder: { in: [folder, `/${folder}`] } } : {};

  const [files, total] = await Promise.all([
    prisma.mediaFile.findMany({ where, orderBy: { uploadedAt: "desc" }, skip, take }),
    prisma.mediaFile.count({ where }),
  ]);
  res.json({ files, total, page, pages: Math.ceil(total / take) });
});

mediaRouter.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) throw new HttpError(400, "No file provided");
  if (!cloudinary.config().cloud_name) throw new HttpError(503, "Image hosting is not configured. Set the Cloudinary variables on the API service.");

  const folder = folderName(req.body.folder) || "general";
  let result;
  try {
    result = await uploadToCloudinary(req.file.buffer, folder);
  } catch (err) {
    console.error("Upload error:", (err as { message?: string })?.message ?? err);
    throw new HttpError(502, "The image could not be uploaded. Please try again.");
  }

  res.status(201).json(await prisma.mediaFile.create({
    data: {
      filename: req.file.originalname.slice(0, 255),
      url: result.secure_url,
      mimeType: req.file.mimetype,
      size: result.bytes,
      alt: String(req.body.alt || "").slice(0, 300),
      folder,
    },
  }));
});

mediaRouter.delete("/:id", async (req, res) => {
  const file = await prisma.mediaFile.findUnique({ where: { id: req.params.id } });
  if (!file) throw new HttpError(404, "File not found");

  const path = file.url.includes("res.cloudinary.com") ? file.url.split("/upload/")[1] : undefined;
  if (path) {
    const publicId = decodeURIComponent(path.replace(/^v\d+\//, "").replace(/\.[^.]+$/, ""));
    await cloudinary.uploader
      .destroy(publicId, { resource_type: file.mimeType.startsWith("video/") ? "video" : "image" })
      .catch((err) => console.error("Cloudinary delete failed:", err?.message ?? err));
  }
  await prisma.mediaFile.delete({ where: { id: file.id } });
  res.status(204).send();
});
