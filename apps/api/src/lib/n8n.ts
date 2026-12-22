const N8N_BASE_URL = (process.env.N8N_WEBHOOK_URL || "").replace(/\/+$/, "");

/** Fire-and-forget: a slow or missing n8n must never affect the shopper. */
export async function fireN8nWebhook(path: string, payload: Record<string, unknown>): Promise<void> {
  if (!N8N_BASE_URL) return;

  const safePath = path.replace(/[^a-zA-Z0-9_-]/g, "");
  try {
    const res = await fetch(`${N8N_BASE_URL}/webhook/${safePath}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.WEBHOOK_SECRET ? { "x-webhook-secret": process.env.WEBHOOK_SECRET } : {}),
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error(`n8n webhook ${safePath} returned ${res.status}`);
  } catch (err) {
    console.error(`n8n webhook ${safePath} failed:`, err);
  }
}
