import type { ProductFacts } from "./product-info";

export interface ProductSummary extends ProductFacts {
  id: string;
  name: string;
  slug: string;
  price: number | string;
  compareAtPrice: number | string | null;
  description?: string | null;
  aiTryOnEnabled?: boolean;
  trending?: boolean;
  featured?: boolean;
  images: { url: string }[];
  category?: { name: string; slug: string } | null;
  variants?: { size?: string | null; color: string | null; colorHex: string | null; stock?: number }[];
}

export interface ProductPage {
  products: ProductSummary[];
  total: number;
  page: number;
  pages: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  imageUrl?: string | null;
  parentId: string | null;
  _count: { products: number };
}

export interface Collection {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  featured: boolean;
  _count: { products: number };
}

export interface ShippingMethod {
  id: string;
  name: string;
  description: string | null;
  price: number | string;
  freeAbove: number | string | null;
  estimatedDays: string | null;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  parentId: string | null;
  children: { id: string; label: string; href: string }[];
}
