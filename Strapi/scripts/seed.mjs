/**
 * Seeds Strapi with the theme's demo content (7 blogs, 6 books, 4 case studies) from `seed/`.
 *
 * - Images are uploaded with the Upload API (the Strapi MCP server has no file-upload tool).
 * - Entries are created and published through the Strapi MCP server (POST /mcp), using the
 *   per-collection tools `list_<slug>`, `create_<slug>` and `publish_<slug>`.
 *
 * Safe to run again: images already in the Media Library and entries whose slug already
 * exists are skipped.
 *
 * Usage (Strapi must be running):
 *   STRAPI_ADMIN_TOKEN=<admin token> npm run seed
 * Create the token in the admin panel: Settings → Admin tokens → Create new admin token.
 * Optional: STRAPI_URL (defaults to http://localhost:<PORT from .env, else 1337>).
 */
import { readFile, readdir } from 'node:fs/promises';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const seedDir = path.join(root, 'seed');

// Local-only fallback written when the first admin was created on this machine (gitignored).
const localCredentials = path.join(root, '.admin-credentials.local.json');
const TOKEN =
  process.env.STRAPI_ADMIN_TOKEN ||
  (existsSync(localCredentials) ? JSON.parse(readFileSync(localCredentials, 'utf8')).adminToken : '');
const BASE = (process.env.STRAPI_URL || `http://localhost:${process.env.PORT || 1337}`).replace(/\/+$/, '');

if (!TOKEN) {
  console.error('Missing STRAPI_ADMIN_TOKEN. Create one in Settings → Admin tokens, then run:\n  STRAPI_ADMIN_TOKEN=... npm run seed');
  process.exit(1);
}

const MIME = { '.webp': 'image/webp', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg' };

/* ------------------------------------------------------------------ MCP client */

let rpcId = 0;
async function mcp(method, params) {
  const response = await fetch(`${BASE}/mcp`, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${TOKEN}`,
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
    },
    body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`MCP ${method} → HTTP ${response.status}: ${text.slice(0, 300)}`);
  // Streamable HTTP: the reply is either plain JSON or an SSE stream of `data:` lines.
  const payload = text.trimStart().startsWith('{')
    ? text
    : text.split('\n').filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).pop();
  const message = JSON.parse(payload);
  if (message.error) throw new Error(`MCP ${method}: ${message.error.message}`);
  return message.result;
}

async function tool(name, args) {
  const result = await mcp('tools/call', { name, arguments: args });
  const text = result.content?.map((c) => c.text ?? '').join('') ?? '';
  if (result.isError) throw new Error(`${name}: ${text.slice(0, 500)}`);
  if (result.structuredContent) return result.structuredContent;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/* ------------------------------------------------------------------ media */

async function existingMedia() {
  const byName = new Map();
  for (let page = 1; ; page++) {
    const result = await tool('media_list_assets', { page, pageSize: 100 });
    const assets = result.results ?? result.data ?? [];
    for (const asset of assets) byName.set(asset.name, asset.id);
    const pageCount = result.pagination?.pageCount ?? result.meta?.pagination?.pageCount ?? 1;
    if (page >= pageCount || !assets.length) break;
  }
  return byName;
}

async function upload(file, alternativeText, media) {
  if (media.has(file)) return media.get(file);
  const bytes = await readFile(path.join(seedDir, 'images', file));
  const form = new FormData();
  form.append('files', new Blob([bytes], { type: MIME[path.extname(file).toLowerCase()] ?? 'application/octet-stream' }), file);
  form.append('fileInfo', JSON.stringify({ name: file, alternativeText }));
  const response = await fetch(`${BASE}/upload`, { method: 'POST', headers: { authorization: `Bearer ${TOKEN}` }, body: form });
  const body = await response.json();
  if (!response.ok) throw new Error(`Upload ${file} → HTTP ${response.status}: ${JSON.stringify(body).slice(0, 300)}`);
  const id = (Array.isArray(body) ? body[0] : body.data?.[0] ?? body)?.id;
  media.set(file, id);
  console.log(`  uploaded ${file}`);
  return id;
}

/* ------------------------------------------------------------------ entries */

const COLLECTIONS = [
  {
    key: 'blogs',
    slug: 'blog',
    label: (e) => e.title,
    media: { thumbnailImage: (e) => `${e.title} thumbnail`, bannerImage: (e) => e.title },
  },
  {
    key: 'books',
    slug: 'book',
    label: (e) => e.title,
    media: { coverImage: (e) => `${e.title} book cover` },
  },
  {
    key: 'case-studies',
    slug: 'case-study',
    label: (e) => e.name,
    media: { thumbnailImage: (e) => e.name, bannerImage: (e) => `${e.detailsTitle ?? e.name} banner`, logo: (e) => `${e.name} logo` },
  },
];

async function slugExists(slug, value) {
  const result = await tool(`list_${slug}`, { filters: { slug: { $eq: value } }, pageSize: 1 });
  return (result.results ?? result.data ?? []).length > 0;
}

async function main() {
  const health = await fetch(`${BASE}/_health`).catch(() => null);
  if (!health?.ok) throw new Error(`Strapi is not reachable at ${BASE}. Start it with \`npm run develop\`.`);
  await mcp('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'samuel-seed', version: '1.0.0' } });

  const data = JSON.parse(await readFile(path.join(seedDir, 'data.json'), 'utf8'));
  const media = await existingMedia();
  const available = new Set(await readdir(path.join(seedDir, 'images')));

  for (const collection of COLLECTIONS) {
    console.log(`\n${collection.key}`);
    // Created oldest first, so the newest-first order (createdAt:desc) matches the template.
    for (const entry of data[collection.key]) {
      if (await slugExists(collection.slug, entry.slug)) {
        console.log(`  skip ${entry.slug} (exists)`);
        continue;
      }
      const fields = { ...entry };
      for (const [field, alt] of Object.entries(collection.media)) {
        const file = entry[field];
        if (!file) continue;
        if (!available.has(file)) throw new Error(`Missing seed image ${file}`);
        fields[field] = await upload(file, alt(entry), media);
      }
      const created = await tool(`create_${collection.slug}`, { data: fields });
      const documentId = created.documentId ?? created.data?.documentId ?? created.document?.documentId;
      if (!documentId) throw new Error(`create_${collection.slug} returned no documentId: ${JSON.stringify(created).slice(0, 300)}`);
      await tool(`publish_${collection.slug}`, { documentId });
      console.log(`  published ${entry.slug}`);
    }
  }
  console.log('\nDone.');
}

main().catch((error) => {
  console.error(`\nSeed failed: ${error.message}`);
  process.exit(1);
});
