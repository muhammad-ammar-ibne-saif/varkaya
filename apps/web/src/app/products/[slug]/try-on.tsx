"use client";

import { ChevronDown, Shirt, Upload } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { errorMessage, request } from "@/lib/client-api";

const TYPES = ["image/jpeg", "image/png", "image/webp"];

export function TryOn({ productId }: { productId: string }) {
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [working, setWorking] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setResult(null);
    if (!TYPES.includes(file.type)) return setError("Please choose a JPG, PNG or WebP photo.");
    if (file.size > 10 * 1024 * 1024) return setError("This photo is larger than 10 MB. Please choose a smaller one.");
    setError("");
    setPhoto(file);
  }

  async function start() {
    if (!photo) return;
    setWorking(true);
    setError("");
    try {
      const body = new FormData();
      body.append("productId", productId);
      body.append("photo", photo);
      const data = await request<{ result: string }>("/api/ai/try-on", { method: "POST", body });
      setResult(data.result);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setWorking(false);
    }
  }

  return (
    <div className="border border-varkaya-dark/20 mb-6">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="w-full flex items-center justify-between px-4 py-3.5 text-varkaya-primary">
        <span className="flex items-center gap-2 text-sm font-semibold"><Shirt size={17} strokeWidth={1.5} />Preview on me</span>
        <ChevronDown size={17} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-4">
          <p className="text-sm text-varkaya-text-light">Upload a full-body photo to get an idea of how this piece could look on you.</p>
          <div className="grid grid-cols-2 gap-3">
            <label className="relative aspect-[3/4] border-2 border-dashed border-gray-300 overflow-hidden cursor-pointer flex flex-col items-center justify-center text-center p-3 hover:border-varkaya-primary focus-within:border-varkaya-primary">
              {preview ? (
                <>
                  <img src={preview} alt="Your photo" className="absolute inset-0 w-full h-full object-cover" />
                  <span className="absolute bottom-2 px-3 py-1 bg-white/95 text-xs shadow-sm">Change photo</span>
                </>
              ) : (
                <><Upload size={24} strokeWidth={1.5} className="text-varkaya-primary mb-2" /><span className="text-sm">Choose a photo</span></>
              )}
              <input type="file" accept={TYPES.join(",")} disabled={working} onChange={choose} className="sr-only" />
            </label>
            <div aria-live="polite" className="aspect-[3/4] border border-gray-200 overflow-hidden flex items-center justify-center text-center">
              {working ? (
                <div className="px-3">
                  <div className="w-8 h-8 border-2 border-varkaya-primary border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  <p className="text-sm">Creating your picture</p>
                  <p className="text-xs text-varkaya-text-light mt-1">This can take up to a minute</p>
                </div>
              ) : result ? <img src={result} alt="How the outfit could look on you" className="w-full h-full object-cover" /> : <p className="text-xs text-varkaya-text-light px-3">Your picture appears here</p>}
            </div>
          </div>
          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          <button onClick={start} disabled={!photo || working} className="btn-primary w-full">{working ? "Working…" : result ? "Try again" : "Try it on"}</button>
          <p className="text-xs text-varkaya-text-light">Your photo is sent to our AI provider, Replicate, to create the picture. Varkaya does not save it. The picture is an illustration. It does not show the fit or your size. <Link href="/privacy" className="underline">Privacy policy</Link></p>
        </div>
      )}
    </div>
  );
}
