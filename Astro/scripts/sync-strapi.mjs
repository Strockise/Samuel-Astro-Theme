/**
 * Writes a snapshot of the Strapi content to `src/data/cms/*.json` and downloads its media to
 * `public/cms/`, so the site can build without a running Strapi server (`npm run sync`).
 *
 * Needs STRAPI_URL (and STRAPI_API_TOKEN if the Public role cannot read the collections).
 * The fetch mirrors `src/lib/strapi.ts`: published entries, media populated, newest first.
 */
import { mkdir, writeFile, rm } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const STRAPI_URL = (process.env.STRAPI_URL ?? '').replace(/\/+$/, '');
const TOKEN = process.env.STRAPI_API_TOKEN ?? '';
const MEDIA_DIR = path.join(root, 'public', 'cms');
const DATA_DIR = path.join(root, 'src', 'data', 'cms');

if (!STRAPI_URL) {
  console.error('Set STRAPI_URL (e.g. in .env) to the Strapi server to snapshot.');
  process.exit(1);
}

const COLLECTIONS = {
  blogs: ['bannerImage', 'thumbnailImage'],
  books: ['coverImage'],
  'case-studies': ['thumbnailImage', 'bannerImage', 'logo'],
};

const headers = TOKEN ? { Authorization: `Bearer ${TOKEN}` } : {};

async function fetchAll(collection) {
  const entries = [];
  for (let page = 1, pageCount = 1; page <= pageCount; page++) {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    for (const field of COLLECTIONS[collection]) url.searchParams.set(`populate[${field}]`, 'true');
    url.searchParams.set('sort[0]', 'createdAt:desc');
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', '100');
    const response = await fetch(url, { headers });
    if (!response.ok) throw new Error(`${response.status} ${response.statusText} for ${url}`);
    const body = await response.json();
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
  }
  return entries;
}

const downloaded = new Map();
async function localize(url) {
  if (!url) return url;
  if (downloaded.has(url)) return downloaded.get(url);
  const absolute = url.startsWith('/') ? `${STRAPI_URL}${url}` : url;
  const name = decodeURIComponent(new URL(absolute).pathname.split('/').pop());
  const response = await fetch(absolute);
  if (!response.ok) throw new Error(`Media ${response.status} for ${absolute}`);
  await writeFile(path.join(MEDIA_DIR, name), Buffer.from(await response.arrayBuffer()));
  const local = `/cms/${name}`;
  downloaded.set(url, local);
  return local;
}

/** Keeps only the media fields the site uses, with URLs pointing at the local copies. */
async function media(image) {
  if (!image?.url) return null;
  const formats = {};
  for (const [key, format] of Object.entries(image.formats ?? {})) {
    if (format?.url) formats[key] = { url: await localize(format.url), width: format.width, height: format.height };
  }
  return {
    url: await localize(image.url),
    alternativeText: image.alternativeText ?? null,
    width: image.width ?? null,
    height: image.height ?? null,
    formats: Object.keys(formats).length ? formats : null,
  };
}

const STRIP = ['id', 'updatedAt', 'publishedAt', 'locale'];

await rm(MEDIA_DIR, { recursive: true, force: true });
await mkdir(MEDIA_DIR, { recursive: true });
await mkdir(DATA_DIR, { recursive: true });

for (const [collection, fields] of Object.entries(COLLECTIONS)) {
  const entries = await fetchAll(collection);
  const snapshot = [];
  for (const entry of entries) {
    const copy = { ...entry };
    for (const key of STRIP) delete copy[key];
    for (const field of fields) copy[field] = await media(entry[field]);
    snapshot.push(copy);
  }
  await writeFile(path.join(DATA_DIR, `${collection}.json`), `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`${collection}: ${snapshot.length} entries`);
}
console.log(`media: ${downloaded.size} files in public/cms/`);
