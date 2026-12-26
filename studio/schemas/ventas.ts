import { defineArrayMember, defineField, defineType } from 'sanity'
import { DIAS, enDos, euros, fechas, interruptor, linea, precio_ } from './piezas'

const fijo = (title: string) => ({ prepare: () => ({ title }) })

export const oferta = defineType({
  name: 'oferta', title: 'Oferta', type: 'object',
  fields: [
    enDos('nombre', 'Nombre'), enDos('contenido', 'Qué entra'), euros('precio', 'Precio'),
    defineField({ name: 'tipo', title: '¿Es de dürums o de pizzas?', type: 'string', options: { layout: 'radio', list: [{ value: 'durum', title: 'Dürums o kebabs' }, { value: 'pizza', title: 'Pizzas' }] }, description: 'Lo usa «¿Cuántos sois?» para recomendar. Sin marcar: la oferta sale en la carta, pero no se recomienda ahí.' }),
    defineField({ name: 'raciones', title: 'Cuántos dürums o pizzas trae', type: 'number', hidden: ({ parent }) => !(parent as any)?.tipo, validation: (r) => r.integer().min(1).max(20).custom((v, c) => ((c.parent as any)?.tipo && !v ? 'Hace falta para echar la cuenta' : true)) }),
    defineField({ name: 'dias', title: 'Solo estos días', type: 'array', of: [{ type: 'string' }], options: { layout: 'grid', list: DIAS.map(([value, title]) => ({ value, title })) }, description: 'Sin marcar: todos los días.' }),
    ...fechas(), interruptor('oculto', 'Esconder esta oferta'),
  ],
  preview: { select: { t: 'nombre.es', p: 'precio', o: 'oculto', d: 'dias' }, prepare: ({ t, p, o, d }: any) => ({ title: t, subtitle: [precio_(p), d?.length ? d.join(', ') : '', o ? 'Escondida' : ''].filter(Boolean).join(', ') }) },
})
export const ofertas = defineType({
  name: 'ofertas', title: 'Ofertas', type: 'document',
  fields: [defineField({ name: 'lista', title: 'Ofertas', type: 'array', of: [defineArrayMember({ type: 'oferta' })], description: 'Arrastra para ordenarlas. Se quitan solas al pasar la fecha.' })],
  preview: fijo('Ofertas'),
})

export const cupon = defineType({
  name: 'cupon', title: 'Cupón', type: 'object',
  fields: [
    linea('codigo', 'Código', { description: 'Corto y fácil de decir: CUNIT10.', validation: (r: any) => r.required().regex(/^[A-Za-z0-9]{3,16}$/).error('De 3 a 16 letras y números, sin espacios') }),
    enDos('texto', 'Qué ve quien lo pone', { description: 'Por ejemplo: 10 % menos en tu pedido.' }),
    defineField({ name: 'tipo', title: 'Descuento', type: 'string', initialValue: 'porcentaje', options: { layout: 'radio', list: [{ value: 'porcentaje', title: 'Tanto por ciento' }, { value: 'euros', title: 'Euros' }] }, validation: (r) => r.required() }),
    defineField({ name: 'valor', title: 'Cuánto', type: 'number', validation: (r) => r.required().positive().custom((v, c) => ((c.parent as any)?.tipo === 'porcentaje' && (v ?? 0) > 100 ? 'No puede pasar del 100 %' : true)) }),
    euros('minimo', 'Pedido mínimo', { validation: (r: any) => r.min(0) }),
    ...fechas(),
  ],
  preview: { select: { c: 'codigo', t: 'tipo', v: 'valor' }, prepare: ({ c, t, v }: any) => ({ title: c, subtitle: t === 'euros' ? precio_(v) : `${v ?? '?'} %` }) },
})
export const cupones = defineType({
  name: 'cupones', title: 'Cupones', type: 'document',
  description: 'El descuento sale en el mensaje del pedido y lo aplicáis vosotros al cobrar. Los códigos se pueden ver en el código de la web: no los uses para algo secreto.',
  fields: [defineField({ name: 'lista', title: 'Cupones', type: 'array', of: [defineArrayMember({ type: 'cupon' })], validation: (r) => r.custom((v: any) => { const k = (v ?? []).map((c: any) => c.codigo?.toLowerCase()); return new Set(k).size === k.length ? true : 'Hay dos cupones con el mismo código' }) })],
  preview: fijo('Cupones'),
})

const listaTextos = (name: string, title: string, description: string) => defineField({ name, title, type: 'array', of: [defineArrayMember({ type: 'corto', preview: { select: { title: 'es', subtitle: 'ca' } } as any })], description })
export const pedido = defineType({
  name: 'pedido', title: 'Pedidos', type: 'document',
  description: 'El pedido llega por WhatsApp al número de cada local (se pone en «Locales y horarios»). Sin WhatsApp, la web ayuda a pedir por teléfono.',
  fields: [
    interruptor('activo', 'Se puede montar el pedido en la web', { initialValue: true, description: 'Apagado: la carta se ve, pero sin botones de añadir.' }),
    listaTextos('carnes', 'Carnes a elegir', 'La primera sale marcada.'),
    listaTextos('salsas', 'Salsas a elegir', 'Vacío: no se pregunta.'),
    enDos('nota', 'Nota al final del pedido', { opcional: true, largo: true }),
  ],
  preview: fijo('Pedidos'),
})
export const aviso = defineType({
  name: 'aviso', title: 'Aviso en la web', type: 'document', description: 'Una frase en lo más alto de la web: «El lunes cerramos», «Nuevo taco esta semana»…',
  fields: [interruptor('activo', 'Enseñar el aviso'), enDos('texto', 'Aviso', { max: 110, opcional: true }), ...fechas()],
  validation: (r) => r.custom((d: any) => (d?.activo && !d?.texto?.es?.trim() ? 'Escribe el aviso o apágalo' : true)),
  preview: fijo('Aviso en la web'),
})
