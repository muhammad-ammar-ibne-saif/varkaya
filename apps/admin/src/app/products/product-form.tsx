"use client";

import { ArrowLeft, ArrowRight, Plus, Trash2, Upload } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAction, useToast } from "@/components/toast";
import { Button, buttonClass, Card, ErrorBox, IconButton, Input, inputClass, moveItem, Select, Textarea, Thumb, Toggle } from "@/components/ui";
import { api } from "@/lib/api";
import { slugify } from "@/lib/format";
import { type Fact, type Facts, readFacts, tableRows, tableText } from "@/lib/product-info";
import { uploadFiles } from "@/lib/upload";
import { useLoad } from "@/lib/use-load";

export interface SavedProduct {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: string;
  compareAtPrice: string | null;
  status: string;
  categoryId: string | null;
  aiTryOnEnabled: boolean;
  trending: boolean;
  featured: boolean;
  madeToMeasure?: boolean;
  garmentTable?: string[][] | null;
  details?: { name: string; value: string }[];
  matches?: { match: { id: string } }[];
  images: { url: string; alt: string | null }[];
  variants: { id: string; size: string | null; color: string | null; colorHex: string | null; stock: number; sku: string | null }[];
}

interface Variant { key: string; id?: string; size: string; color: string; colorHex: string; stock: string; stockWas?: number; sku: string }

let nextKey = 0;
const newVariant = (v: Partial<Variant> = {}): Variant => ({ size: "", color: "", colorHex: "#000000", stock: "0", sku: "", ...v, key: `v${++nextKey}` });

export function ProductForm({ saved }: { saved?: SavedProduct }) {
  const router = useRouter();
  const toast = useToast();
  const { busy, run } = useAction();
  const categories = useLoad<{ id: string; name: string }[]>("/api/admin/content/categories");
  const others = useLoad<{ products: { id: string; name: string; slug: string; status: string }[] }>("/api/admin/products?status=all&limit=100");
  const [facts, setFacts] = useState<Facts>(() => readFacts(saved?.details));
  const [garment, setGarment] = useState(() => tableText(saved?.garmentTable));
  const [matches, setMatches] = useState(() => saved?.matches?.map((m) => m.match.id) ?? []);
  const fact = (name: Fact) => ({ value: facts[name] ?? "", onChange: (e: { target: { value: string } }) => setFacts((f) => ({ ...f, [name]: e.target.value })) });

  const [form, setForm] = useState({
    name: saved?.name ?? "", slug: saved?.slug ?? "", description: saved?.description ?? "",
    price: saved ? String(Number(saved.price)) : "", compareAtPrice: saved?.compareAtPrice ? String(Number(saved.compareAtPrice)) : "",
    status: saved?.status ?? "draft", categoryId: saved?.categoryId ?? "",
    aiTryOnEnabled: saved?.aiTryOnEnabled ?? false, trending: saved?.trending ?? false, featured: saved?.featured ?? false, madeToMeasure: saved?.madeToMeasure ?? false,
  });
  // The address of a product people may have bookmarked only changes when it is edited on purpose.
  const [slugEdited, setSlugEdited] = useState(!!saved);
  const [images, setImages] = useState(saved?.images.map((i) => ({ url: i.url, alt: i.alt ?? "" })) ?? []);
  const [variants, setVariants] = useState<Variant[]>(() => saved?.variants.map((v) => newVariant({ id: v.id, size: v.size ?? "", color: v.color ?? "", colorHex: v.colorHex ?? "#000000", stock: String(v.stock), stockWas: v.stock, sku: v.sku ?? "" })) ?? []);
  const [quick, setQuick] = useState({ sizes: "S, M, L, XL", color: "", colorHex: "#000000", stock: "5" });
  const [imageLink, setImageLink] = useState("");
  const [uploading, setUploading] = useState("");
  const [errors, setErrors] = useState<string[]>([]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const setVariant = (key: string, data: Partial<Variant>) => setVariants((list) => list.map((v) => (v.key === key ? { ...v, ...data } : v)));

  async function addFiles(list: FileList) {
    const files = [...list].filter((f) => f.type.startsWith("image/"));
    if (files.length === 0) return toast("Please choose pictures", "error");
    setUploading(`Uploading 0 of ${files.length}…`);
    const { uploaded, failed } = await uploadFiles(files, "products", (done) => setUploading(`Uploading ${done} of ${files.length}…`));
    setImages((prev) => [...prev, ...uploaded.map((m) => ({ url: m.url, alt: "" }))]);
    setUploading("");
    for (const message of failed) toast(message, "error");
  }

  function addSizes() {
    const sizes = [...new Set(quick.sizes.split(",").map((s) => s.trim()).filter(Boolean))];
    const color = quick.color.trim();
    const exists = (size: string) => variants.some((v) => v.size.trim().toLowerCase() === size.toLowerCase() && v.color.trim().toLowerCase() === color.toLowerCase());
    const added = (sizes.length ? sizes : [""]).filter((s) => !exists(s)).map((size) => newVariant({ size, color, colorHex: quick.colorHex, stock: quick.stock || "0" }));
    if (added.length === 0) return toast("These sizes are already in the list", "error");
    setVariants([...variants, ...added]);
  }

  function check(): string[] {
    const found: string[] = [];
    const price = Number(form.price);
    if (!form.name.trim()) found.push("Enter a name.");
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(form.slug)) found.push("The web address may only contain small letters, numbers and dashes.");
    if (!(price > 0)) found.push("Enter a price.");
    if (form.compareAtPrice && !(Number(form.compareAtPrice) > price)) found.push("The price before discount must be higher than the price.");
    if (form.status === "published" && variants.length === 0) found.push("Enter sizes and stock and press \"Add to the list\". Without them the shop shows this product as sold out.");
    const seen = new Set<string>();
    for (const v of variants) {
      const key = `${v.size.trim()}|${v.color.trim()}`.toLowerCase();
      if (seen.has(key)) found.push(`Size ${v.size || "(none)"} in ${v.color || "no colour"} is listed twice.`);
      seen.add(key);
      if (!/^\d+$/.test(v.stock)) found.push(`Stock of ${[v.size, v.color].filter(Boolean).join(" ") || "a size"} must be a whole number.`);
    }
    const rows = tableRows(garment).map((r) => r.length);
    if (rows.length === 1 || new Set(rows).size > 1) found.push("The garment measurements need a line with headings, then one line per size with the same number of values.");
    return found;
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const found = check();
    setErrors(found);
    if (found.length) return window.scrollTo({ top: 0, behavior: "smooth" });
    const body = {
      ...form,
      details: facts,
      matches,
      garmentTable: garment.trim() ? tableRows(garment) : null,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
      images,
      variants: variants.map(({ key: _key, ...v }) => ({ ...v, colorHex: v.color.trim() ? v.colorHex : null, stock: Number(v.stock) })),
    };
    const ok = await run(() => api(saved ? `/api/admin/products/${saved.id}` : "/api/admin/products", { method: saved ? "PUT" : "POST", body }), "Product saved");
    if (ok) router.push("/products");
  }

  const cell = `${inputClass} !py-2`;
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      {errors.length > 0 && <ErrorBox message={errors.join(" ")} />}
      <div className="grid lg:grid-cols-3 gap-5 items-start">
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <Card title="Description">
            <div className="space-y-4">
              <Input label="Name" maxLength={300} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, ...(!slugEdited && { slug: slugify(e.target.value) }) })} />
              <Input label="Web address" className="font-mono" maxLength={300} value={form.slug} hint={saved && form.slug !== saved.slug ? "Old links to this product will stop working." : `/products/${form.slug}`} onChange={(e) => { setSlugEdited(true); set("slug", e.target.value.toLowerCase()); }} />
              <Textarea label="Description" rows={6} maxLength={15000} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </div>
          </Card>

          <Card title="Details and fit">
            <p className="text-sm text-gray-600 mb-4">Shown on the product page. Fabric, fit and sleeve are also filters in the shop, so write them the same way every time.</p>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input label="Fabric" maxLength={200} placeholder="Cotton, Elastane" hint="Separate materials with commas." {...fact("Fabric")} />
              <Select label="Fit" {...fact("Fit")}>{["", "Slim", "Regular", "Straight", "Relaxed", "Wide-leg", ...(facts.Fit && !["Slim", "Regular", "Straight", "Relaxed", "Wide-leg"].includes(facts.Fit) ? [facts.Fit] : [])].map((o) => <option key={o} value={o}>{o || "Not given"}</option>)}</Select>
              <Select label="Sleeve" {...fact("Sleeve")}>{["", "Sleeveless", "Half sleeve", "Full sleeve", ...(facts.Sleeve && !["Sleeveless", "Half sleeve", "Full sleeve"].includes(facts.Sleeve) ? [facts.Sleeve] : [])].map((o) => <option key={o} value={o}>{o || "Not given"}</option>)}</Select>
              <Input label="Season" maxLength={100} placeholder="Summer, Spring" {...fact("Season")} />
              <Input label="Occasion" maxLength={150} placeholder="Work, University" hint="Helps the search." {...fact("Occasion")} />
              <Input label="Model" maxLength={150} placeholder="5 ft 7 in, wears size S" {...fact("Model")} />
              <Input label="Care" maxLength={300} placeholder="Machine wash cold, iron inside out" {...fact("Care")} />
              <Input label="Leaves you within" maxLength={100} placeholder="1–2 business days" {...fact("Dispatch")} />
            </div>
            <Textarea label="Garment measurements in inches" wrapperClass="mt-4" rows={4} className="font-mono" maxLength={1500} placeholder={"Size, Waist, Hips, Inseam\nS, 28, 38, 30\nM, 30, 40, 30"} hint="Of the finished piece, not the body. Headings first, then one line per size." value={garment} onChange={(e) => setGarment(e.target.value)} />
            <fieldset className="mt-4">
              <legend className="text-xs font-medium text-gray-600 mb-1.5">Goes with (Complete the look, up to 5)</legend>
              <div className="max-h-44 overflow-y-auto border border-gray-200 rounded p-3 grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-sm">
                {(others.data?.products ?? []).filter((p) => p.id !== saved?.id && p.status !== "archived").map((p) => (
                  <label key={p.id} className="flex items-center gap-2"><input type="checkbox" checked={matches.includes(p.id)} disabled={!matches.includes(p.id) && matches.length >= 5} onChange={(e) => setMatches(e.target.checked ? [...matches, p.id] : matches.filter((id) => id !== p.id))} />{p.name}{p.status === "draft" && <span className="text-xs text-gray-500">draft</span>}</label>
                ))}
                {others.data && others.data.products.length < 2 && <p className="text-gray-600">Add more products first.</p>}
              </div>
            </fieldset>
            <div className="mt-4"><Toggle label="Can be made to measure" hint="Shows a link to the custom tailoring request." checked={form.madeToMeasure} onChange={(v) => set("madeToMeasure", v)} /></div>
          </Card>

          <Card title="Pictures">
            <p className="text-sm text-gray-600 mb-4">The first picture is the main one. Aim for front, back, full length, a fabric close-up, one on a model and a styled outfit.</p>
            {images.length > 0 && (
              <ul className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-4">
                {images.map((image, i) => (
                  <li key={`${image.url}-${i}`} className="border border-gray-200 rounded p-2">
                    <Thumb url={image.url} className="w-full aspect-[3/4]" />
                    <input aria-label={`Description of picture ${i + 1}`} placeholder="Describe the picture" maxLength={300} value={image.alt} onChange={(e) => setImages(images.map((x, j) => (j === i ? { ...x, alt: e.target.value } : x)))} className={`${cell} mt-2 text-xs`} />
                    <div className="flex justify-between mt-1">
                      <IconButton label={`Move picture ${i + 1} forward`} disabled={i === 0} onClick={() => setImages(moveItem(images, i, i - 1))}><ArrowLeft size={14} /></IconButton>
                      <IconButton label={`Remove picture ${i + 1}`} onClick={() => setImages(images.filter((_, j) => j !== i))} className="!text-red-700"><Trash2 size={14} /></IconButton>
                      <IconButton label={`Move picture ${i + 1} back`} disabled={i === images.length - 1} onClick={() => setImages(moveItem(images, i, i + 1))}><ArrowRight size={14} /></IconButton>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!uploading) void addFiles(e.dataTransfer.files); }} className="block border-2 border-dashed border-gray-300 rounded p-6 text-center text-sm text-gray-600 cursor-pointer hover:border-varkaya-primary focus-within:border-varkaya-primary">
              <Upload size={18} className="mx-auto mb-2" />{uploading || "Choose pictures, or drop them here"}
              <input type="file" multiple accept="image/*" disabled={!!uploading} className="sr-only" onChange={(e) => { if (e.target.files?.length) void addFiles(e.target.files); e.target.value = ""; }} />
            </label>
            <div className="flex gap-2 mt-3">
              <input aria-label="Picture address" placeholder="Or paste a picture address" value={imageLink} onChange={(e) => setImageLink(e.target.value)} className={cell} />
              <Button variant="secondary" disabled={!/^(https?:\/\/|\/)/.test(imageLink.trim())} onClick={() => { setImages([...images, { url: imageLink.trim(), alt: "" }]); setImageLink(""); }}>Add</Button>
            </div>
          </Card>

          <Card title="Sizes, colours and stock">
            {variants.length > 0 ? (
              <div className="overflow-x-auto mb-5">
                <table className="w-full text-sm min-w-[540px]">
                  <thead><tr className="text-left text-xs text-gray-600"><th className="pb-2 font-medium">Size</th><th className="pb-2 font-medium">Colour</th><th className="pb-2 font-medium">Shade</th><th className="pb-2 font-medium">Stock</th><th className="pb-2 font-medium">SKU</th><th><span className="sr-only">Remove</span></th></tr></thead>
                  <tbody>
                    {variants.map((v, i) => (
                      <tr key={v.key}>
                        <td className="pr-2 pb-2"><input aria-label={`Size, row ${i + 1}`} maxLength={50} value={v.size} onChange={(e) => setVariant(v.key, { size: e.target.value })} className={cell} /></td>
                        <td className="pr-2 pb-2"><input aria-label={`Colour, row ${i + 1}`} maxLength={50} value={v.color} onChange={(e) => setVariant(v.key, { color: e.target.value })} className={cell} /></td>
                        <td className="pr-2 pb-2"><input type="color" aria-label={`Shade, row ${i + 1}`} value={v.colorHex} onChange={(e) => setVariant(v.key, { colorHex: e.target.value })} className="w-9 h-9 border border-gray-300 rounded cursor-pointer" /></td>
                        <td className="pr-2 pb-2 w-24"><input type="number" min={0} step={1} aria-label={`Stock, row ${i + 1}`} value={v.stock} onChange={(e) => setVariant(v.key, { stock: e.target.value })} className={cell} /></td>
                        <td className="pr-2 pb-2"><input aria-label={`SKU, row ${i + 1}`} maxLength={100} value={v.sku} onChange={(e) => setVariant(v.key, { sku: e.target.value })} className={cell} /></td>
                        <td className="pb-2"><IconButton label={`Remove row ${i + 1}`} onClick={() => setVariants(variants.filter((x) => x.key !== v.key))} className="!text-red-700"><Trash2 size={16} /></IconButton></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : <p className="text-sm text-gray-600 mb-5">Without any stock the shop shows this product as sold out. For a product in one size, leave the sizes empty and only enter the stock.</p>}
            <fieldset className="bg-gray-50 rounded p-4">
              <legend className="sr-only">Add sizes</legend>
              <div className="grid sm:grid-cols-2 gap-3">
                <Input label="Sizes, separated by commas" value={quick.sizes} onChange={(e) => setQuick({ ...quick, sizes: e.target.value })} />
                <Input label="Colour" placeholder="Black" value={quick.color} onChange={(e) => setQuick({ ...quick, color: e.target.value })} />
                <Input label="Shade" type="color" className="!p-1 h-11 cursor-pointer" value={quick.colorHex} onChange={(e) => setQuick({ ...quick, colorHex: e.target.value })} />
                <Input label="Stock of each" type="number" min={0} value={quick.stock} onChange={(e) => setQuick({ ...quick, stock: e.target.value })} />
              </div>
              <Button variant="secondary" className="mt-3" onClick={addSizes}><Plus size={14} />Add to the list</Button>
            </fieldset>
          </Card>
        </div>

        <div className="space-y-5">
          <Card title="Price">
            <div className="space-y-4">
              <Input label="Price in rupees" type="number" min={0} value={form.price} onChange={(e) => set("price", e.target.value)} />
              <Input label="Price before discount (optional)" type="number" min={0} value={form.compareAtPrice} hint="Shown crossed out, and puts the product on sale." onChange={(e) => set("compareAtPrice", e.target.value)} />
            </div>
          </Card>
          <Card title="Shop">
            <div className="space-y-4">
              <Select label="Status" value={form.status} onChange={(e) => set("status", e.target.value)}><option value="draft">Draft: only visible here</option><option value="published">Published: visible in the shop</option><option value="archived">Archived: no longer sold</option></Select>
              <Select label="Category" value={form.categoryId} onChange={(e) => set("categoryId", e.target.value)}><option value="">None</option>{categories.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
              {categories.error && <ErrorBox message={categories.error} retry={() => void categories.reload()} />}
              <Toggle label="Featured" hint="Appears in the Featured section" checked={form.featured} onChange={(v) => set("featured", v)} />
              <Toggle label="Trending" hint="Appears in the Trending section" checked={form.trending} onChange={(v) => set("trending", v)} />
              <Toggle label="Customers can see it on their photo" hint="In the fitting room. Needs a clear first picture" checked={form.aiTryOnEnabled} onChange={(v) => set("aiTryOnEnabled", v)} />
            </div>
          </Card>
          <div className="flex gap-2">
            <Button type="submit" disabled={busy || !!uploading} className="flex-1">{busy ? "Saving…" : "Save product"}</Button>
            <Link href="/products" className={buttonClass("secondary")}>Cancel</Link>
          </div>
        </div>
      </div>
    </form>
  );
}
