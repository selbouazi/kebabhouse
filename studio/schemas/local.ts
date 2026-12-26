import { defineArrayMember, defineField, defineType } from 'sanity'
import { telefonoInternacional } from '../../src/lib/redes.mjs'
import { ABRE, CIERRA, DIAS, dia_, enDos, enlaceId, foto, interruptor, linea, obligatorio, orden, siHace, trasDe } from './piezas'

const telefono = (v?: string) => (telefonoInternacional(v) === null ? 'No parece un teléfono. Escríbelo así: 977 40 59 64' : true)
const hora = (name: string, title: string, list: any[], o: any = {}) => defineField({ name, title, type: 'string', options: { list }, ...o })
const abierto = (p: any) => !p?.cerrado, partido = (p: any) => !p?.cerrado && !!p?.partido

export const dia = defineType({
  name: 'dia', title: 'Día', type: 'object', options: { columns: 2 },
  fields: [
    interruptor('cerrado', 'Cerrado todo el día'),
    interruptor('partido', 'Cierra a mediodía', { hidden: ({ parent }: any) => !abierto(parent) }),
    hora('abre', 'Abre', ABRE, { hidden: ({ parent }: any) => !abierto(parent), validation: (r: any) => r.custom(siHace(abierto)) }),
    hora('cierra', 'Cierra', CIERRA, { hidden: ({ parent }: any) => !abierto(parent), validation: (r: any) => r.custom(trasDe('abre', abierto)) }),
    hora('abre2', 'Vuelve a abrir', ABRE, { hidden: ({ parent }: any) => !partido(parent), validation: (r: any) => r.custom(trasDe('cierra', partido, false)) }),
    hora('cierra2', 'Cierra por la noche', CIERRA, { hidden: ({ parent }: any) => !partido(parent), validation: (r: any) => r.custom(trasDe('abre2', partido)) }),
  ],
})
const otro = (p: any) => p?.tipo === 'horario'
export const diaEspecial = defineType({
  name: 'diaEspecial', title: 'Día especial', type: 'object',
  fields: [
    defineField({ name: 'desde', title: 'Día', type: 'date', options: { dateFormat: 'DD/MM/YYYY' }, validation: (r) => r.required().error('Elige el día') }),
    defineField({ name: 'hasta', title: 'Hasta', type: 'date', options: { dateFormat: 'DD/MM/YYYY' }, description: 'Solo si son varios días.', validation: (r) => r.custom((v, c) => (v && (c.parent as any)?.desde > v ? 'Tiene que ser después del primer día' : true)) }),
    defineField({ name: 'tipo', title: 'Qué pasa ese día', type: 'string', initialValue: 'cerrado', options: { layout: 'radio', list: [{ value: 'cerrado', title: 'Cerrado' }, { value: 'horario', title: 'Abierto con otro horario' }, { value: 'llama', title: 'No es seguro: la web pide que llamen antes' }] }, validation: (r) => r.required().error('Elige una opción') }),
    hora('abre', 'Abre', ABRE, { hidden: ({ parent }: any) => !otro(parent), validation: (r: any) => r.custom(siHace(otro)) }),
    hora('cierra', 'Cierra', CIERRA, { hidden: ({ parent }: any) => !otro(parent), validation: (r: any) => r.custom(trasDe('abre', otro)) }),
    linea('motivo', 'Motivo', { description: 'Para acordaros vosotros. No sale en la web.' }),
  ],
  preview: { select: { d: 'desde', h: 'hasta', t: 'tipo', m: 'motivo', a: 'abre', c: 'cierra' }, prepare: ({ d, h, t, m, a, c }: any) => ({ title: `${dia_(d)}${h && h !== d ? ` al ${dia_(h)}` : ''}${m ? `, ${m}` : ''}`, subtitle: t === 'horario' ? `De ${a ?? '?'} a ${c ?? '?'}` : t === 'llama' ? 'La web pide que llamen antes' : 'Cerrado' }) },
})

export const local = defineType({
  name: 'local', title: 'Local', type: 'document',
  orderings: [{ title: 'Posición', name: 'orden', by: [{ field: 'orden', direction: 'asc' }] }],
  groups: [{ name: 'horario', title: 'Horario', default: true }, { name: 'especial', title: 'Festivos' }, { name: 'contacto', title: 'Teléfono y servicios' }, { name: 'donde', title: 'Dirección' }, { name: 'ficha', title: 'Texto y fotos' }, { name: 'google', title: 'Google' }],
  fields: [
    defineField({ name: 'horario', title: 'Horario de cada semana', type: 'object', group: 'horario', fields: DIAS.map(([name, title]) => defineField({ name, title, type: 'dia', validation: (r) => r.required() })) }),
    defineField({ name: 'diasEspeciales', title: 'Festivos, vacaciones y días con otro horario', type: 'array', of: [defineArrayMember({ type: 'diaEspecial' })], group: 'especial', description: 'Los que ya han pasado no molestan: la web los ignora.' }),
    linea('telefono', 'Teléfono', { group: 'contacto', validation: (r: any) => [obligatorio(r), r.custom(telefono)] }),
    linea('whatsapp', 'WhatsApp para pedidos', { group: 'contacto', description: 'Aquí llegan los pedidos de este local. Vacío: la web ayuda a pedir por teléfono.', validation: (r: any) => r.custom(telefono) }),
    defineField({ name: 'servicios', title: 'Se puede', type: 'object', group: 'contacto', fields: [interruptor('mesa', 'Comer allí'), interruptor('recoger', 'Pedir para llevar'), interruptor('domicilio', 'Pedir a domicilio')] }),
    defineField({ name: 'pedidoOnline', title: 'Apps de reparto', type: 'array', group: 'contacto', description: 'Glovo, Uber Eats, Just Eat…', of: [defineArrayMember({ name: 'app', type: 'object', fields: [linea('nombre', 'Nombre', { validation: obligatorio }), defineField({ name: 'url', title: 'Enlace', type: 'url', validation: (r) => r.required().uri({ scheme: ['https'] }) })] })] }),
    linea('nombre', 'Nombre del local', { group: 'donde', description: 'Como lo dice la gente: El Vendrell, Cunit.', validation: obligatorio }),
    linea('calle', 'Calle y número', { group: 'donde', validation: obligatorio }),
    linea('codigoPostal', 'Código postal', { group: 'donde', validation: (r: any) => r.required().regex(/^\d{5}$/).error('Son cinco números') }),
    linea('localidad', 'Población', { group: 'donde', validation: obligatorio }), linea('provincia', 'Provincia', { group: 'donde', initialValue: 'Tarragona', validation: obligatorio }),
    defineField({ name: 'lat', title: 'Latitud', type: 'number', group: 'donde', description: 'Para «¿Cuál me pilla más cerca?». Solo se toca si os mudáis.', validation: (r) => r.required().min(-90).max(90) }),
    defineField({ name: 'lng', title: 'Longitud', type: 'number', group: 'donde', validation: (r) => r.required().min(-180).max(180) }),
    { ...orden, group: 'donde' }, { ...enlaceId('nombre', 'La página queda en /kebab-nombre/. No lo cambies: rompe los QR de las mesas.'), group: 'donde' },
    enDos('texto', 'Cómo es', { group: 'ficha', largo: true, max: 160 }),
    foto('foto', 'Foto principal', { group: 'ficha', alt: true, obliga: true }), foto('fotoNoche', 'La misma, de noche', { group: 'ficha', alt: true, description: 'Con ella sale el botón «Ver de noche».' }), foto('fotoDentro', 'Por dentro', { group: 'ficha', alt: true }),
    defineField({ name: 'valoracion', title: 'Nota en Google', type: 'object', group: 'google', options: { columns: 2 }, description: 'Cópiala de vuestra ficha de vez en cuando: no se actualiza sola.', fields: [defineField({ name: 'media', title: 'Nota media', type: 'number', validation: (r) => r.min(1).max(5) }), defineField({ name: 'numero', title: 'Opiniones en total', type: 'number', validation: (r) => r.integer().min(0) })] }),
    linea('placeId', 'Identificador de Google Maps', { group: 'google', description: 'Con él funcionan «Cómo llegar» y «Dejar la tuya». Solo cambia si Google crea otra ficha.', validation: obligatorio }),
  ],
  preview: { select: { title: 'nombre', subtitle: 'calle', media: 'foto' } },
})
