import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(`${apiUrl}/api/content/settings`, { signal: controller.signal });
    clearTimeout(timeout);
    const data = await res.json();
    return NextResponse.json({
      apiUrl,
      status: res.status,
      dataKeys: Object.keys(data),
      ok: true
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ apiUrl, error: message, ok: false });
  }
}
