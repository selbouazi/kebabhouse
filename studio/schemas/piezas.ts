import { defineField, defineType } from 'sanity'

const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const cada = (de: number, a: number) => Array.from({ length: (a - de) / 15 + 1 }, (_, i) => hhmm(de + i * 15))
/** Horas de una lista, sin teclear. Para cerrar se puede pasar de medianoche. */
export const ABRE = cada(360, 1425)
export const CIERRA = [...cada(360, 1440).map((h) => ({ value: h, title: h === '24:00' ? '24:00 (medianoche)' : h })), ...cada(15, 330).map((h) => ({ value: h, title: `${h} (de madrugada)` }))]
export const DIAS = [['lunes', 'Lunes'], ['martes', 'Martes'], ['miercoles', 'Miércoles'], ['jueves', 'Jueves'], ['viernes', 'Viernes'], ['sabado', 'Sábado'], ['domingo', 'Domingo']] as const

const madrugada = (v: string) => v < '06:00'
export const siHace = (hace: (p: any) => boolean) => (v: string | undefined, c: { parent?: unknown }) => (hace(c.parent) && !v ? 'Falta la hora' : true)
/** La hora existe y va después de la otra; al cerrar se admite la madrugada. */
export const trasDe = (antes: string, hace: (p: any) => boolean = () => true, noche = true) => (v: string | undefined, c: { parent?: unknown }) => {
  const p = c.parent as any; if (!hace(p)) return true
  return !v ? 'Falta la hora' : noche && madrugada(v) ? true : p?.[antes] && v <= p[antes] ? 'Tiene que ser más tarde que la hora anterior' : true
}

export const obligatorio = (r: any) => r.required().error('No puede quedar vacío')
export const linea = (name: string, title: string, o: any = {}) => defineField({ name, title, type: 'string', ...o })
export const interruptor = (name: string, title: string, o: any = {}) => defineField({ name, title, type: 'boolean', initialValue: false, options: { layout: 'switch' }, ...o })
export const euros = (name: string, title: string, o: any = {}) => defineField({ name, title, type: 'number', validation: (r: any) => r.required().min(0).max(500).precision(2).error('Pon el precio en euros, por ejemplo 8,50'), ...o })
export const orden = defineField({ name: 'orden', title: 'Posición', type: 'number', initialValue: 100, description: 'De menor a mayor: 10 sale antes que 20.', validation: (r) => r.required() })
export const enlaceId = (de: string, description: string) => defineField({ name: 'identificador', title: 'Nombre en la dirección web', type: 'slug', description, options: { source: de, maxLength: 40 }, validation: (r) => r.required().custom((v: any) => (/^[a-z0-9]+(-[a-z0-9]+)*$/.test(v?.current ?? '') ? true : 'Solo minúsculas, números y guiones')) })
export const fechas = (group?: string) => [
  defineField({ name: 'desde', title: 'Desde', type: 'date', group, options: { dateFormat: 'DD/MM/YYYY' }, description: 'Vacío: ya.' }),
  defineField({ name: 'hasta', title: 'Hasta', type: 'date', group, options: { dateFormat: 'DD/MM/YYYY' }, description: 'Último día. Se quita solo. Vacío: sin fin.', validation: (r) => r.custom((v, c) => (v && (c.parent as any)?.desde > v ? 'Tiene que ser después de «Desde»' : true)) }),
]
export const dia_ = (f?: string) => (f ? f.split('-').reverse().join('/') : '¿qué día?')
export const precio_ = (n?: number) => (typeof n === 'number' ? `${n.toFixed(2).replace('.', ',')} €` : '')

const AYUDA = 'Si dejas el catalán vacío, en la página en catalán sale el castellano.'
const dos = (name: string, title: string, type: 'string' | 'text') => defineType({
  name, title, type: 'object', options: { columns: 2 },
  fields: [
    defineField({ name: 'es', title: 'Castellano', type, ...(type === 'text' ? { rows: 3 } : {}) } as any),
    defineField({ name: 'ca', title: 'Catalán', type, ...(type === 'text' ? { rows: 3 } : {}) } as any),
  ],
})
export const corto = dos('corto', 'Texto en dos idiomas', 'string')
export const largo = dos('largo', 'Texto largo en dos idiomas', 'text')
/** Campo de texto en castellano y catalán. `max`: aviso si queda largo para el diseño. */
export const enDos = (name: string, title: string, o: any = {}) => {
  const { largo: l, max, opcional, description, ...resto } = o
  return defineField({
    name, title, type: l ? 'largo' : 'corto', description: description ?? (l ? AYUDA : undefined), ...resto,
    validation: (r: any) => [
      r.custom((v: any) => (opcional || v?.es?.trim() ? true : 'Escribe al menos el texto en castellano')),
      ...(max ? [r.custom((v: any) => ([v?.es, v?.ca].some((t) => (t?.length ?? 0) > max) ? `Es largo: mejor por debajo de ${max} letras` : true)).warning()] : []),
    ],
  } as any)
}
/** Foto con punto de interés y, si hace falta, su descripción. */
export const foto = (name: string, title: string, o: any = {}) => {
  const { alt, obliga, ...resto } = o
  return defineField({
    name, title, type: 'image', options: { hotspot: true, accept: 'image/jpeg,image/png,image/webp' }, ...resto,
    ...(alt ? { fields: [enDos('alt', 'Qué se ve en la foto', { opcional: true, description: 'Lo leen las personas ciegas y Google.' })] } : {}),
    ...(obliga ? { validation: (r: any) => r.required().custom((v: any) => (v?.asset ? true : 'Falta la foto')) } : {}),
  } as any)
}
