import { imageUrl } from "@/lib/format";
import { blockOf, isCutout, picturesOf } from "@/lib/standard-clothes";

interface Shown { slug: string; images: { url: string }[] }

/** A small picture of a product on its own colour. */
export function ProductThumb({ product, colour, className = "" }: { product: Shown; colour?: string | null; className?: string }) {
  const url = picturesOf(product, colour)[0];
  return (
    <span aria-hidden="true" className={`relative block overflow-hidden ${className}`} style={{ background: blockOf(product, colour) }}>
      {url && <img src={imageUrl(url, 300)} alt="" loading="lazy" className={`absolute inset-0 w-full h-full ${isCutout(url) ? "object-contain p-[3%]" : "object-cover"}`} />}
    </span>
  );
}

/** The large picture of a card. A model hangs on a colour and is worn when someone looks closer. */
export function ProductPicture({ product, colour, alt, className = "" }: { product: Shown; colour?: string | null; alt: string; className?: string }) {
  const [first, second] = picturesOf(product, colour);
  const cut = !!first && isCutout(first);
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ background: blockOf(product, colour) }}>
      {!first && <span className="absolute inset-0 flex items-center justify-center">Photo coming soon</span>}
      {first && <img src={imageUrl(first, 700)} alt={alt} loading="lazy" className={`absolute inset-0 w-full h-full ${second ? "hanging" : ""} ${cut ? "object-contain px-[4%] pt-[5%] pb-[3%] drop-shadow-[14px_18px_16px_rgba(23,24,26,.3)]" : "object-cover"}`} />}
      {second && <img src={imageUrl(second, 700)} alt="" loading="lazy" className={`worn absolute inset-0 w-full h-full ${isCutout(second) ? "object-contain object-bottom" : "object-cover"}`} />}
    </div>
  );
}
