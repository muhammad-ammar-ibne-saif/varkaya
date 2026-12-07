import { Router } from "express";
import { prisma } from "@varkaya/database";
import multer from "multer";
import path from "path";
import fs from "fs";

const uploadDir = path.join(process.cwd(), "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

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

  const file = await prisma.mediaFile.create({
    data: {
      filename: req.file.originalname,
      url: `/uploads/${req.file.filename}`,
      mimeType: req.file.mimetype,
      size: req.file.size,
      alt: req.body.alt || "",
      folder: req.body.folder || "/",
      tags: req.body.tags ? JSON.parse(req.body.tags) : [],
    },
  });

  res.status(201).json(file);
});

mediaRouter.delete("/:id", async (req, res) => {
  const file = await prisma.mediaFile.findUnique({ where: { id: req.params.id } });
  if (file) {
    const filePath = path.join(process.cwd(), file.url);
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    await prisma.mediaFile.delete({ where: { id: req.params.id } });
  }
  res.status(204).send();
});
