# Samuel: Personal Brand Astro Theme

A personal brand theme for founders, operators and authors, built with [Astro](https://astro.build).
Blogs, books and case studies are managed in [Strapi](https://strapi.io).

## Pages

| Route | Page |
| --- | --- |
| `/` | Home |
| `/about-us` | About |
| `/blogs`, `/blogs/[slug]` | Blog list (newest post featured) and blog posts |
| `/books`, `/books/[slug]` | Books and book details |
| `/case-study`, `/case-study/[slug]` | Case studies and case study details |
| `/podcast` | Podcast |
| `/resource` | Resources |
| `/contact` | Contact form |
| `/style-guide`, `/licenses`, `/changelog` | Template pages |
| `404` | Not found |

## Quick start

Requires Node.js 22 or newer.

```sh
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
npm run preview    # serve dist/
```

The theme builds without a CMS: it reads the snapshot in `src/data/cms/` (media in `public/cms/`).
Connect Strapi when you want to edit the content.

## Content with Strapi

The companion Strapi project (`../Strapi`) has three collection types:

| Collection | Fields | Used on |
| --- | --- | --- |
| **Blog** | title, slug, readTime, thumbnailImage, bannerImage, content (rich text) | Home, `/blogs`, `/blogs/[slug]` |
| **Book** | title, slug, subtitle, rating, sold, coverImage, about, chapterOverview | Home, `/books`, `/books/[slug]` |
| **Case Study** | name, slug, shortDescription, thumbnailImage, logo, detailsTitle, detailsSummary, bannerImage, companyOverview, challenge, strategy, results | Home, `/case-study`, `/case-study/[slug]` |

Entries are listed newest first. Only published entries appear on the site.

### Connect

1. Start Strapi (see `../Strapi/README.md`) and load the demo content with `npm run seed` there.
2. Copy `.env.example` to `.env` and set `STRAPI_URL` (for example `http://localhost:1337`).
3. `npm run dev` or `npm run build`: the content is read from Strapi once per build, and once per dev-server start
   (restart `npm run dev` to see new edits).

The Strapi project gives the Public role read-only access to the three collections, so no token is
needed. If you lock that down, create a read-only API token and set `STRAPI_API_TOKEN`.

### Snapshot

`npm run sync` saves the current Strapi content to `src/data/cms/*.json` and its images to
`public/cms/`. With `STRAPI_URL` unset, builds use that snapshot, so you can deploy the site without
a public Strapi server.

### Rebuild on publish

The site is static: content changes appear after the next build. In production, add a Strapi
webhook (Settings → Webhooks, events *Entry publish / unpublish / delete*) that calls your host's
deploy hook (on Vercel: Project → Settings → Git → Deploy Hooks).

## Customise

- **Site name, SEO defaults, navigation, footer, social links**: `src/config/site.ts`
- **Pages**: `src/pages/`, built from sections in `src/components/sections/<page>/`
- **Cards** for blogs, books and case studies: `src/components/cards/`
- **Layout** (head, SEO tags, header, footer, scripts): `src/layouts/BaseLayout.astro`
- **Styles**: `src/styles/` (`samuel.css` holds the theme's design tokens and components)
- **Images**: `public/images/`

### Forms

The newsletter and contact forms are handled by `src/scripts/forms.ts`. Without an `action` they show
the success message (demo mode). To receive submissions, set `action` to your form endpoint
(Formspree, Basin, your own API): the `action` prop of `NewsletterForm` in `src/components/Footer.astro`,
and the `action` attribute of the form in `src/components/sections/contact/Contact.astro`.

## Deploy

### Vercel

1. Import the repository. If it also contains the Strapi project, set **Root Directory** to `Astro`.
2. Framework preset: Astro (build `npm run build`, output `dist`).
3. Optional environment variables: `STRAPI_URL`, `STRAPI_API_TOKEN`, `SITE_URL`.

Any static host works the same way: run `npm run build` and serve `dist/`.

## Scripts

| Command | Action |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build to `dist/` |
| `npm run preview` | Serve the build |
| `npm run sync` | Save Strapi content and media as the local snapshot |
| `npm run check:fingerprints` | After a build: check the output is detected as Astro only |

## Credits

Fonts (Anton, Caveat, Geist) load from Google Fonts. Images are for demo use only: replace them with your own before publishing.
