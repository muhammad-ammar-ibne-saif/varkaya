"use client";

import { Copy, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { useAction, useToast } from "@/components/toast";
import { Button, buttonClass, Empty, Load, Modal, Page, Pager, Tabs } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, imageUrl, plural } from "@/lib/format";
import { MediaFile, uploadFiles } from "@/lib/upload";
import { useLoad } from "@/lib/use-load";

const FOLDERS = [
  { value: "", label: "All" }, { value: "general", label: "General" }, { value: "products", label: "Products" }, { value: "carousel", label: "Hero slides" },
  { value: "collections", label: "Collections" }, { value: "categories", label: "Categories" }, { value: "designers", label: "Designers" }, { value: "content", label: "Website" },
];

const size = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`);

export default function MediaPage() {
  const toast = useToast();
  const { busy, run } = useAction();
  const [folder, setFolder] = useState("");
  const [page, setPage] = useState(1);
  const [progress, setProgress] = useState("");
  const [open, setOpen] = useState<MediaFile | null>(null);
  const state = useLoad<{ files: MediaFile[]; total: number; pages: number }>(`/api/admin/media?${new URLSearchParams({ folder, page: String(page) })}`);

  async function upload(list: FileList) {
    const files = [...list];
    if (files.length === 0) return;
    setProgress(`Uploading 0 of ${files.length}…`);
    const { uploaded, failed } = await uploadFiles(files, folder || "general", (done) => setProgress(`Uploading ${done} of ${files.length}…`));
    setProgress("");
    if (uploaded.length) toast(`${plural(uploaded.length, "file")} uploaded`);
    for (const message of failed) toast(message, "error");
    await state.reload();
  }

  async function remove(file: MediaFile) {
    if (!confirm("Delete this file for good? Pages and products that use it will lose the picture.")) return;
    if (await run(() => api(`/api/admin/media/${file.id}`, { method: "DELETE" }), "File deleted")) setOpen(null);
    await state.reload();
  }

  return (
    <Page wide title="Media library" subtitle={state.data && plural(state.data.total, "file")} actions={
      <label className={`${buttonClass()} cursor-pointer focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-varkaya-primary ${progress ? "opacity-50 pointer-events-none" : ""}`}>
        <Upload size={16} />{progress || "Upload files"}
        <input type="file" multiple accept="image/*,video/mp4" disabled={!!progress} className="sr-only" onChange={(e) => { if (e.target.files) void upload(e.target.files); e.target.value = ""; }} />
      </label>
    }>
      <Tabs value={folder} onChange={(f) => { setFolder(f); setPage(1); }} options={FOLDERS} />
      <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!progress) void upload(e.dataTransfer.files); }}>
        <Load state={state}>
          {({ files, pages }) => (
            <>
              {files.length === 0 && <Empty>No files here yet. Drop pictures on this page to upload them.</Empty>}
              <ul className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
                {files.map((file) => (
                  <li key={file.id}>
                    <button type="button" onClick={() => setOpen(file)} className="block w-full text-left border border-gray-200 rounded overflow-hidden bg-white hover:border-varkaya-primary">
                      <span className="block aspect-square bg-gray-100">{file.mimeType.startsWith("image/") ? <img src={imageUrl(file.url)} alt="" loading="lazy" className="w-full h-full object-cover" /> : <span className="h-full flex items-center justify-center text-xs text-gray-600">Video</span>}</span>
                      <span className="block p-2 text-xs truncate">{file.filename}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <Pager page={page} pages={pages} onChange={setPage} />
            </>
          )}
        </Load>
      </div>
      {open && (
        <Modal title={open.filename} onClose={() => setOpen(null)} wide>
          {open.mimeType.startsWith("image/") ? <img src={imageUrl(open.url)} alt={open.alt ?? ""} className="max-h-[50vh] mx-auto mb-4" /> : <video src={imageUrl(open.url)} controls className="max-h-[50vh] mx-auto mb-4" />}
          <p className="text-sm text-gray-600 mb-4">{size(open.size)}, uploaded {formatDate(open.uploadedAt)}</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => run(() => navigator.clipboard.writeText(imageUrl(open.url)!), "Address copied")}><Copy size={14} />Copy address</Button>
            <Button variant="danger" disabled={busy} onClick={() => remove(open)}><Trash2 size={14} />Delete</Button>
          </div>
        </Modal>
      )}
    </Page>
  );
}
