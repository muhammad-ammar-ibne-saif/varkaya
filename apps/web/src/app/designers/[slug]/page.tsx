import { fetchContent } from "@/lib/api";
import Link from "next/link";

interface Product {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  images: { url: string }[];
  category: { name: string; slug: string } | null;
}

interface DesignerDetail {
  id: string;
  name: string;
  slug: string;
  bio: string | null;
  university: string | null;
  imageUrl: string | null;
  portfolio: string[] | null;
  products: Product[];
}

export default async function DesignerProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const designer = await fetchContent<DesignerDetail>(`/designers/${slug}`);

  return (
    <div className="max-w-7xl mx-auto px-8 py-12">
      {/* Profile header */}
      <div className="flex items-start gap-10 mb-14">
        <div className="w-40 h-40 rounded-full overflow-hidden bg-gray-100 flex-shrink-0">
          {designer.imageUrl ? (
            <img
              src={designer.imageUrl}
              alt={designer.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-varkaya-primary/20 to-varkaya-gold/20 flex items-center justify-center">
              <span className="font-heading text-5xl text-varkaya-primary/40">
                {designer.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")}
              </span>
            </div>
          )}
        </div>
        <div className="flex-1 pt-2">
          <div className="text-[10px] tracking-[0.2em] uppercase text-varkaya-green mb-1">
            Student designer
          </div>
          <h1 className="font-heading text-4xl font-light mb-1">
            {designer.name}
          </h1>
          {designer.university && (
            <div className="text-sm text-varkaya-text-light mb-4">
              {designer.university}
            </div>
          )}
          {designer.bio && (
            <p className="text-sm text-varkaya-text leading-relaxed max-w-xl">
              {designer.bio}
            </p>
          )}
          <div className="flex gap-6 mt-5">
            <div className="text-center">
              <div className="text-2xl font-heading font-semibold text-varkaya-primary">
                {designer.products.length}
              </div>
              <div className="text-xs text-varkaya-text-light">Designs</div>
            </div>
          </div>
        </div>
      </div>

      {/* Designs */}
      <div className="mb-6">
        <h2 className="text-xs font-medium tracking-wider uppercase text-varkaya-text-light">
          Designs by {designer.name}
        </h2>
      </div>

      <div className="grid grid-cols-4 gap-6">
        {designer.products.map((product) => (
          <Link
            key={product.id}
            href={`/products/${product.slug}`}
            className="group"
          >
            <div className="aspect-[3/4] bg-gray-100 mb-3 overflow-hidden group-hover:opacity-90 transition-opacity">
              {product.images[0] && (
                <img
                  src={product.images[0].url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              )}
            </div>
            <div className="text-sm font-medium">{product.name}</div>
            {product.category && (
              <div className="text-xs text-varkaya-text-light mt-0.5">
                {product.category.name}
              </div>
            )}
            <div className="mt-1.5">
              <span className="text-sm font-semibold">
                Rs. {Number(product.price).toLocaleString()}
              </span>
              {product.compareAtPrice && (
                <span className="text-xs text-varkaya-text-light line-through ml-2">
                  Rs. {Number(product.compareAtPrice).toLocaleString()}
                </span>
              )}
            </div>
          </Link>
        ))}
      </div>

      {designer.products.length === 0 && (
        <div className="text-center py-20 text-varkaya-text-light text-sm">
          No published designs yet.
        </div>
      )}
    </div>
  );
}
