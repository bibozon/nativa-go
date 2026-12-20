import type { APIRoute } from 'astro';
import { getCatalog } from '../infrastructure/catalog';

export const GET: APIRoute = async ({ site }) => {
  const { hasSampleData } = await getCatalog();
  // Con catálogo de prueba se bloquea todo; con datos reales se permite y se publica el sitemap.
  const body = hasSampleData
    ? 'User-agent: *\nDisallow: /\n'
    : `User-agent: *\nAllow: /\n\nSitemap: ${new URL('sitemap-index.xml', site).href}\n`;
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
