import { api } from "./api";

export interface MediaFile {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  size: number;
  alt: string | null;
  folder: string;
  uploadedAt: string;
}

const MAX_WIDTH = 2000;

/** Makes large photos smaller before upload. Uses WebP, which keeps transparent backgrounds. */
async function compress(file: File): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 300 * 1024) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_WIDTH / bitmap.width);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.85));
    // A browser that cannot write WebP returns a PNG instead, which may be larger than the original.
    if (!blob || blob.size >= file.size) return file;
    const extension = blob.type === "image/webp" ? "webp" : "png";
    return new File([blob], file.name.replace(/\.[^.]+$/, "") + `.${extension}`, { type: blob.type });
  } catch {
    return file;
  }
}

export async function uploadFile(file: File, folder: string): Promise<MediaFile> {
  const form = new FormData();
  form.append("file", await compress(file));
  form.append("folder", folder);
  return api<MediaFile>("/api/admin/media/upload", { method: "POST", body: form });
}

/** Uploads three at a time and reports which files failed instead of dropping them silently. */
export async function uploadFiles(files: File[], folder: string, onProgress?: (done: number) => void) {
  const results: (MediaFile | undefined)[] = [];
  const failed: string[] = [];
  let next = 0;
  let done = 0;
  await Promise.all(Array.from({ length: Math.min(3, files.length) }, async () => {
    while (next < files.length) {
      const i = next++;
      try {
        results[i] = await uploadFile(files[i], folder);
      } catch (err) {
        failed.push(`${files[i].name}: ${err instanceof Error ? err.message : "upload failed"}`);
      }
      onProgress?.(++done);
    }
  }));
  return { uploaded: results.filter((r): r is MediaFile => !!r), failed };
}
