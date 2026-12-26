import type { APIRoute } from 'astro'; import { publicado } from '../lib/web';
export const GET: APIRoute = ({ site }) => new Response(publicado ? `User-agent: *\nAllow: /\nDisallow: /pantalla/\nDisallow: /mesas/\nSitemap: ${new URL('sitemap-index.xml', site)}\n` : 'User-agent: *\nDisallow: /\n');
