// Prepara la primera carga del panel con todo lo que ya tiene la web: npm run carga-sanity, y luego npm run cargar en studio/.
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const con = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '' && !(Array.isArray(v) && !v.length)));
export function documentos(C) {
  const corto = (v) => (v?.es ? { _type: 'corto', ...con(v) } : undefined), largo = (v) => (v?.es ? { _type: 'largo', ...con(v) } : undefined), slug = (v) => ({ _type: 'slug', current: v });
  const foto = (f) => { const a = f?.src && path.resolve('public', f.src.slice(1)); return a && fs.existsSync(a) ? con({ _type: 'image', _sanityAsset: `image@${pathToFileURL(a).href}`, alt: corto(f.alt), hotspot: f.pos && { _type: 'sanity.imageHotspot', x: parseInt(f.pos) / 100, y: parseInt(f.pos.split(' ')[1]) / 100, width: .4, height: .4 } }) : undefined; };
  const claves = (l, tipo, f) => (l ?? []).map((v, i) => con({ _key: v.id ?? `${tipo}-${i}`, _type: tipo, ...f(v) })), pre = (q) => ({ nombre: corto(q.nombre), precio: q.precio }), A = C.ajustes, LARGOS = new Set(['portadaTexto', 'cuantosTexto']);
  return [
    { _id: 'ajustes', _type: 'ajustes', nombre: A.nombre, ambiente: A.ambiente, colores: A.colores, secciones: claves(A.secciones, 'bloque', (cual) => ({ cual })), redes: con(A.redes), seo: { titulo: corto(A.seo.titulo), texto: largo(A.seo.texto) }, legal: con(A.legal) },
    { _id: 'textos', _type: 'textos', ...Object.fromEntries(Object.entries(C.textos).map(([k, v]) => [k, LARGOS.has(k) ? largo(v) : corto(v)])) },
    con({ _id: 'aviso', _type: 'aviso', activo: !!C.aviso.activo, texto: corto(C.aviso.texto), desde: C.aviso.desde, hasta: C.aviso.hasta }),
    con({ _id: 'pedido', _type: 'pedido', activo: C.pedido.activo, carnes: claves(C.pedido.carnes, 'corto', con), salsas: claves(C.pedido.salsas, 'corto', con), nota: largo(C.pedido.nota) }),
    { _id: 'fotos', _type: 'fotos', portada: foto(C.fotos.portada), escaparate: claves(C.escaparate, 'estrella', (e) => ({ plato: e.plato, foto: foto(e.foto), recortada: !!e.recortada })) },
    { _id: 'ofertas', _type: 'ofertas', lista: claves(C.ofertas, 'oferta', ({ id, ...o }) => ({ ...o, nombre: corto(o.nombre), contenido: corto(o.contenido) })) },
    { _id: 'cupones', _type: 'cupones', lista: claves(C.cupones, 'cupon', (c) => ({ ...c, texto: corto(c.texto) })) },
    ...C.locales.map((l, i) => { const { id, ...r } = l; return con({ ...r, _id: `local-${id}`, _type: 'local', identificador: slug(id), orden: (i + 1) * 10, texto: largo(l.texto), foto: foto(l.foto), fotoNoche: foto(l.fotoNoche), fotoDentro: foto(l.fotoDentro), horario: Object.fromEntries(Object.entries(l.horario).map(([k, h]) => [k, con({ _type: 'dia', ...h, cerrado: !!h.cerrado, partido: !!h.abre2 })])), pedidoOnline: claves(l.pedidoOnline, 'app', (p) => p), diasEspeciales: claves(l.diasEspeciales, 'diaEspecial', (e) => e) }); }),
    ...C.carta.map((q, i) => con({ _id: `seccion-${q.id}`, _type: 'seccion', identificador: slug(q.id), orden: (i + 1) * 10, nombre: corto(q.nombre), corto: corto(q.corto), nota: corto(q.nota), foto: foto(q.foto), platos: claves(q.platos, 'plato', ({ id, fotoReal, destacado, ...p }) => ({ ...p, nombre: corto(p.nombre), descripcion: corto(p.descripcion), foto: foto(p.foto), menu: p.menu && { precio: p.menu.precio, que: corto(p.menu.que) }, tamanos: claves(p.tamanos, 'tamano', pre), extras: claves(p.extras, 'extra', pre) })) })),
    { _id: 'opiniones', _type: 'opiniones', lista: claves(C.opiniones, 'opinion', (o) => ({ texto: largo(o.texto), local: o.local && { _type: 'reference', _ref: `local-${o.local}` } })) },
    { _id: 'preguntas', _type: 'preguntas', lista: claves(C.preguntas, 'pregunta', (q) => ({ p: corto(q.p), r: largo(q.r) })) },
  ];
}
if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const D = documentos(JSON.parse(fs.readFileSync('src/data/contenido.json', 'utf8'))), t = D.map((d) => JSON.stringify(d)).join('\n') + '\n'; fs.mkdirSync('studio/carga', { recursive: true }); fs.writeFileSync('studio/carga/kebabhouse.ndjson', t);
  console.log(`studio/carga/kebabhouse.ndjson: ${D.length} documentos y ${(t.match(/_sanityAsset/g) ?? []).length} fotos.`);
}
