# Samuel: Strapi CMS

The content backend for the Samuel Astro theme: **Blog**, **Book** and **Case Study** collections
(Strapi 5, SQLite by default).

## Setup

Requires Node.js 22 or newer.

```sh
npm install
cp .env.example .env     # then replace every "tobemodified" value with a random secret
npm run develop          # admin panel: http://localhost:1337/admin
```

Generate secrets with `node -e "console.log(require('crypto').randomBytes(16).toString('base64'))"`
(`APP_KEYS` takes two or more, comma separated).

On first start, create your administrator in the admin panel. On every start the project gives the
Public role read-only access (`find`, `findOne`) to the three collections, so the Astro site can read
published content without a token (see `src/index.ts`).

## Demo content

```sh
# Settings → Admin tokens → Create new admin token (full access), then:
STRAPI_ADMIN_TOKEN=<token> npm run seed
```

`scripts/seed.mjs` loads the theme's demo content from `seed/` (7 blogs, 6 books, 4 case studies):
it uploads the images to the Media Library, then creates and publishes each entry through the
Strapi MCP server. Entries whose slug already exists are skipped, so it is safe to run again.
Set `STRAPI_URL` if Strapi is not on `http://localhost:<PORT>`.

## Content types

| Collection | Fields |
| --- | --- |
| **Blog** (`/api/blogs`) | `title`, `slug` (from title), `readTime`, `thumbnailImage` (list cards), `bannerImage` (featured post and post header), `content` (rich text) |
| **Book** (`/api/books`) | `title`, `slug`, `subtitle`, `rating` (0–5), `sold` (e.g. "10k+"), `coverImage`, `about`, `chapterOverview` (rich text) |
| **Case Study** (`/api/case-studies`) | `name`, `slug`, `shortDescription` (card), `thumbnailImage`, `logo` (SVG or image over the thumbnail), `detailsTitle`, `detailsSummary`, `bannerImage`, and the four detail sections `companyOverview`, `challenge`, `strategy`, `results` (rich text) |

All three use Draft & Publish: only published entries appear on the site. The site lists entries
newest first.

## Strapi MCP server

The [Strapi MCP server](https://docs.strapi.io/cms/features/strapi-mcp-server) is enabled
(`mcp.enabled` in `config/server.ts`, turn it off with `MCP_ENABLED=false`). AI tools can read and edit
the content at `POST /mcp`, authenticated with an Admin token. For Claude Code:

```sh
claude mcp add strapi-mcp --transport http http://localhost:1337/mcp -H "Authorization: Bearer <ADMIN_TOKEN>"
```

The token's permissions decide which tools are available, for example `list_blog`, `create_book`,
`update_case-study`, `publish_blog` and the `media_*` tools.

## Deploy

Any Node host works: Strapi Cloud, Railway, Render, a VPS. For production:

- set `NODE_ENV=production`, the secrets from `.env.example`, and `PUBLIC_URL` (the public URL of the server);
- use PostgreSQL or MySQL (`DATABASE_CLIENT` and the `DATABASE_*` variables) and a persistent upload
  provider (S3, Cloudinary…), since most hosts wipe the local disk on redeploy;
- `npm run build` then `npm run start`.

Then set `STRAPI_URL` in the Astro project, and add a webhook (Settings → Webhooks) to your site's
deploy hook so publishing an entry rebuilds the site.
