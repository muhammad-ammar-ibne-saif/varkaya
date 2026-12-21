const N8N_BASE_URL = process.env.N8N_WEBHOOK_URL || "http://localhost:5678";

export async function fireN8nWebhook(path: string, payload: Record<string, unknown>): Promise<void> {
  const url = `${N8N_BASE_URL}/webhook/${path}`;
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error(`n8n webhook ${path} returned ${res.status}`);
    }
  } catch (err) {
    console.error(`n8n webhook ${path} failed:`, err);
  }
}
