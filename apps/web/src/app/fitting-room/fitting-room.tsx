"use client";

import { X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Giant } from "@/components/stage";
import { ProductThumb } from "@/components/product-picture";
import { TellMe } from "@/components/tell-me";
import { Turning } from "@/components/turning";
import { errorMessage, request } from "@/lib/client-api";
import { formatPrice, imageUrl } from "@/lib/format";
import { COLLARS, type FittingPiece, frameOf, type Picks, samePicks, type Slot, stripOf } from "@/lib/fitting";
import { cartItem, isComingSoon, sizesIn } from "@/lib/product";
import { shrinkPhoto } from "@/lib/shrink-photo";
import { cutout, isCutout, PIECES, picturesOf } from "@/lib/standard-clothes";
import { useAddToCart } from "@/lib/use-add-to-cart";

const TABS: { label: string; slots: Slot[] }[] = [{ label: "Tops", slots: ["top"] }, { label: "Bottoms", slots: ["bottom"] }, { label: "Scarf and tie", slots: ["scarf", "tie"] }];
const SLOTS: Slot[] = ["top", "bottom", "scarf", "tie"];
const MAX_LOOKS = 3;
const TYPES = ["image/jpeg", "image/png", "image/webp"];

/** With a picture it was made from a photo. Without one it is worn by our model. */
interface Look { picks: Picks; picture?: string }
const nameOf = (p: FittingPiece) => (p.colour ? `${p.product.name}, ${p.colour.toLowerCase()}` : p.product.name);

export function FittingRoom({ pieces, wanted }: { pieces: FittingPiece[]; wanted: string[] }) {
  const { add, added } = useAddToCart();
  const first = useMemo(() => {
    const picks: Picks = {};
    for (const slug of wanted) { const p = pieces.find((x) => x.product.slug === slug); if (p) picks[p.slot] ??= p; }
    if (!Object.keys(picks).length) { const top = pieces.find((p) => p.slot === "top"); if (top) picks.top = top; }
    return picks;
  }, [pieces, wanted]);
  const [picks, setPicks] = useState<Picks>(first);
  const [tab, setTab] = useState(0);
  const [who, setWho] = useState<"nobody" | "model" | "photo">("nobody");
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [looks, setLooks] = useState<Look[]>([]);
  const [at, setAt] = useState(-1);
  const [before, setBefore] = useState(false);
  const [working, setWorking] = useState(false);
  const [sizes, setSizes] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const mirror = useRef<HTMLDivElement>(null);
  const alive = useRef(true);

  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);

  const photos = pieces.some((p) => p.photo);
  const collar = !picks.top || picks.top.model === undefined || COLLARS.includes(picks.top.model);
  const chosen = SLOTS.flatMap((s) => (picks[s] && (s !== "tie" || collar) ? [picks[s]!] : []));
  const now: Picks = collar ? picks : { ...picks, tie: undefined };
  const total = chosen.reduce((sum, p) => sum + Number(p.product.price), 0);
  const look = looks[at];
  const made = !!look && samePicks(look.picks, now);
  const soon = chosen.some((p) => isComingSoon(p.product));
  const sizeKey = (p: FittingPiece) => p.key;
  const variantOf = (p: FittingPiece) => { const all = sizesIn(p.product, p.colour); return all.length === 1 ? all[0] : all.find((v) => v.id === sizes[sizeKey(p)]); };

  function pick(p: FittingPiece) {
    if (p.slot === "tie" && !collar) return;
    setNote("");
    setPicks({ ...picks, [p.slot]: picks[p.slot]?.key === p.key ? undefined : p });
  }

  async function choosePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!TYPES.includes(file.type)) return setNote("Please choose a JPG, PNG or WebP photo.");
    try {
      const small = await shrinkPhoto(file);
      setPhoto({ file: small, url: URL.createObjectURL(small) });
      setWho("photo");
      setLooks([]);
      setAt(-1);
      setNote("");
    } catch {
      setNote("This photo could not be read. Please choose another one.");
    }
  }

  function keep(next: Look) {
    const all = [...looks, next].slice(-MAX_LOOKS);
    setLooks(all);
    setAt(all.length - 1);
    setBefore(false);
  }

  async function dress() {
    if (!chosen.length || working) return;
    if (who === "nobody") return setNote(photos ? "Add a photo in the mirror first, or use our model." : "Choose our model in the mirror first.");
    const missing = chosen.filter((p) => (who === "model" ? p.model === undefined : !p.photo));
    if (missing.length) return setNote(`${missing.map((p) => p.product.name).join(" and ")} can only be shown on ${who === "model" ? "your photo" : "our model"}.`);
    setNote("");
    setWorking(true);
    mirror.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    try {
      if (who === "model") {
        // The pictures of our model are ready. A short moment in front of the mirror shows that something changes.
        await new Promise((done) => setTimeout(done, 900));
        if (alive.current) keep({ picks: now });
      } else {
        const body = new FormData();
        body.append("productIds", chosen.map((p) => p.product.id).join(","));
        body.append("photo", photo!.file);
        const { result } = await request<{ result: string }>("/api/ai/try-on", { method: "POST", body });
        if (alive.current) keep({ picks: now, picture: result });
      }
    } catch (err) {
      setNote(errorMessage(err));
    } finally {
      if (alive.current) setWorking(false);
    }
  }

  function addAll() {
    const missing = chosen.filter((p) => !variantOf(p));
    if (missing.length) return setNote(`Please choose a size for ${missing.map((p) => p.product.name).join(" and ")}.`);
    setNote("");
    void add(chosen.map((p) => cartItem(p.product, variantOf(p)!)), mirror.current);
  }

  const model = (p: Picks) => <Turning strip={stripOf(p)} frames={20} frame={frameOf(p)} className="absolute left-1/2 bottom-2 h-[95%] aspect-[360/783] -translate-x-1/2" />;
  const plain = "inline-flex items-center justify-center min-h-12 px-4 bg-varkaya-cream text-varkaya-dark font-medium hover:bg-white";
  const upload = (label: string, camera: boolean, className = "") => (
    <label className={`${plain} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-white focus-within:outline-offset-2 ${className}`}>{label}<input type="file" accept={TYPES.join(",")} {...(camera && { capture: "user" as const })} onChange={choosePhoto} className="sr-only" /></label>
  );
  const shown = TABS[tab].slots.flatMap((s) => pieces.filter((p) => p.slot === s));

  return (
    <div className="relative max-w-[1680px] mx-auto pt-[calc(var(--header-h)+0.75rem)] lg:pt-[calc(var(--header-h)+1.25rem)] lg:pb-14 lg:px-12 lg:grid lg:grid-cols-[minmax(290px,330px)_minmax(0,1fr)_minmax(330px,380px)] lg:gap-8 lg:items-end">
      <div className="px-5 sm:px-8 lg:px-0 lg:col-start-1 lg:row-start-1 lg:self-start lg:hidden"><Giant as="p" max={70} className="mb-5">Fitting room</Giant></div>

      {/* The mirror */}
      <div className="px-5 sm:px-8 lg:px-0 lg:col-start-2 lg:row-start-1">
        <div ref={mirror} className="mirror relative w-full max-w-[540px] h-[560px] lg:h-[max(560px,min(812px,calc(100svh-260px)))] mx-auto overflow-hidden">
          <div className={`absolute inset-0 transition-[filter] duration-500 ${working ? "blur-[5px] brightness-[.85]" : ""}`}>
            {who === "photo" && photo ? <img src={photo.url} alt="Your photo" className="absolute inset-0 w-full h-full object-contain bg-block-night" /> : model({})}
          </div>
          {look && !before && !working && (
            <div key={at} className="mirror-wall animate-pour absolute inset-0">
              {look.picture ? <img src={look.picture} alt="The outfit you chose, on your photo" className="absolute inset-0 w-full h-full object-contain bg-block-night" /> : <><span className="sr-only">Our model wears the outfit you chose</span>{model(look.picks)}</>}
            </div>
          )}
          {who === "nobody" && (
            <div className="absolute inset-0 flex flex-col justify-end gap-2 p-[18px] lg:p-8 bg-gradient-to-t from-block-night/90 from-35% to-block-night/10">
              <h2 className="text-[30px] lg:text-[44px] leading-none font-medium tracking-[-0.04em]">Step in front of the mirror</h2>
              {photos ? (
                <>
                  <p className="text-[17px] mt-1 mb-2">One photo, head to toe, in good light.</p>
                  <div className="grid grid-cols-2 gap-2">{upload("Take a photo", true, "lg:!hidden")}{upload("Choose a photo", false, "lg:col-span-2")}</div>
                </>
              ) : <p className="text-[17px] mt-1 mb-2">See how the pieces go together.</p>}
              <button type="button" onClick={() => { setWho("model"); setNote(""); }} className={photos ? "min-h-12 border border-white font-medium hover:bg-white/10" : plain}>{photos ? "Use our model instead" : "Use our model"}</button>
              {photos && <p className="text-sm leading-snug mt-1.5">Your photo goes to our AI provider to make the picture. Varkaya does not save it. Use only a photo of yourself, or of someone who agreed. <Link href="/privacy" className="underline">Privacy</Link></p>}
            </div>
          )}
          {working && (
            <>
              <span aria-hidden="true" className="animate-scan absolute inset-x-[-10%] top-0 h-[34%] bg-gradient-to-b from-[#ffe2be]/0 via-[#ffe2be]/80 via-85% to-white/0" />
              <p role="status" className="absolute inset-x-0 bottom-0 p-4 text-center text-lg bg-block-night/85">{who === "photo" ? "Dressing you. This can take up to a minute." : "Changing the outfit"}</p>
            </>
          )}
          {who !== "nobody" && !working && (
            <>
              <span className="absolute left-0 top-0 px-3 py-1.5 bg-varkaya-cream text-varkaya-dark text-sm">{look && !before ? `Look ${at + 1}${look.picture ? ", made by AI" : ""}` : who === "photo" ? "Your photo" : "Our model"}</span>
              <div className="absolute inset-x-3 bottom-3 flex justify-between gap-2">
                {look ? <button type="button" onClick={() => setBefore(!before)} className={plain}>{before ? "Show the outfit" : "Show before"}</button> : <span />}
                <button type="button" onClick={() => { setWho("nobody"); setLooks([]); setAt(-1); setPhoto(null); }} className={plain}>Start again</button>
              </div>
            </>
          )}
        </div>
        <div role="group" aria-label="Your looks" className="flex justify-center gap-2.5 mt-5 lg:mt-7">
          {Array.from({ length: MAX_LOOKS }, (_, i) => {
            const l = looks[i];
            return (
              <button key={i} type="button" disabled={!l || working} onClick={() => { setAt(i); setPicks(l.picks); setBefore(false); setNote(""); }} aria-pressed={at === i} className={`relative w-20 h-[104px] overflow-hidden border-2 text-[15px] ${at === i ? "border-white" : "border-white/40"} ${l ? "mirror-wall" : ""}`}>
                {l && (l.picture ? <img src={l.picture} alt="" className="absolute inset-0 w-full h-full object-cover object-top" /> : <Turning strip={stripOf(l.picks)} frames={20} frame={frameOf(l.picks)} className="absolute left-1/2 top-1 h-[170px] aspect-[360/783] -translate-x-1/2" />)}
                <span className={`absolute inset-x-0 bottom-0 py-0.5 ${l ? "bg-varkaya-cream text-varkaya-dark" : ""}`}>Look {i + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* The clothes */}
      <div className="lg:col-start-1 lg:row-start-1 lg:self-start mt-8 lg:mt-0">
        <p aria-hidden="true" className="hidden lg:block giant !whitespace-normal text-[min(8vw,112px)] -ml-1.5 mt-5 mb-9">Fitting room</p>
        <div className="lg:bg-block-night lg:p-5">
          <div role="group" aria-label="Kind of piece" className="flex gap-5 px-5 sm:px-8 lg:px-0 mb-4">
            {TABS.map((t, i) => <button key={t.label} type="button" onClick={() => setTab(i)} aria-pressed={tab === i} className={`min-h-[46px] border-b-[3px] text-[19px] font-medium tracking-[-0.02em] ${tab === i ? "border-white" : "border-transparent hover:border-white/40"}`}>{t.label}</button>)}
          </div>
          <ul className="flex gap-2.5 overflow-x-auto [scrollbar-width:none] px-5 sm:px-8 pb-1.5 lg:grid lg:grid-cols-2 lg:gap-y-3 lg:px-0 lg:max-h-[620px] lg:overflow-y-auto">
            {shown.map((p) => {
              const on = now[p.slot]?.key === p.key;
              const url = p.key in PIECES ? cutout(p.key) : picturesOf(p.product)[0];
              return (
                <li key={p.key} className="flex-none w-32 lg:w-auto">
                  <button type="button" onClick={() => pick(p)} disabled={p.slot === "tie" && !collar} aria-pressed={on} className="block w-full text-left text-[15px] leading-snug disabled:opacity-50">
                    <span className={`relative block h-[140px] lg:h-[150px] overflow-hidden mb-2 ${on ? "bg-[#E9E4DC] ring-4 ring-inset ring-white" : "bg-[#CFC9C0]"}`}>{url && <img src={imageUrl(url, 400)} alt="" loading="lazy" className={`absolute inset-0 w-full h-full ${isCutout(url) ? "object-contain p-2" : "object-cover"}`} />}</span>
                    {nameOf(p)}<br />{formatPrice(p.product.price)}
                  </button>
                </li>
              );
            })}
          </ul>
          {tab === 2 && !collar && <p className="px-5 sm:px-8 lg:px-0 mt-3 text-[15px]">A tie needs a shirt with a collar.</p>}
          {!shown.length && <p className="px-5 sm:px-8 lg:px-0 py-4">New pieces are on their way.</p>}
        </div>
      </div>

      {/* What was chosen */}
      <div className="relative bg-varkaya-cream text-varkaya-dark px-[18px] sm:px-8 lg:px-6 py-6 mt-8 lg:mt-0 lg:col-start-3 lg:row-start-1">
        <h2 className="text-[26px] font-medium tracking-[-0.03em] mb-1.5">Your look</h2>
        {!chosen.length && <p className="text-varkaya-text-light">Choose a piece to begin.</p>}
        <ul>
          {chosen.map((p) => {
            const all = sizesIn(p.product, p.colour);
            return (
              <li key={p.key} className="grid grid-cols-[44px_1fr_auto_44px] gap-2.5 items-center min-h-[72px] border-b border-varkaya-dark/20">
                <ProductThumb product={p.product} colour={p.colour} className="h-[54px]" />
                <span className="leading-snug"><Link href={`/products/${p.product.slug}`} className="hover:underline underline-offset-4">{nameOf(p)}</Link><br /><span className="text-varkaya-text-light">{formatPrice(p.product.price)}</span></span>
                {all.length > 1 ? <select aria-label={`Size of ${p.product.name}`} value={sizes[sizeKey(p)] ?? ""} onChange={(e) => setSizes({ ...sizes, [sizeKey(p)]: e.target.value })} className="h-11 px-2 border border-varkaya-dark/40 bg-white"><option value="">Size</option>{all.map((v) => <option key={v.id} value={v.id}>{v.size ?? "One size"}</option>)}</select> : <span />}
                <button type="button" onClick={() => pick(p)} aria-label={`Take ${p.product.name} out`} className="w-11 h-11 flex items-center justify-center"><X size={20} strokeWidth={1.5} /></button>
              </li>
            );
          })}
        </ul>
        <div className="flex justify-between items-center my-3"><span className="text-varkaya-text-light">{chosen.length} {chosen.length === 1 ? "piece" : "pieces"}</span><Link href="/size-guide" className="py-2 underline underline-offset-4">Get my size</Link></div>
        <button type="button" onClick={dress} disabled={!chosen.length || working || made} className={`w-full min-h-16 mb-2 text-lg font-medium ${!chosen.length || working || made ? "bg-varkaya-dark/10 text-varkaya-text-light" : "bg-varkaya-dark text-white hover:opacity-90"}`}>{working ? "One moment" : made ? "This is your look" : "See it on me"}</button>
        {soon ? <TellMe total={total} /> : <button type="button" onClick={addAll} disabled={!chosen.length} className="buy-button"><span>{added ? "Added to cart" : chosen.length > 1 ? "Add the outfit" : "Add to cart"}</span><span className="tabular-nums">{formatPrice(total)}</span></button>}
        <p role="status" className="mt-3 min-h-6">{note}</p>
        <p className="text-sm leading-snug text-varkaya-text-light">The picture is an illustration. It does not show the fit or your size.</p>
      </div>
      <h1 className="sr-only">Fitting room</h1>
    </div>
  );
}
