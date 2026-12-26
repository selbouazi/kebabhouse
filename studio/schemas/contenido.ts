import { defineArrayMember, defineField, defineType } from 'sanity'
import { REDES, enlaceRed } from '../../src/lib/redes.mjs'
import { ColorInput, PlatoInput } from '../piezas/entradas'
import { enDos, foto, interruptor, linea, obligatorio } from './piezas'

const fijo = (title: string) => ({ prepare: () => ({ title }) })

export const TEXTOS: [string, string, any?][] = [
  ['portadaTexto', 'Frase de la portada', { largo: true, max: 90 }], ['boton', 'Botón de la portada', { max: 28 }], ['platosTitulo', 'Título de los platos estrella', { max: 50 }],
  ['cuantosTitulo', 'Título de «¿Cuántos sois?»', { max: 30 }], ['cuantosTexto', 'Texto de «¿Cuántos sois?»', { largo: true, max: 120 }], ['cartaTitulo', 'Título de la carta en la portada', { max: 50 }],
  ['localesTitulo', 'Título de los locales', { max: 40 }], ['opinionesTitulo', 'Título de las opiniones', { max: 45 }], ['preguntasTitulo', 'Título de las preguntas', { max: 30 }], ['pieLema', 'Frase del final', { max: 60 }],
]
export const textos = defineType({ name: 'textos', title: 'Textos', type: 'document', fields: TEXTOS.map(([n, t, o]) => enDos(n, t, o)), preview: fijo('Textos') })

export const estrella = defineType({
  name: 'estrella', title: 'Plato estrella', type: 'object',
  fields: [
    linea('plato', 'Plato', { components: { input: PlatoInput }, validation: obligatorio, description: 'El nombre y el precio salen de la carta.' }),
    foto('foto', 'Foto grande', { alt: true, obliga: true, description: 'De cerca y con buena luz; de 1500 píxeles o más.' }),
    interruptor('recortada', 'Es un plato recortado, sin fondo', { description: 'Actívalo si es un PNG o WebP con fondo transparente: flota sobre el color y gira.' }),
  ],
  preview: { select: { title: 'plato', media: 'foto' } },
})
export const fotos = defineType({
  name: 'fotos', title: 'Fotos de la portada', type: 'document',
  fields: [
    foto('portada', 'El plato de la portada', { alt: true, obliga: true, description: 'Visto desde arriba y con el fondo quitado (PNG o WebP transparente).' }),
    defineField({ name: 'escaparate', title: 'Platos estrella', type: 'array', of: [defineArrayMember({ type: 'estrella' })], description: 'Los tres platos grandes de debajo de la portada.', validation: (r) => r.length(3).warning('Quedan mejor justo tres') }),
  ],
  preview: fijo('Fotos de la portada'),
})
export const opiniones = defineType({
  name: 'opiniones', title: 'Opiniones', type: 'document', description: 'Solo opiniones de verdad, copiadas de Google y sin cambiarlas.',
  fields: [defineField({ name: 'lista', title: 'Opiniones', type: 'array', of: [defineArrayMember({ name: 'opinion', title: 'Opinión', type: 'object', fields: [enDos('texto', 'Opinión', { largo: true, max: 160 }), defineField({ name: 'local', title: 'De qué local', type: 'reference', to: [{ type: 'local' }], options: { disableNew: true } })], preview: { select: { title: 'texto.es', subtitle: 'local.nombre' } } })] })],
  preview: fijo('Opiniones'),
})
export const preguntas = defineType({
  name: 'preguntas', title: 'Preguntas', type: 'document',
  fields: [defineField({ name: 'lista', title: 'Preguntas', type: 'array', of: [defineArrayMember({ name: 'pregunta', title: 'Pregunta', type: 'object', fields: [enDos('p', 'Pregunta'), enDos('r', 'Respuesta', { largo: true })], preview: { select: { title: 'p.es', subtitle: 'r.es' } } })] })],
  preview: fijo('Preguntas'),
})

const BLOQUES = [['platos', 'Platos estrella'], ['cuantos', '¿Cuántos sois?'], ['carta', 'La carta'], ['locales', 'Locales'], ['opiniones', 'Opiniones'], ['preguntas', 'Preguntas']]
const COLORES = [['negro', 'Rótulo (casi negro)'], ['rojo', 'Botones'], ['naranja', 'Panel naranja'], ['teja', 'Panel teja'], ['salmon', 'Panel salmón'], ['ambar', 'Panel ámbar'], ['ladrillo', 'Panel ladrillo'], ['tabaco', 'Panel tabaco']]
const lum = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((n, c, i) => n + c * [0.2126, 0.7152, 0.0722][i], 0)
const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }
/** Contra qué texto tiene que leerse cada color. */
const CONTRA: Record<string, string> = { negro: '#fff3dc', rojo: '#ffffff', naranja: '#15100e', salmon: '#15100e', ambar: '#15100e' }
export const ajustes = defineType({
  name: 'ajustes', title: 'Colores, redes, Google y legal', type: 'document',
  groups: [{ name: 'marca', title: 'Marca y colores', default: true }, { name: 'orden', title: 'Orden de la portada' }, { name: 'redes', title: 'Redes' }, { name: 'google', title: 'Google y enlaces' }, { name: 'legal', title: 'Datos legales' }],
  fields: [
    linea('nombre', 'Nombre del negocio', { group: 'marca', description: 'El rótulo: la primera palabra, el pincho y el resto.', validation: (r: any) => r.required().custom((v?: string) => (/^\S+ \S/.test(v ?? '') ? true : 'Tienen que ser dos palabras o más')) }),
    linea('ambiente', 'La fachada', { group: 'marca', initialValue: 'auto', options: { layout: 'radio', list: [{ value: 'auto', title: 'Según la hora: de noche se enciende el rótulo' }, { value: 'dia', title: 'Siempre de día' }, { value: 'noche', title: 'Siempre de noche' }] } }),
    defineField({ name: 'colores', title: 'Colores', type: 'object', group: 'marca', options: { columns: 2 }, fields: COLORES.map(([n, t]) => linea(n, t, { components: { input: ColorInput }, validation: (r: any) => [r.required().regex(/^#[0-9a-f]{6}$/i).error('Un color como #d42a17'), r.custom((v?: string) => (v && /^#[0-9a-f]{6}$/i.test(v) && CONTRA[n] && contraste(v, CONTRA[n]) < 4.5 ? 'Con este color cuesta leer el texto de encima' : true)).warning()] })) }),
    defineField({ name: 'secciones', title: 'Bloques de la portada', type: 'array', group: 'orden', description: 'Arrastra para ordenarlos. Los que quites no salen.', of: [defineArrayMember({ name: 'bloque', title: 'Bloque', type: 'object', fields: [linea('cual', 'Bloque', { options: { list: BLOQUES.map(([value, title]) => ({ value, title })) }, validation: obligatorio })], preview: { select: { c: 'cual' }, prepare: ({ c }: any) => ({ title: BLOQUES.find(([v]) => v === c)?.[1] ?? 'Elige el bloque' }) } })], validation: (r) => r.custom((v: any) => { const k = (v ?? []).map((b: any) => b.cual); return new Set(k).size === k.length ? true : 'Hay un bloque repetido' }) }),
    defineField({ name: 'redes', title: 'Redes sociales', type: 'object', group: 'redes', description: 'Pega el enlace o escribe el @usuario. Las vacías no salen.', fields: REDES.map(({ id, nombre }: any) => linea(id, nombre, { validation: (r: any) => r.custom((v?: string) => (enlaceRed(id, v) === null ? `Esto no parece una cuenta de ${nombre}` : true)) })) }),
    defineField({ name: 'seo', title: 'Cómo sale en Google', type: 'object', group: 'google', fields: [enDos('titulo', 'Título', { max: 65 }), enDos('texto', 'Descripción', { largo: true, max: 160 }), foto('imagen', 'Foto al compartir por WhatsApp', { description: 'Horizontal, 1200 × 630. Vacía: el rótulo.' })] }),
    defineField({ name: 'legal', title: 'Titular de la web', type: 'object', group: 'legal', description: 'La ley pide que salgan en el aviso legal.', fields: [linea('titular', 'Nombre o razón social'), linea('nif', 'NIF'), linea('domicilio', 'Domicilio'), linea('email', 'Correo', { validation: (r: any) => r.email().error('Revisa el correo') })] }),
  ],
  preview: fijo('Colores, redes, Google y legal'),
})
