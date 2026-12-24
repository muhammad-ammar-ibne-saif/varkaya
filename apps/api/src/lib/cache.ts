import type { RequestHandler } from "express";

/**
 * A small memory in front of the database. When many visitors ask for the same thing at once, the first request
 * loads it and the others wait for that answer. Every change made here empties it. Other running copies of the API
 * notice a change when the time is up, so times are kept short.
 */
const MAX_BYTES = 32 * 1024 * 1024;

interface Entry { value: unknown; size: number; expires: number }
const entries = new Map<string, Entry>();
const pending = new Map<string, Promise<unknown>>();
let bytes = 0;
let generation = 0;

function remove(key: string) {
  bytes -= entries.get(key)?.size ?? 0;
  entries.delete(key);
}

function read(key: string): Entry | undefined {
  const entry = entries.get(key);
  if (entry && entry.expires <= Date.now()) remove(key);
  return entry && entry.expires > Date.now() ? entry : undefined;
}

function write(key: string, value: unknown, size: number, seconds: number, startedAt: number) {
  // Something changed while this was loading, so it may already be old.
  if (startedAt !== generation || size > MAX_BYTES / 16) return;
  remove(key);
  entries.set(key, { value, size, expires: Date.now() + seconds * 1000 });
  bytes += size;
  for (const oldest of entries.keys()) {
    if (bytes <= MAX_BYTES) break;
    remove(oldest);
  }
}

export function clearCache() {
  generation++;
  entries.clear();
  pending.clear();
  bytes = 0;
}

/** For small results of heavy queries, such as totals. */
export async function cached<T>(key: string, seconds: number, load: () => Promise<T>): Promise<T> {
  const id = `value:${key}`;
  const hit = read(id);
  if (hit) return hit.value as T;
  const running = pending.get(id);
  if (running) return running as Promise<T>;

  const startedAt = generation;
  const promise = load()
    .then((value) => { write(id, value, 1024, seconds, startedAt); return value; })
    .finally(() => { if (pending.get(id) === promise) pending.delete(id); });
  pending.set(id, promise);
  return promise;
}

/** Remembers whole answers. Only for routes that say the same to everybody. */
export function publicCache(seconds: number): RequestHandler {
  return async (req, res, next) => {
    if (req.method !== "GET") return next();
    // Browsers ask again every time, and get a short "not changed" when that is so.
    res.setHeader("Cache-Control", "no-cache");
    const id = `page:${req.originalUrl}`;
    const body = read(id)?.value ?? (await pending.get(id));
    if (typeof body === "string") {
      res.setHeader("X-Cache", "HIT");
      res.type("json").send(body);
      return;
    }

    const startedAt = generation;
    let settle!: (body: string | null) => void;
    const promise = new Promise<string | null>((resolve) => { settle = resolve; });
    pending.set(id, promise);
    res.on("close", () => {
      settle(null);
      if (pending.get(id) === promise) pending.delete(id);
    });
    res.json = (value) => {
      const text = JSON.stringify(value);
      if (res.statusCode === 200) {
        write(id, text, text.length, seconds, startedAt);
        settle(text);
      }
      return res.type("json").send(text);
    };
    next();
  };
}
