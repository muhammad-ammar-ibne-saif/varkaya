const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export async function fetchContent<T = unknown>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api/content${path}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`Failed to fetch ${path}`);
  return res.json();
}

export async function fetchProducts<T = unknown>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}/api/products${path}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`Failed to fetch ${path}`);
  return res.json();
}

export async function searchProducts<T = unknown>(query: string, page = 1): Promise<T> {
  const params = new URLSearchParams({ q: query, page: String(page), limit: "12" });
  const res = await fetch(`${API_URL}/api/products/search?${params}`, {
    next: { revalidate: 60 },
  });
  if (!res.ok) throw new Error(`Failed to search`);
  return res.json();
}
