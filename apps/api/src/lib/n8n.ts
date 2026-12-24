const N8N_BASE_URL = (process.env.N8N_WEBHOOK_URL || "").replace(/\/+$/, "");

export const webhooksEnabled = !!N8N_BASE_URL;

/** Throws when it is worth trying again. The id stays the same on a second try, so n8n can recognise a repeat. */
export async function deliverWebhook(path: string, body: Record<string, unknown>, id: string): Promise<void> {
  if (!N8N_BASE_URL) return;
  const safePath = path.replace(/[^a-zA-Z0-9_-]/g, "");
  const res = await fetch(`${N8N_BASE_URL}/webhook/${safePath}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-event-id": id,
      ...(process.env.WEBHOOK_SECRET ? { "x-webhook-secret": process.env.WEBHOOK_SECRET } : {}),
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.status >= 500 || res.status === 429) throw new Error(`n8n webhook ${safePath} returned ${res.status}`);
  // Usually a workflow that is switched off. Trying again does not change that.
  if (!res.ok) console.error(`n8n webhook ${safePath} returned ${res.status}`);
}
