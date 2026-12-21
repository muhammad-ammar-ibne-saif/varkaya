import { Router } from "express";
import { prisma } from "@varkaya/database";
import multer from "multer";
import { v2 as cloudinary } from "cloudinary";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function uploadToCloudinary(buffer: Buffer, folder: string): Promise<{ secure_url: string; public_id: string; bytes: number }> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder: `varkaya/${folder}`, resource_type: "auto", quality: "auto", fetch_format: "auto", transformation: [{ width: 2000, crop: "limit" }] },
      (error, result) => {
        if (error || !result) return reject(error || new Error("Upload failed"));
        resolve({ secure_url: result.secure_url, public_id: result.public_id, bytes: result.bytes });
      }
    );
    stream.end(buffer);
  });
}

export const mediaRouter = Router();

mediaRouter.get("/", async (req, res) => {
  const { folder, page = "1", limit = "24" } = req.query;
  const take = Math.min(Number(limit), 50);
  const skip = (Number(page) - 1) * take;

  const where: Record<string, unknown> = {};
  if (folder) where.folder = folder;

  const [files, total] = await Promise.all([
    prisma.mediaFile.findMany({ where, orderBy: { uploadedAt: "desc" }, skip, take }),
    prisma.mediaFile.count({ where }),
  ]);

  res.json({ files, total });
});

mediaRouter.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: "No file provided" });
    return;
  }

  const folder = req.body.folder || "general";

  if (!process.env.CLOUDINARY_CLOUD_NAME) {
    res.status(503).json({ error: "Image hosting is not configured. Set CLOUDINARY env vars." });
    return;
  }

  try {
    const result = await uploadToCloudinary(req.file.buffer, folder);

    const file = await prisma.mediaFile.create({
      data: {
        filename: req.file.originalname,
        url: result.secure_url,
        mimeType: req.file.mimetype,
        size: result.bytes,
        alt: req.body.alt || "",
        folder: folder,
        tags: req.body.tags || "",
      },
    });

    res.status(201).json(file);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("Upload error:", message);
    res.status(500).json({ error: `Failed to upload image: ${message}` });
  }
});

mediaRouter.delete("/:id", async (req, res) => {
  const file = await prisma.mediaFile.findUnique({ where: { id: req.params.id } });
  if (file) {
    if (file.url.includes("cloudinary.com")) {
      const parts = file.url.split("/upload/");
      if (parts[1]) {
        const publicId = parts[1].replace(/^v\d+\//, "").replace(/\.[^.]+$/, "");
        try { await cloudinary.uploader.destroy(publicId); } catch {}
      }
    }
    await prisma.mediaFile.delete({ where: { id: req.params.id } });
  }
  res.status(204).send();
});
