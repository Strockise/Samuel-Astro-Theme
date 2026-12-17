/**
 * Strapi data layer for the Blog, Book and Case Study collections.
 *
 * - With `STRAPI_URL` set, every build reads published entries from the Strapi REST API.
 * - Without it, the build uses the snapshot in `src/data/cms/` (written by `npm run sync`),
 *   so the theme builds and deploys anywhere, even when no Strapi server is reachable.
 *
 * Entries are ordered newest first (`createdAt:desc`), the order the original template used.
 */
import blogSnapshot from '../data/cms/blogs.json';
import bookSnapshot from '../data/cms/books.json';
import caseStudySnapshot from '../data/cms/case-studies.json';
import type { BlockNode } from './blocks';

export interface StrapiImageFormat {
  url: string;
  width: number;
  height: number;
}

export interface StrapiImage {
  url: string;
  alternativeText?: string | null;
  width?: number | null;
  height?: number | null;
  formats?: Partial<Record<'thumbnail' | 'small' | 'medium' | 'large', StrapiImageFormat>> | null;
}

interface Entry {
  documentId: string;
  slug: string;
  createdAt?: string;
}

export interface Blog extends Entry {
  title: string;
  readTime?: string | null;
  bannerImage?: StrapiImage | null;
  thumbnailImage?: StrapiImage | null;
  content?: BlockNode[] | null;
}

export interface Book extends Entry {
  title: string;
  subtitle?: string | null;
  rating?: number | null;
  sold?: string | null;
  coverImage?: StrapiImage | null;
  about?: BlockNode[] | null;
  chapterOverview?: BlockNode[] | null;
}

export interface CaseStudy extends Entry {
  name: string;
  shortDescription?: string | null;
  detailsTitle?: string | null;
  detailsSummary?: string | null;
  thumbnailImage?: StrapiImage | null;
  bannerImage?: StrapiImage | null;
  logo?: StrapiImage | null;
  companyOverview?: BlockNode[] | null;
  challenge?: BlockNode[] | null;
  strategy?: BlockNode[] | null;
  results?: BlockNode[] | null;
}

const STRAPI_URL = (import.meta.env.STRAPI_URL ?? '').replace(/\/+$/, '');
const STRAPI_API_TOKEN = import.meta.env.STRAPI_API_TOKEN ?? '';
const PAGE_SIZE = 100;

/** Media fields to populate per collection (Strapi 5 populates nothing by default). */
const MEDIA_FIELDS: Record<string, string[]> = {
  blogs: ['bannerImage', 'thumbnailImage'],
  books: ['coverImage'],
  'case-studies': ['thumbnailImage', 'bannerImage', 'logo'],
};

/** Strapi's local upload provider returns site-relative URLs; make them absolute. */
function absoluteMedia(image: StrapiImage | null | undefined): StrapiImage | null {
  if (!image?.url) return null;
  const abs = (url: string) => (url.startsWith('/') ? `${STRAPI_URL}${url}` : url);
  const formats = image.formats
    ? Object.fromEntries(Object.entries(image.formats).map(([key, f]) => [key, f && { ...f, url: abs(f.url) }]))
    : null;
  return { ...image, url: abs(image.url), formats };
}

async function fetchCollection<T extends Entry>(collection: string): Promise<T[]> {
  const entries: T[] = [];
  let page = 1;
  let pageCount = 1;
  do {
    const url = new URL(`/api/${collection}`, STRAPI_URL);
    for (const field of MEDIA_FIELDS[collection]) url.searchParams.set(`populate[${field}]`, 'true');
    url.searchParams.set('sort[0]', 'createdAt:desc');
    url.searchParams.set('pagination[page]', String(page));
    url.searchParams.set('pagination[pageSize]', String(PAGE_SIZE));
    const response = await fetch(url, {
      headers: STRAPI_API_TOKEN ? { Authorization: `Bearer ${STRAPI_API_TOKEN}` } : {},
    });
    if (!response.ok) {
      throw new Error(`Strapi request failed (${response.status} ${response.statusText}) for ${url.pathname}. Check STRAPI_URL and STRAPI_API_TOKEN.`);
    }
    const body = (await response.json()) as { data: T[]; meta: { pagination: { pageCount: number } } };
    entries.push(...body.data);
    pageCount = body.meta.pagination.pageCount;
    page += 1;
  } while (page <= pageCount);

  return entries.map((entry) => {
    const copy: Record<string, unknown> = { ...entry };
    for (const field of MEDIA_FIELDS[collection]) copy[field] = absoluteMedia(copy[field] as StrapiImage | null);
    return copy as unknown as T;
  });
}

const cache = new Map<string, Promise<unknown[]>>();

function load<T extends Entry>(collection: string, snapshot: unknown): Promise<T[]> {
  if (!cache.has(collection)) {
    cache.set(collection, STRAPI_URL ? fetchCollection<T>(collection) : Promise.resolve(snapshot as T[]));
  }
  return cache.get(collection) as Promise<T[]>;
}

export const getBlogs = () => load<Blog>('blogs', blogSnapshot);
export const getBooks = () => load<Book>('books', bookSnapshot);
export const getCaseStudies = () => load<CaseStudy>('case-studies', caseStudySnapshot);

/** `srcset` built from the image's Strapi formats plus the original file. */
export function srcset(image: StrapiImage | null | undefined): string | undefined {
  if (!image?.url) return undefined;
  const candidates = Object.values(image.formats ?? {})
    .filter((f): f is StrapiImageFormat => Boolean(f?.url && f.width))
    .filter((f) => f.width >= 500)
    .sort((a, b) => a.width - b.width)
    .map((f) => `${f.url} ${f.width}w`);
  if (!candidates.length) return undefined;
  if (image.width) candidates.push(`${image.url} ${image.width}w`);
  return candidates.join(', ');
}

export const blogUrl = (post: Pick<Blog, 'slug'>) => `/blogs/${post.slug}`;
export const bookUrl = (book: Pick<Book, 'slug'>) => `/books/${book.slug}`;
export const caseStudyUrl = (caseStudy: Pick<CaseStudy, 'slug'>) => `/case-study/${caseStudy.slug}`;
