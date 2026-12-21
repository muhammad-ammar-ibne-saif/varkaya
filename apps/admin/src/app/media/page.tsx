"use client";

import { useEffect, useState, useCallback } from "react";
import { api } from "@/lib/api";
import { Upload, Trash2, Image, Copy, Check, FolderOpen } from "lucide-react";

interface MediaFile {
  id: string;
  filename: string;
  url: string;
  mimeType: string;
  size: number;
  alt: string;
  folder: string;
  uploadedAt: string;
}

export default function MediaPage() {
  const [files, setFiles] = useState<MediaFile[]>([]);
  const [total, setTotal] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState({ done: 0, total: 0 });
  const [dragOver, setDragOver] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState("/");
  const [previewFile, setPreviewFile] = useState<MediaFile | null>(null);

  const loadFiles = useCallback(async () => {
    const params = new URLSearchParams({ folder: selectedFolder, limit: "50" });
    const data = await api<{ files: MediaFile[]; total: number }>(`/api/admin/media?${params}`);
    setFiles(data.files);
    setTotal(data.total);
  }, [selectedFolder]);

  useEffect(() => { loadFiles(); }, [loadFiles]);

  function compressImage(file: File, maxWidth = 1600, quality = 0.8): Promise<File> {
    return new Promise((resolve) => {
      if (!file.type.startsWith("image/") || file.size < 200 * 1024) return resolve(file);
      const img = new window.Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width);
        const canvas = document.createElement("canvas");
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob && blob.size < file.size) {
            resolve(new File([blob], file.name, { type: "image/jpeg" }));
          } else {
            resolve(file);
          }
        }, "image/jpeg", quality);
      };
      img.onerror = () => resolve(file);
      img.src = URL.createObjectURL(file);
    });
  }

  async function uploadFiles(fileList: FileList) {
    setUploading(true);
    setUploadProgress({ done: 0, total: fileList.length });
    const token = localStorage.getItem("varkaya_token");
    const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

    const uploadOne = async (file: File) => {
      const compressed = await compressImage(file);
      const formData = new FormData();
      formData.append("file", compressed);
      formData.append("folder", selectedFolder);
      await fetch(`${API_URL}/api/admin/media/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: formData,
      });
      setUploadProgress((p) => ({ ...p, done: p.done + 1 }));
    };

    const files = Array.from(fileList);
    const batchSize = 3;
    for (let i = 0; i < files.length; i += batchSize) {
      await Promise.all(files.slice(i, i + batchSize).map(uploadOne));
    }

    setUploading(false);
    setUploadProgress({ done: 0, total: 0 });
    loadFiles();
  }

  function handleDrop(e: React.DragEvent) {
    e.preventDefault();
    setDragOver(false);
    if (e.dataTransfer.files.length > 0) {
      uploadFiles(e.dataTransfer.files);
    }
  }

  async function deleteFile(id: string) {
    if (!confirm("Delete this file?")) return;
    await api(`/api/admin/media/${id}`, { method: "DELETE" });
    setFiles((prev) => prev.filter((f) => f.id !== id));
    setTotal((t) => t - 1);
    if (previewFile?.id === id) setPreviewFile(null);
  }

  function copyUrl(file: MediaFile) {
    const url = file.url.startsWith("http") ? file.url : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}${file.url}`;
    navigator.clipboard.writeText(url);
    setCopiedId(file.id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  function formatSize(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  const folders = ["/", "/products", "/carousel", "/designers", "/content"];

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-heading text-3xl font-light text-varkaya-dark">Media Library</h1>
          <p className="text-sm text-gray-500 mt-1">{total} files</p>
        </div>
        <label className="px-4 py-2 bg-varkaya-primary text-white text-sm rounded flex items-center gap-2 hover:opacity-90 cursor-pointer">
          <Upload size={14} /> Upload Files
          <input type="file" multiple accept="image/*" className="hidden" onChange={(e) => e.target.files && uploadFiles(e.target.files)} />
        </label>
      </div>

      {/* Folder tabs */}
      <div className="flex gap-1 mb-4">
        {folders.map((f) => (
          <button
            key={f}
            onClick={() => setSelectedFolder(f)}
            className={`px-3 py-1.5 text-xs rounded flex items-center gap-1.5 ${
              selectedFolder === f
                ? "bg-varkaya-primary text-white"
                : "bg-white border border-gray-200 text-gray-600 hover:border-gray-300"
            }`}
          >
            <FolderOpen size={12} /> {f === "/" ? "All" : f.slice(1)}
          </button>
        ))}
      </div>

      {/* Drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={handleDrop}
        className={`border-2 border-dashed rounded-lg transition-colors mb-6 ${
          dragOver ? "border-varkaya-primary bg-varkaya-primary/5" : "border-gray-200"
        } ${uploading ? "opacity-50 pointer-events-none" : ""}`}
      >
        {files.length === 0 && !uploading ? (
          <div className="text-center py-16">
            <Image size={32} className="mx-auto text-gray-300 mb-3" />
            <p className="text-sm text-gray-400 mb-1">Drag & drop images here</p>
            <p className="text-xs text-gray-300">or click Upload Files above</p>
          </div>
        ) : (
          <div className="grid grid-cols-6 gap-3 p-4">
            {files.map((file) => (
              <div
                key={file.id}
                className="group relative bg-gray-50 rounded overflow-hidden aspect-square cursor-pointer border border-gray-100 hover:border-varkaya-primary/30"
                onClick={() => setPreviewFile(file)}
              >
                {file.mimeType.startsWith("image/") ? (
                  <img
                    src={file.url.startsWith("http") ? file.url : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}${file.url}`}
                    alt={file.alt || file.filename}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Image size={24} className="text-gray-300" />
                  </div>
                )}
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100">
                  <button
                    onClick={(e) => { e.stopPropagation(); copyUrl(file); }}
                    className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-gray-100"
                    title="Copy URL"
                  >
                    {copiedId === file.id ? <Check size={12} className="text-green-600" /> : <Copy size={12} />}
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); deleteFile(file.id); }}
                    className="w-8 h-8 bg-white rounded-full flex items-center justify-center hover:bg-red-50"
                    title="Delete"
                  >
                    <Trash2 size={12} className="text-red-500" />
                  </button>
                </div>
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 p-2">
                  <p className="text-[10px] text-white truncate">{file.filename}</p>
                  <p className="text-[9px] text-white/60">{formatSize(file.size)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        {uploading && (
          <div className="text-center py-8">
            <div className="text-sm text-varkaya-primary mb-2">Uploading {uploadProgress.done}/{uploadProgress.total}...</div>
            <div className="w-48 h-1.5 bg-gray-200 rounded-full mx-auto overflow-hidden">
              <div className="h-full bg-varkaya-primary rounded-full transition-all" style={{ width: `${uploadProgress.total ? (uploadProgress.done / uploadProgress.total) * 100 : 0}%` }} />
            </div>
          </div>
        )}
      </div>

      {/* Preview modal */}
      {previewFile && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-8" onClick={() => setPreviewFile(null)}>
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6">
              {previewFile.mimeType.startsWith("image/") && (
                <img
                  src={previewFile.url.startsWith("http") ? previewFile.url : `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}${previewFile.url}`}
                  alt={previewFile.alt || previewFile.filename}
                  className="max-h-[50vh] mx-auto object-contain mb-4"
                />
              )}
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-gray-400">Filename</span><span>{previewFile.filename}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Size</span><span>{formatSize(previewFile.size)}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Type</span><span>{previewFile.mimeType}</span></div>
                <div className="flex justify-between"><span className="text-gray-400">Folder</span><span>{previewFile.folder}</span></div>
                <div className="flex justify-between items-center">
                  <span className="text-gray-400">URL</span>
                  <button onClick={() => copyUrl(previewFile)} className="text-xs text-varkaya-primary hover:underline flex items-center gap-1">
                    <Copy size={10} /> Copy URL
                  </button>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <button onClick={() => setPreviewFile(null)} className="px-4 py-2 bg-gray-100 text-sm rounded hover:bg-gray-200">Close</button>
                <button onClick={() => deleteFile(previewFile.id)} className="px-4 py-2 bg-red-500 text-white text-sm rounded hover:bg-red-600">Delete</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
