// Trae lo publicado en el panel (Sanity) y lo deja en src/data/contenido.json y public/img/panel/. Se ejecuta antes de compilar.
// Sin projectId, sin red o con el panel a medias no toca nada: la web se compila con lo último bueno.
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const F = (campo) => `"${campo}": ${campo}{ alt, hotspot, crop, "a": asset->{ url, sha1hash, "w": metadata.dimensions.width, "h": metadata.dimensions.height } }`;
export const CONSULTA = `{
  "ajustes": *[_id == "ajustes"][0]{ nombre, ambiente, colores, "secciones": secciones[].cual, seo{ titulo, texto, ${F('imagen')} }, redes, legal },
  "textos": *[_id == "textos"][0], "aviso": *[_id == "aviso"][0], "pedido": *[_id == "pedido"][0],
  "fotos": *[_id == "fotos"][0]{ ${F('portada')}, escaparate[]{ plato, recortada, ${F('foto')} } },
  "carta": *[_type == "seccion"] | order(orden asc, _createdAt asc){ "id": identificador.current, nombre, corto, nota, ${F('foto')}, platos[]{ ..., "id": _key, ${F('foto')} } },
  "ofertas": *[_id == "ofertas"][0].lista[]{ ..., "id": _key }, "cupones": *[_id == "cupones"][0].lista,
  "locales": *[_type == "local"] | order(orden asc, _createdAt asc){ ..., "id": identificador.current, ${F('foto')}, ${F('fotoNoche')}, ${F('fotoDentro')} },
  "opiniones": *[_id == "opiniones"][0].lista[]{ texto, "local": local->identificador.current }, "preguntas": *[_id == "preguntas"][0].lista
}`;
const s = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined), num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : undefined), lista = (v) => (Array.isArray(v) ? v : []);
const dos = (v) => (s(v?.es) ? { es: s(v.es), ...(s(v.ca) && { ca: s(v.ca) }) } : undefined);
/** Quita lo vacío, para que el JSON quede como escrito a mano. */
const con = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== false && !(Array.isArray(v) && !v.length)));
const DIAS = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo'];

/** Lo del panel con la forma de contenido.json. `fotoDe(foto, tipo)` da la foto lista. Lo que falte en el panel se queda como estaba. */
export function convertir(d, antes, fotoDe) {
  const foto = (f, tipo) => { const r = f?.a?.url ? fotoDe(f, tipo) : undefined, alt = dos(f?.alt); return r && { ...r, ...(alt && { alt }) }; };
  const precios = (l) => lista(l).filter((q) => dos(q.nombre) && num(q.precio) !== undefined).map((q) => ({ nombre: dos(q.nombre), precio: q.precio }));
  const plato = (p) => ({ id: p.id, nombre: dos(p.nombre), precio: num(p.precio) ?? null, ...con({ descripcion: dos(p.descripcion), tamanos: precios(p.tamanos), menu: num(p.menu?.precio) !== undefined && dos(p.menu.que) ? { precio: p.menu.precio, que: dos(p.menu.que) } : undefined, extras: precios(p.extras), foto: foto(p.foto, 'plato'), carne: p.carne, vegetal: p.vegetal, picante: p.picante, sugerir: p.sugerir, oculto: p.oculto, alergenos: p.alergenos, agotado: p.agotado, soloEn: p.soloEn }) });
  const C = structuredClone(antes), a = d.ajustes;
  if (a) C.ajustes = { nombre: s(a.nombre) ?? antes.ajustes.nombre, ambiente: s(a.ambiente) ?? 'auto', colores: { ...antes.ajustes.colores, ...con(a.colores ?? {}) }, secciones: a.secciones === null ? antes.ajustes.secciones : lista(a.secciones).filter(Boolean), seo: { titulo: dos(a.seo?.titulo) ?? antes.ajustes.seo.titulo, texto: dos(a.seo?.texto) ?? antes.ajustes.seo.texto, ...con({ imagen: foto(a.seo?.imagen, 'compartir')?.src }) }, redes: Object.fromEntries(['instagram', 'tiktok', 'facebook', 'youtube', 'x'].map((k) => [k, s(a.redes?.[k]) ?? ''])), legal: Object.fromEntries(['titular', 'nif', 'domicilio', 'email'].map((k) => [k, s(a.legal?.[k]) ?? ''])) };
  delete C.ajustes.colores._type;
  if (d.textos) C.textos = Object.fromEntries(Object.keys(antes.textos).map((k) => [k, dos(d.textos[k]) ?? antes.textos[k]]));
  if (d.aviso) C.aviso = { activo: !!d.aviso.activo, texto: dos(d.aviso.texto) ?? { es: '', ca: '' }, desde: s(d.aviso.desde) ?? '', hasta: s(d.aviso.hasta) ?? '' };
  if (d.pedido) C.pedido = { activo: d.pedido.activo !== false, carnes: lista(d.pedido.carnes).map(dos).filter(Boolean), salsas: lista(d.pedido.salsas).map(dos).filter(Boolean), ...con({ nota: dos(d.pedido.nota) }) };
  if (d.fotos) { const p = foto(d.fotos.portada, 'grande'); if (p) C.fotos = { portada: p }; C.escaparate = lista(d.fotos.escaparate).map((e) => con({ plato: s(e.plato), foto: foto(e.foto, 'grande'), recortada: e.recortada })).filter((e) => e.plato && e.foto); }
  if (d.carta?.length) { const vistos = new Set(); C.carta = d.carta.filter((q) => s(q.id) && dos(q.nombre)).map((q) => ({ id: q.id, nombre: dos(q.nombre), corto: dos(q.corto) ?? dos(q.nombre), ...con({ nota: dos(q.nota), foto: foto(q.foto, 'plato') }), platos: lista(q.platos).filter((p) => dos(p.nombre)).map(plato).map((p) => { while (vistos.has(p.id)) p.id += 'b'; vistos.add(p.id); return p; }) })); }
  if (d.ofertas) C.ofertas = d.ofertas.filter((o) => dos(o.nombre) && num(o.precio) !== undefined).map((o) => con({ id: o.id, nombre: dos(o.nombre), contenido: dos(o.contenido) ?? { es: '' }, precio: o.precio, tipo: o.tipo && num(o.raciones) ? o.tipo : undefined, raciones: num(o.raciones), dias: o.dias, desde: s(o.desde), hasta: s(o.hasta), oculto: o.oculto }));
  if (d.cupones) C.cupones = d.cupones.filter((c) => s(c.codigo) && num(c.valor)).map((c) => con({ codigo: s(c.codigo), texto: dos(c.texto) ?? { es: '' }, tipo: c.tipo === 'euros' ? 'euros' : 'porcentaje', valor: c.valor, minimo: num(c.minimo), desde: s(c.desde), hasta: s(c.hasta) }));
  if (d.locales?.length) C.locales = d.locales.filter((l) => s(l.id) && s(l.nombre) && s(l.telefono) && l.foto?.a).map((l) => ({
    id: l.id, nombre: s(l.nombre), calle: s(l.calle) ?? '', codigoPostal: s(l.codigoPostal) ?? '', localidad: s(l.localidad) ?? s(l.nombre), provincia: s(l.provincia) ?? 'Tarragona', telefono: s(l.telefono), whatsapp: s(l.whatsapp) ?? '', placeId: s(l.placeId) ?? '', lat: l.lat, lng: l.lng,
    valoracion: { media: l.valoracion?.media ?? 0, numero: l.valoracion?.numero ?? 0 }, servicios: { mesa: !!l.servicios?.mesa, recoger: !!l.servicios?.recoger, domicilio: !!l.servicios?.domicilio }, pedidoOnline: lista(l.pedidoOnline).filter((p) => s(p.nombre) && /^https:/.test(p.url ?? '')).map((p) => ({ nombre: s(p.nombre), url: p.url })), texto: dos(l.texto) ?? { es: '' },
    ...con({ foto: foto(l.foto, 'grande'), fotoNoche: foto(l.fotoNoche, 'grande'), fotoDentro: foto(l.fotoDentro, 'grande') }),
    horario: Object.fromEntries(DIAS.map((k) => { const h = l.horario?.[k]; return [k, !h || h.cerrado || !h.abre || !h.cierra ? { cerrado: true } : { cerrado: false, abre: h.abre, cierra: h.cierra, ...(h.partido && h.abre2 && h.cierra2 && { abre2: h.abre2, cierra2: h.cierra2 }) }]; })),
    diasEspeciales: lista(l.diasEspeciales).filter((e) => s(e.desde) && s(e.tipo)).map((e) => con({ desde: e.desde, hasta: s(e.hasta), tipo: e.tipo, ...(e.tipo === 'horario' && { abre: e.abre, cierra: e.cierra }) })),
  }));
  if (d.opiniones) C.opiniones = d.opiniones.filter((o) => dos(o.texto)).map((o) => con({ texto: dos(o.texto), local: s(o.local) }));
  if (d.preguntas) C.preguntas = d.preguntas.filter((q) => dos(q.p) && dos(q.r)).map((q) => ({ p: dos(q.p), r: dos(q.r) }));
  return C;
}

const MED = { grande: [1500, 700], plato: [420], compartir: [1200] };
/** Fotos que ya tiene la web: se reconocen por su huella y no se bajan otra vez. */
export function fotosPropias(raiz = '.') {
  const m = new Map(), pon = (src, r) => { const f = path.join(raiz, 'public', src); if (fs.existsSync(f)) m.set(createHash('sha1').update(fs.readFileSync(f)).digest('hex'), r); };
  Object.values(JSON.parse(fs.readFileSync(path.join(raiz, 'src/data/medidas.json'), 'utf8'))).forEach((r) => r?.src && pon(r.src, r));
  for (const f of fs.readdirSync(path.join(raiz, 'public/img/carta'))) pon(`/img/carta/${f}`, { src: `/img/carta/${f}`, w: 420, h: 300 });
  return m;
}
/** Traduce una foto del panel a archivos de la web y apunta en `bajar` lo que falta. */
export const traductor = (propias, bajar) => (f, tipo) => {
  const { url, sha1hash: h, w, h: al } = f.a, c = f.crop, r = c && [c.top, c.bottom, c.left, c.right].some((v) => v > 0.001) ? { x: Math.round(c.left * w), y: Math.round(c.top * al), w: Math.round(w * (1 - c.left - c.right)), h: Math.round(al * (1 - c.top - c.bottom)) } : null;
  const pc = (v) => Math.round(Math.min(1, Math.max(0, v)) * 100), hx = f.hotspot?.x ?? 0.5, hy = f.hotspot?.y ?? 0.5, fx = r ? (hx * w - r.x) / r.w : hx, fy = r ? (hy * al - r.y) / r.h : hy, pos = pc(fx) === 50 && pc(fy) === 50 ? undefined : `${pc(fx)}% ${pc(fy)}%`;
  if (!r && propias.has(h) && (tipo !== 'plato' || !pos)) return { ...propias.get(h), ...(pos && { pos }) };
  const W = r?.w ?? w, H = r?.h ?? al, uno = (ancho) => {
    const fijo = tipo === 'plato' ? 300 : tipo === 'compartir' ? 630 : 0, q = new URLSearchParams({ ...(r && { rect: [r.x, r.y, r.w, r.h].join() }), w: ancho, ...(fijo && { h: fijo, fit: 'crop', crop: 'focalpoint', 'fp-x': (pc(fx) / 100).toString(), 'fp-y': (pc(fy) / 100).toString() }), fm: tipo === 'compartir' ? 'jpg' : 'webp', q: 80 });
    const dir = `${url}?${q}`, n = `/img/panel/${createHash('sha1').update(h + q).digest('hex').slice(0, 14)}.${tipo === 'compartir' ? 'jpg' : 'webp'}`; bajar.set(n, dir); return n;
  };
  if (tipo !== 'grande') { const w0 = MED[tipo][0]; return { src: uno(w0), w: w0, h: tipo === 'plato' ? 300 : 630 }; }
  const g = Math.min(MED.grande[0], W); return { src: uno(g), ...(W > 900 && { peq: uno(MED.grande[1]) }), w: g, h: Math.round((H * g) / W), ...(pos && { pos }) };
};

async function main() {
  const p = JSON.parse(fs.readFileSync('studio/proyecto.json', 'utf8')); if (!p.projectId) return console.log('Panel sin conectar (studio/proyecto.json): se usa src/data/contenido.json.');
  const r = await fetch(`https://${p.projectId}.api.sanity.io/v2025-02-19/data/query/${p.dataset}?perspective=published`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ query: CONSULTA }), signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`Sanity respondió ${r.status}: ${(await r.text()).slice(0, 200)}`);
  const { result: d } = await r.json(); if (!d.carta?.length || !d.locales?.length) return console.warn('El panel aún no tiene carta o locales: la web se queda como estaba.');
  const f = 'src/data/contenido.json', antes = JSON.parse(fs.readFileSync(f, 'utf8')), bajar = new Map(), C = convertir(d, antes, traductor(fotosPropias(), bajar));
  if (!C.carta.length || !C.locales.length) throw new Error('faltan datos obligatorios de la carta o de los locales');
  const dir = 'public/img/panel'; fs.mkdirSync(dir, { recursive: true }); const faltan = [...bajar].filter(([n]) => !fs.existsSync(`public${n}`));
  // Si una foto no baja, no se escribe nada: mejor la web de antes que una con huecos
  while (faltan.length) await Promise.all(faltan.splice(0, 6).map(async ([n, u]) => { const q = await fetch(u, { signal: AbortSignal.timeout(30000) }); if (!q.ok) throw new Error(`foto ${n}: ${q.status}`); fs.writeFileSync(`public${n}`, Buffer.from(await q.arrayBuffer())); }));
  fs.writeFileSync(f, JSON.stringify(C, null, 1) + '\n'); for (const n of fs.readdirSync(dir)) if (!bajar.has(`/img/panel/${n}`)) fs.unlinkSync(`${dir}/${n}`);
  console.log(`Panel: ${C.locales.length} locales, ${C.carta.reduce((n, q) => n + q.platos.length, 0)} platos, ${C.ofertas.length} ofertas y ${bajar.size} fotos nuevas.`);
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main().catch((e) => console.warn(`No se ha podido leer el panel (${e.message}). La web se queda como estaba.`));
