export const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000").replace(/\/+$/, "");

const TOKEN = "varkaya_token";
export const SIGNED_OUT_EVENT = "varkaya:signed-out";

export const getToken = () => (typeof window === "undefined" ? null : localStorage.getItem(TOKEN));
export const setToken = (token: string | null) => (token ? localStorage.setItem(TOKEN, token) : localStorage.removeItem(TOKEN));

/** Calls the API as the signed-in admin. Throws an Error whose message can be shown to the user. */
export async function api<T = unknown>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const token = getToken();
  const isForm = options.body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: options.method,
      headers: {
        ...(options.body !== undefined && !isForm && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: options.body === undefined ? undefined : isForm ? (options.body as FormData) : JSON.stringify(options.body),
    });
  } catch {
    throw new Error("The server could not be reached. Check your connection and try again.");
  }
  if (!res.ok) {
    const data = await res.json().catch(() => null);
    if (res.status === 401 && token && path !== "/api/auth/login") {
      setToken(null);
      window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
      throw new Error("Your session has ended. Please sign in again.");
    }
    throw new Error(data?.error || `Something went wrong (${res.status}). Please try again.`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const errorText = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");
