import { API_URL } from "./format";

export class RequestError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/** Calls the API from the browser. Throws an error whose message can be shown to the shopper. */
export async function request<T = unknown>(path: string, options: { method?: string; body?: unknown; token?: string | null } = {}): Promise<T> {
  const { method = "GET", body, token } = options;
  const isForm = body instanceof FormData;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: {
        ...(body !== undefined && !isForm && { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
    });
  } catch {
    throw new RequestError(0, "Could not reach the server. Please check your connection and try again.");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new RequestError(res.status, data?.error || "Something went wrong. Please try again.");
  return data as T;
}

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : "Something went wrong. Please try again.");
