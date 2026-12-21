/**
 * Bulk-import all Varkaya n8n workflow templates.
 *
 * Usage:
 *   node import-all.mjs <n8n-url> <api-key>
 *
 * Example:
 *   node import-all.mjs https://your-n8n.up.railway.app abc123...
 *   node import-all.mjs http://localhost:5678 abc123...
 *
 * Get your API key from n8n:
 *   Settings → API → Create an API Key
 */

import { readFileSync, readdirSync } from "fs";
import { join, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const [, , n8nUrl, apiKey] = process.argv;

if (!n8nUrl || !apiKey) {
  console.error("Usage: node import-all.mjs <n8n-url> <api-key>");
  console.error("Example: node import-all.mjs http://localhost:5678 your-api-key");
  console.error("\nGet your API key from n8n: Settings → API → Create an API Key");
  process.exit(1);
}

const baseUrl = n8nUrl.replace(/\/$/, "");

const files = readdirSync(__dirname)
  .filter((f) => f.endsWith(".json") && /^\d{2}-/.test(f))
  .sort();

console.log(`\nImporting ${files.length} workflows into ${baseUrl}...\n`);

let success = 0;
let failed = 0;

for (const file of files) {
  const path = join(__dirname, file);
  const workflow = JSON.parse(readFileSync(path, "utf8"));

  try {
    const res = await fetch(`${baseUrl}/api/v1/workflows`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-N8N-API-KEY": apiKey,
      },
      body: JSON.stringify({
        name: workflow.name,
        nodes: workflow.nodes,
        connections: workflow.connections,
        settings: { timezone: "Asia/Karachi" },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error(`  ✗ ${file} — ${res.status}: ${err}`);
      failed++;
      continue;
    }

    const created = await res.json();
    console.log(`  ✓ ${file} → workflow #${created.id} "${created.name}"`);
    success++;
  } catch (err) {
    console.error(`  ✗ ${file} — ${err.message}`);
    failed++;
  }
}

console.log(`\nDone: ${success} imported, ${failed} failed.`);
if (success > 0) {
  console.log(`\nOpen ${baseUrl} to see your workflows.`);
  console.log("Each workflow is imported INACTIVE — activate them one by one after setting up credentials.");
}
