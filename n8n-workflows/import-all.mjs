/**
 * Imports the Varkaya workflows into n8n, or updates the ones that are already there.
 *
 * PowerShell:
 *   $env:N8N_API_KEY = "your key"
 *   node n8n-workflows/import-all.mjs https://your-n8n.up.railway.app
 *
 * Create the key in n8n under Settings > n8n API. Workflows that are switched on in n8n
 * are left alone unless you add --force, because an update replaces changes made in n8n.
 */
import { readFileSync, readdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const dir = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const force = args.includes("--force");
const [url, keyArgument] = args.filter((a) => a !== "--force");
const key = process.env.N8N_API_KEY || keyArgument;
if (!url || !key) {
  console.error("Usage: set N8N_API_KEY, then run: node import-all.mjs <n8n-url> [--force]");
  process.exit(1);
}

async function n8n(method, path, body) {
  const res = await fetch(`${url.replace(/\/+$/, "")}/api/v1${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-N8N-API-KEY": key },
    body: body && JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

const existing = [];
let cursor = "";
do {
  const page = await n8n("GET", `/workflows?limit=100${cursor && `&cursor=${encodeURIComponent(cursor)}`}`);
  existing.push(...page.data);
  cursor = page.nextCursor || "";
} while (cursor);

// Workflows that were renamed since the first import.
const OLD_NAMES = { "07": "Varkaya - Order Confirmation + Admin Alert" };
let failed = 0;
for (const file of readdirSync(dir).filter((f) => /^\d{2}-.*\.json$/.test(f) && !f.startsWith("04-")).sort()) {
  const { name, nodes, connections, settings } = JSON.parse(readFileSync(join(dir, file), "utf8"));
  const matches = existing.filter((w) => !w.isArchived && (w.name === name || w.name === OLD_NAMES[file.slice(0, 2)]));
  try {
    if (matches.length > 1) console.log(`skipped  ${file}: n8n has ${matches.length} workflows with this name. Delete the extra ones first.`);
    else if (matches[0]?.active && !force) console.log(`skipped  ${file}: it is switched on in n8n. Use --force to replace it.`);
    else {
      const body = { name, nodes, connections, settings };
      await (matches[0] ? n8n("PUT", `/workflows/${matches[0].id}`, body) : n8n("POST", "/workflows", body));
      console.log(`${matches[0] ? "updated " : "imported"} ${file}`);
    }
  } catch (err) {
    failed++;
    console.error(`FAILED   ${file}: ${err.message}`);
  }
}
console.log("\nEverything new is switched off. See docs/n8n-railway-setup.md for what each workflow needs before you switch it on.");
process.exitCode = failed ? 1 : 0;
