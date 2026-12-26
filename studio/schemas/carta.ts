import { defineArrayMember, defineField, defineType } from 'sanity'
import { ALERGENOS } from '../../src/lib/alergenos.mjs'
import { LocalesInput } from '../piezas/entradas'
import { enDos, enlaceId, euros, foto, interruptor, orden, precio_ } from './piezas'

const conPrecio = (name: string, title: string) => defineArrayMember({
  name, title, type: 'object', options: { columns: 2 },
  fields: [enDos('nombre', 'Nombre'), euros('precio', 'Precio')],
  preview: { select: { t: 'nombre.es', p: 'precio' }, prepare: ({ t, p }: any) => ({ title: t, subtitle: precio_(p) }) },
})

export const plato = defineType({
  name: 'plato', title: 'Plato', type: 'object',
  groups: [{ name: 'plato', title: 'Plato', default: true }, { name: 'opciones', title: 'Tamaños, menú y extras' }, { name: 'info', title: 'Alérgenos y etiquetas' }],
  fields: [
    defineField({ name: 'agotado', title: 'Se ha acabado hoy en', type: 'array', of: [{ type: 'string' }], group: 'plato', components: { input: LocalesInput as any }, description: 'Toca el local y pulsa Publicar: en la web sale «Hoy no queda» al momento. Acuérdate de quitarlo.' }),
    enDos('nombre', 'Nombre', { group: 'plato' }),
    enDos('descripcion', 'Qué lleva', { group: 'plato', opcional: true, max: 110 }),
    euros('precio', 'Precio', { group: 'plato', description: 'Vacío: la web dice «Precio en el local».', validation: (r: any) => r.min(0).max(500).precision(2).error('Pon el precio en euros, por ejemplo 8,50') }),
    foto('foto', 'Foto', { group: 'plato', description: 'Horizontal y de cerca. Sin foto, el plato sale en la lista.' }),
    interruptor('oculto', 'Esconder este plato', { group: 'plato' }),
    defineField({ name: 'tamanos', title: 'Tamaños', type: 'array', group: 'opciones', of: [conPrecio('tamano', 'Tamaño')], description: 'Si pones tamaños, mandan sus precios.' }),
    defineField({ name: 'menu', title: 'En menú', type: 'object', group: 'opciones', options: { columns: 2, collapsible: true, collapsed: true }, fields: [euros('precio', 'Lo que se suma', { validation: (r: any) => r.min(0).max(50).precision(2) }), enDos('que', 'Con qué', { opcional: true, description: 'Por ejemplo: Patatas y bebida.' })], validation: (r) => r.custom((v: any) => (typeof v?.precio === 'number' && !v?.que?.es?.trim() ? 'Escribe con qué va el menú' : true)) }),
    defineField({ name: 'extras', title: 'Extras', type: 'array', group: 'opciones', of: [conPrecio('extra', 'Extra')], description: 'Queso, más carne… Se marcan al pedir.' }),
    interruptor('carne', 'Se elige la carne al pedir', { group: 'opciones', description: 'Las carnes se cambian en «Pedidos».' }),
    interruptor('sugerir', 'Ofrecerlo al terminar el pedido', { group: 'opciones', description: 'Sale en «¿Algo para acompañar?». Se enseñan los tres primeros.' }),
    interruptor('vegetal', 'Sin carne ni pescado', { group: 'info' }),
    interruptor('picante', 'Pica', { group: 'info' }),
    defineField({ name: 'alergenos', title: 'Alérgenos', type: 'array', group: 'info', of: [{ type: 'string' }], options: { layout: 'grid', list: (ALERGENOS as any[]).map((a) => ({ value: a.id, title: a.es[0].toUpperCase() + a.es.slice(1) })) } }),
    defineField({ name: 'soloEn', title: 'Solo se sirve en', type: 'array', of: [{ type: 'string' }], group: 'info', components: { input: LocalesInput as any }, description: 'Sin marcar: en todos los locales.' }),
  ],
  preview: {
    select: { t: 'nombre.es', p: 'precio', t0: 'tamanos.0.precio', a: 'agotado', o: 'oculto', media: 'foto' },
    prepare: ({ t, p, t0, a, o, media }: any) => ({ title: t, media, subtitle: [o ? 'Escondido' : '', a?.length ? 'AGOTADO HOY' : '', typeof t0 === 'number' ? `Desde ${precio_(t0)}` : precio_(p) || 'Sin precio'].filter(Boolean).join(', ') }),
  },
})

export const seccion = defineType({
  name: 'seccion', title: 'Sección de la carta', type: 'document',
  orderings: [{ title: 'Posición', name: 'orden', by: [{ field: 'orden', direction: 'asc' }] }],
  groups: [{ name: 'platos', title: 'Platos', default: true }, { name: 'seccion', title: 'La sección' }],
  fields: [
    defineField({ name: 'platos', title: 'Platos', type: 'array', group: 'platos', of: [defineArrayMember({ type: 'plato' })], description: 'Arrastra para cambiar el orden. Toca un plato para cambiar el precio o marcarlo agotado.' }),
    enDos('nombre', 'Título', { group: 'seccion' }),
    enDos('corto', 'Título corto', { group: 'seccion', max: 16, description: 'El de los botones de arriba de la carta.' }),
    enDos('nota', 'Nota', { group: 'seccion', opcional: true, description: 'Una frase debajo del título.' }),
    foto('foto', 'Foto de la sección', { group: 'seccion', description: 'Solo hace falta si los platos no tienen foto.' }),
    { ...orden, group: 'seccion' },
    { ...enlaceId('nombre.es', 'No lo cambies si ya hay enlaces o QR hacia la sección.'), group: 'seccion' },
  ],
  preview: { select: { t: 'nombre.es', p: 'platos', media: 'platos.0.foto', m2: 'foto' }, prepare: ({ t, p, media, m2 }: any) => { const n = Object.keys(p ?? {}).length; return { title: t, subtitle: `${n} ${n === 1 ? 'plato' : 'platos'}`, media: m2 ?? media } } },
})
