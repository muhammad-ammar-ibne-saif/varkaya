import { fetchProducts } from "@/lib/api";

interface Product {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  aiTryOnEnabled: boolean;
  images: { url: string; alt: string | null }[];
  category: { name: string; slug: string } | null;
  designer: { name: string; slug: string; university: string | null } | null;
  variants: { id: string; size: string | null; color: string | null; colorHex: string | null; stock: number }[];
}

export default async function ProductDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await fetchProducts<Product>(`/${slug}`);

  const sizes = [...new Set(product.variants.map((v) => v.size).filter(Boolean))];
  const colors = product.variants
    .filter((v) => v.color)
    .reduce((acc, v) => {
      if (!acc.find((c) => c.color === v.color)) acc.push({ color: v.color!, hex: v.colorHex || "#000" });
      return acc;
    }, [] as { color: string; hex: string }[]);

  const discount = product.compareAtPrice
    ? Math.round(((Number(product.compareAtPrice) - Number(product.price)) / Number(product.compareAtPrice)) * 100)
    : null;

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      <div className="grid grid-cols-2 gap-12">
        {/* Images */}
        <div className="space-y-4">
          {product.images.length > 0 ? (
            <>
              <div className="aspect-[3/4] bg-gray-100 overflow-hidden">
                <img src={product.images[0].url} alt={product.images[0].alt || product.name} className="w-full h-full object-cover" />
              </div>
              <div className="grid grid-cols-4 gap-3">
                {product.images.slice(1).map((img, i) => (
                  <div key={i} className="aspect-square bg-gray-100 overflow-hidden cursor-pointer hover:opacity-80 transition-opacity">
                    <img src={img.url} alt={img.alt || product.name} className="w-full h-full object-cover" />
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="aspect-[3/4] bg-gray-100 flex items-center justify-center text-gray-400 text-sm">No image</div>
          )}
        </div>

        {/* Details */}
        <div>
          {product.category && (
            <div className="text-[10px] tracking-[0.15em] uppercase text-varkaya-primary mb-2">{product.category.name}</div>
          )}
          <h1 className="font-heading text-4xl font-light mb-2">{product.name}</h1>
          {product.designer && (
            <div className="text-sm text-varkaya-text-light mb-6">
              Designed by <span className="font-medium text-varkaya-text">{product.designer.name}</span>
              {product.designer.university && <span> · {product.designer.university}</span>}
            </div>
          )}

          <div className="flex items-baseline gap-3 mb-8">
            <span className="text-2xl font-semibold">Rs. {Number(product.price).toLocaleString()}</span>
            {product.compareAtPrice && (
              <>
                <span className="text-lg text-varkaya-text-light line-through">
                  Rs. {Number(product.compareAtPrice).toLocaleString()}
                </span>
                <span className="px-2 py-0.5 bg-varkaya-green/10 text-varkaya-green text-xs font-medium">
                  {discount}% OFF
                </span>
              </>
            )}
          </div>

          {/* Colors */}
          {colors.length > 0 && (
            <div className="mb-6">
              <div className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-2">Color</div>
              <div className="flex gap-2">
                {colors.map((c) => (
                  <button
                    key={c.color}
                    className="w-8 h-8 rounded-full border-2 border-gray-200 hover:border-varkaya-primary transition-colors"
                    style={{ background: c.hex }}
                    title={c.color}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Sizes */}
          {sizes.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center justify-between mb-2">
                <div className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light">Size</div>
                <a href="/size-guide" className="text-xs text-varkaya-primary hover:underline">Size Guide</a>
              </div>
              <div className="flex gap-2">
                {sizes.map((size) => (
                  <button
                    key={size}
                    className="px-4 py-2.5 border border-varkaya-primary/10 text-sm hover:border-varkaya-primary transition-colors"
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex gap-3 mb-8">
            <button className="flex-1 py-3.5 bg-varkaya-primary text-varkaya-cream text-xs tracking-[0.1em] uppercase font-semibold hover:opacity-90 transition-opacity">
              Add to Cart
            </button>
            {product.aiTryOnEnabled && (
              <a
                href="/ai-try-on"
                className="px-6 py-3.5 border border-varkaya-primary text-varkaya-primary text-xs tracking-[0.1em] uppercase font-semibold hover:bg-varkaya-primary hover:text-varkaya-cream transition-colors"
              >
                AI Try-On
              </a>
            )}
          </div>

          {product.description && (
            <div className="border-t border-varkaya-primary/6 pt-6">
              <h3 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light mb-3">Description</h3>
              <p className="text-sm text-varkaya-text leading-relaxed">{product.description}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
