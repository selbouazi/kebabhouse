import datos from '../data/contenido.json';
import web from '../data/web.json';
import panel from '../../studio/proyecto.json';
import { REDES, enlaceRed, telefonoInternacional } from './redes.mjs';
export type Lang = 'es' | 'ca';
export type Dos = { es?: string; ca?: string };
export type Foto = { src: string; peq?: string; w: number; h: number; pos?: string; alt?: Dos };
export type Plato = { id: string; nombre: Dos; descripcion?: Dos; precio: number | null; tamanos?: { nombre: Dos; precio: number }[]; menu?: { precio: number; que: Dos }; extras?: { nombre: Dos; precio: number }[]; foto?: Foto; fotoReal?: boolean; carne?: boolean; vegetal?: boolean; picante?: boolean; destacado?: boolean; sugerir?: boolean; oculto?: boolean; alergenos?: string[]; agotado?: string[]; soloEn?: string[] };
export type Seccion = { id: string; nombre: Dos; corto: Dos; nota?: Dos; foto?: Foto; platos: Plato[] };
export type Dia = { cerrado?: boolean; abre?: string; cierra?: string; abre2?: string; cierra2?: string };
export type Local = { id: string; nombre: string; calle: string; codigoPostal: string; localidad: string; provincia: string; telefono: string; whatsapp?: string; placeId: string; lat: number; lng: number; valoracion: { media: number; numero: number }; servicios: { mesa?: boolean; recoger?: boolean; domicilio?: boolean }; pedidoOnline?: { nombre: string; url: string }[]; texto: Dos; foto: Foto; fotoNoche?: Foto; fotoDentro?: Foto; horario: Record<string, Dia>; diasEspeciales?: { desde: string; hasta?: string; tipo: 'cerrado' | 'horario' | 'llama'; abre?: string; cierra?: string }[] };
export type Oferta = { id: string; nombre: Dos; contenido: Dos; precio: number; tipo?: string; raciones?: number; foto?: Foto; dias?: string[]; desde?: string; hasta?: string; oculto?: boolean };

import { ALERGENOS } from './alergenos.mjs';
/** Nombre de cada alérgeno en su idioma. */
export const alergenos = (ids: string[] = [], lang: Lang) => ids.map((id) => (ALERGENOS as any[]).find((a) => a.id === id)?.[lang]).filter(Boolean).join(', ');
// contenido.json lo escribe scripts/cms.mjs con lo que hay en el panel
const C = datos as any;
export const publicado = web.publicado, ajustes = C.ajustes, textos = C.textos as Record<string, Dos>, fotos = C.fotos as Record<string, Foto>, escaparate = (C.escaparate ?? []) as { plato: string; foto: Foto; recortada?: boolean }[], aviso = C.aviso as { activo?: boolean; texto?: Dos; desde?: string; hasta?: string }, pedido = C.pedido as { activo: boolean; carnes: Dos[]; salsas: Dos[]; nota?: Dos }, cupones = (C.cupones ?? []) as any[], opiniones = (C.opiniones ?? []) as { texto: Dos; local?: string }[], preguntas = (C.preguntas ?? []) as { p: Dos; r: Dos }[];
export const locales = C.locales as Local[];
export const carta = (C.carta as Seccion[]).map((s) => ({ ...s, platos: s.platos.filter((p) => !p.oculto) })).filter((s) => s.platos.length);
export const ofertas = (C.ofertas as Oferta[]).filter((o) => !o.oculto);
export const platos = carta.flatMap((s) => s.platos);
export const redes = REDES.map(({ id, nombre }: any) => ({ id, nombre, url: enlaceRed(id, ajustes.redes?.[id]) })).filter((r: any) => r.url) as { id: string; nombre: string; url: string }[];
/** Texto del panel en su idioma; sin catalán, sale en castellano. */
export const texto = (lang: Lang) => (d?: Dos): string => (d?.[lang] || d?.es) ?? '';
export const euros = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€';
export const tel = (l: Local) => `tel:+${telefonoInternacional(l.telefono)}`;
export const telUnido = (l: Local) => l.telefono.replace(/ /g, '\u00a0');
export const wa = (l: Local) => telefonoInternacional(l.whatsapp) || '';
const ficha = (l: Local) => encodeURIComponent(`${ajustes.nombre} ${l.localidad}`);
export const llegar = (l: Local) => `https://www.google.com/maps/dir/?api=1&destination=${ficha(l)}&destination_place_id=${l.placeId}`;
export const mapa = (l: Local) => `https://www.google.com/maps/search/?api=1&query=${ficha(l)}&query_place_id=${l.placeId}`;
export const opinar = (l: Local) => `https://search.google.com/local/writereview?placeid=${l.placeId}`;
export const direccion = (l: Local) => `${l.calle}, ${l.codigoPostal} ${l.localidad}`;
const R = (es: string, ca: string) => ({ es: `/${es}`, ca: `/ca/${ca}` });
export const rutas: Record<string, Record<Lang, string>> = {
  inicio: R('', ''), carta: R('carta/', 'carta/'), avisoLegal: R('aviso-legal/', 'avis-legal/'), privacidad: R('privacidad/', 'privacitat/'), cookies: R('cookies/', 'galetes/'),
  ...Object.fromEntries(locales.map((l) => [`local-${l.id}`, R(`kebab-${l.id}/`, `kebab-${l.id}/`)])),
};
export const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];
export const nombresDias = { es: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'], ca: ['Dilluns', 'Dimarts', 'Dimecres', 'Dijous', 'Divendres', 'Dissabte', 'Diumenge'] };
export const tramos = (l: Local): [string, string][][] => DIAS.map((d) => { const h = l.horario[d]; return !h || h.cerrado ? [] : ([[h.abre, h.cierra], [h.abre2, h.cierra2]].filter(([a, b]) => a && b) as [string, string][]); });
/** Horario agrupado: «Todos los días», «Lunes a viernes»… */
export function horario(l: Local, lang: Lang): [string, string][] {
  const es = lang === 'es', D = nombresDias[lang], g: { i: number; f: number; t: string }[] = [];
  tramos(l).forEach((tr, i) => { const t = tr.length ? tr.map(([a, b]) => `${a.replace(/^0/, '')} a ${b.replace(/^0/, '')}`).join(es ? ' y ' : ' i ') : es ? 'Cerrado' : 'Tancat', u = g.at(-1); if (u?.t === t) u.f = i; else g.push({ i, f: i, t }); });
  return g.map(({ i, f, t }) => [i === 0 && f === 6 ? (es ? 'Todos los días' : 'Cada dia') : i === f ? D[i] : `${es ? '' : 'De '}${es ? D[i] : D[i].toLowerCase()} a ${D[f].toLowerCase()}`, t]);
}
/** Lo que necesita el navegador: poco y en un solo sitio. */
export const paraCliente = (lang: Lang) => { const t = texto(lang); return {
  lang, nombre: ajustes.nombre, ambiente: ajustes.ambiente, sanity: panel.projectId ? { id: panel.projectId, dataset: panel.dataset } : undefined, nota: t(pedido.nota), carnes: pedido.carnes.map(t), salsas: pedido.salsas.map(t),
  locales: locales.map((l) => ({ id: l.id, nombre: l.nombre, tel: telUnido(l), telHref: tel(l), wa: wa(l), h: tramos(l), s: (l.diasEspeciales ?? []).map((d) => [d.desde, d.hasta || d.desde, d.tipo, d.abre, d.cierra]), lat: l.lat, lng: l.lng, servicios: l.servicios })),
  cupones: cupones.map((c) => ({ ...c, texto: t(c.texto) })),
}; };
export const platoCliente = (lang: Lang) => { const t = texto(lang); return [...platos.map((p) => ({ id: p.id, n: t(p.nombre), d: t(p.descripcion), p: p.precio, t: p.tamanos?.map((x) => [t(x.nombre), x.precio]), m: p.menu && [t(p.menu.que), p.menu.precio], x: p.extras?.map((x) => [t(x.nombre), x.precio]), c: p.carne || undefined, f: p.foto?.src, s: p.sugerir || undefined, a: p.agotado, e: p.soloEn })), ...ofertas.map((o) => ({ id: `oferta-${o.id}`, n: t(o.nombre), d: t(o.contenido), p: o.precio }))]; };
const site = (s: URL) => s.href;
export function jsonLd(s: URL, lang: Lang) {
  const D = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'], t = texto(lang);
  return { '@context': 'https://schema.org', '@graph': locales.map((l) => ({
    '@type': 'FastFoodRestaurant', '@id': `${site(s)}#${l.id}`, name: `${ajustes.nombre} ${l.nombre}`, url: new URL(rutas[`local-${l.id}`][lang], s).href, telephone: `+${telefonoInternacional(l.telefono)}`, image: new URL(l.foto.src, s).href, description: t(ajustes.seo.texto),
    address: { '@type': 'PostalAddress', streetAddress: l.calle, postalCode: l.codigoPostal, addressLocality: l.localidad, addressRegion: l.provincia, addressCountry: 'ES' }, geo: { '@type': 'GeoCoordinates', latitude: l.lat, longitude: l.lng }, hasMap: mapa(l), servesCuisine: ['Kebab', 'Pizza', 'Halal'], priceRange: '€', hasMenu: new URL(rutas.carta[lang], s).href,
    openingHoursSpecification: tramos(l).flatMap((tr, i) => tr.map(([opens, closes]) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: D[i], opens, closes: closes === '24:00' ? '23:59' : closes }))), sameAs: [mapa(l), ...redes.map((r) => r.url)],
  })) };
}
