/** Lo que usan las dos caras del panel. */
import { estado, type Especial, type Tramos } from '../../src/lib/horario'
import type { Doc } from './almacen'
import { DIAS } from './campos'

const tramos = (l: Doc): Tramos => DIAS.map(([d]) => { const h = l.horario?.[d]; return !h || h.cerrado ? [] : ([[h.abre, h.cierra], h.partido ? [h.abre2, h.cierra2] : []].filter(([x, y]) => x && y) as [string, string][]) })
export const ahoraEn = (l: Doc) => estado(tramos(l), (l.diasEspeciales ?? []).filter((x: any) => x.desde).map((x: any) => [x.desde, x.hasta || x.desde, x.tipo, x.abre, x.cierra] as Especial))
export const slug = (l: Doc) => l.identificador?.current as string
export const fecha = (f?: string) => (f ? f.split('-').reverse().join('/') : '')
export const dice = (h: any) => (!h || h.cerrado ? 'Cerrado' : `${h.abre ?? '?'} a ${h.cierra ?? '?'}${h.partido ? ` y ${h.abre2 ?? '?'} a ${h.cierra2 ?? '?'}` : ''}`)
