import { unstable_rethrow } from "next/navigation";
import { connection } from "next/server";
import { API_URL } from "./format";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function read<T>(path: string): Promise<T> {
  // Admin changes reach shoppers within 30 seconds.
  const res = await fetch(`${API_URL}${path}`, { next: { revalidate: 30 }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new ApiError(res.status, `GET ${path} failed with ${res.status}`);
  return res.json();
}

async function get<T>(path: string): Promise<T> {
  try {
    return await read<T>(path);
  } catch (err) {
    // The API may be restarting while the shop is being built, because both deploy at the same time.
    // This makes Next.js load the page for each visitor instead of building it now, so the build succeeds.
    if (process.env.NEXT_PHASE === "phase-production-build") await connection();
    throw err;
  }
}

export const fetchContent = <T = unknown>(path: string) => get<T>(`/api/content${path}`);
export const fetchProducts = <T = unknown>(path: string) => get<T>(`/api/products${path}`);

export function searchProducts<T = unknown>(query: string, page = 1): Promise<T> {
  return get<T>(`/api/ai/search?${new URLSearchParams({ q: query, page: String(page), limit: "12" })}`);
}

/** For parts of a page that may be left out when they cannot be loaded. */
export async function orElse<T>(request: Promise<T>, fallback: T): Promise<T> {
  try {
    return await request;
  } catch (err) {
    unstable_rethrow(err);
    console.error(err instanceof Error ? err.message : err);
    return fallback;
  }
}

/** Resolves to null when the item does not exist. Any other failure still throws. */
export async function orNull<T>(request: Promise<T>): Promise<T | null> {
  try {
    return await request;
  } catch (err) {
    unstable_rethrow(err);
    if (err instanceof ApiError && err.status === 404) return null;
    throw err;
  }
}
