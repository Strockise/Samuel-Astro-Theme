import type { APIRoute } from 'astro';
import { blogUrl, bookUrl, caseStudyUrl, getBlogs, getBooks, getCaseStudies } from '../lib/strapi';

/** Every indexable page: the static pages plus one URL per Strapi entry. */
const STATIC_PAGES = [
  '/',
  '/about-us',
  '/blogs',
  '/books',
  '/case-study',
  '/podcast',
  '/resource',
  '/contact',
  '/style-guide',
  '/licenses',
  '/changelog',
];

export const GET: APIRoute = async ({ site }) => {
  const [blogs, books, caseStudies] = await Promise.all([getBlogs(), getBooks(), getCaseStudies()]);
  const paths = [...STATIC_PAGES, ...blogs.map(blogUrl), ...books.map(bookUrl), ...caseStudies.map(caseStudyUrl)];
  const urls = paths.map((p) => `  <url><loc>${new URL(p, site).href}</loc></url>`).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
