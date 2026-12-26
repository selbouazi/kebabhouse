// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import web from './src/data/web.json' with { type: 'json' };
import contenido from './src/data/contenido.json' with { type: 'json' };

// Mientras es propuesta vale la dirección donde esté subida: $env:SITIO='https://…'; npm run build
const { SITIO, CF_PAGES_URL, VERCEL_PROJECT_PRODUCTION_URL: V } = process.env;
const site = (web.publicado && web.dominio) || SITIO || (V && `https://${V}`) || CF_PAGES_URL || 'http://localhost:4321';
if (web.publicado && process.argv.includes('build')) {
  const l = contenido.ajustes.legal, falta = [!web.dominio && 'el dominio (src/data/web.json)', contenido.locales.some((x) => !x.whatsapp) && 'el WhatsApp de cada local (panel)', !(l.titular && l.nif && l.domicilio) && 'los datos legales (panel)'].filter(Boolean);
  if (falta.length) throw new Error(`Para publicar falta: ${falta.join('; ')}.`);
}
export default defineConfig({
  site, trailingSlash: 'always', devToolbar: { enabled: false }, build: { inlineStylesheets: 'always' },
  integrations: [sitemap({ i18n: { defaultLocale: 'es', locales: { es: 'es-ES', ca: 'ca-ES' } }, filter: (u) => !/pantalla|mesas|propuesta/.test(u) })],
});
