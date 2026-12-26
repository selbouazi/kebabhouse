import type { StructureResolver } from 'sanity/structure'
import { BasketIcon } from '@sanity/icons/Basket'
import { BellIcon } from '@sanity/icons/Bell'
import { CogIcon } from '@sanity/icons/Cog'
import { CommentIcon } from '@sanity/icons/Comment'
import { HelpCircleIcon } from '@sanity/icons/HelpCircle'
import { ImagesIcon } from '@sanity/icons/Images'
import { MenuIcon } from '@sanity/icons/Menu'
import { PinIcon } from '@sanity/icons/Pin'
import { StarIcon } from '@sanity/icons/Star'
import { TagIcon } from '@sanity/icons/Tag'
import { TextIcon } from '@sanity/icons/Text'

export const UNICOS = ['ofertas', 'cupones', 'pedido', 'aviso', 'textos', 'fotos', 'opiniones', 'preguntas', 'ajustes'] as const

/** El menú del panel, por orden de uso: lo que más se cambia, arriba. */
export const estructura: StructureResolver = (S) => {
  const fijo = (tipo: (typeof UNICOS)[number], titulo: string, icono: any) => S.listItem().id(tipo).title(titulo).icon(icono).child(S.document().schemaType(tipo).documentId(tipo).title(titulo))
  const lista = (tipo: string, titulo: string, icono: any) => S.listItem().id(tipo).title(titulo).icon(icono).child(S.documentTypeList(tipo).title(titulo).defaultOrdering([{ field: 'orden', direction: 'asc' }]))
  return S.list().title('Mi web').items([
    lista('seccion', 'Carta y agotados', MenuIcon),
    fijo('ofertas', 'Ofertas', StarIcon),
    fijo('cupones', 'Cupones', TagIcon),
    fijo('aviso', 'Aviso en la web', BellIcon),
    S.divider(),
    lista('local', 'Locales y horarios', PinIcon),
    fijo('pedido', 'Pedidos', BasketIcon),
    S.divider(),
    fijo('fotos', 'Fotos de la portada', ImagesIcon),
    fijo('textos', 'Textos', TextIcon),
    fijo('opiniones', 'Opiniones', CommentIcon),
    fijo('preguntas', 'Preguntas', HelpCircleIcon),
    S.divider(),
    fijo('ajustes', 'Colores, redes, Google y legal', CogIcon),
  ])
}
