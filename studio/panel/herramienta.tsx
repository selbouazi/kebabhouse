import { useMemo } from 'react'
import { useClient, useWorkspace, type NavbarProps, type SanityClient, type Tool } from 'sanity'
import { route, useRouter, useRouterState } from 'sanity/router'
import { Almacen, type Doc, type Puente } from './almacen'
import { direccionFoto } from './foto'
import { Panel } from './Panel'

export const TIPOS = ['seccion', 'local', 'ofertas', 'cupones', 'pedido', 'aviso', 'textos', 'fotos', 'opiniones', 'preguntas', 'ajustes']
function puente(cliente: SanityClient): Puente {
  const { projectId = '', dataset = '' } = cliente.config(), c = cliente.withConfig({ perspective: 'raw', useCdn: false })
  return {
    clave: `${projectId}/${dataset}`, urlFoto: (f, a) => direccionFoto(projectId, dataset, f, a),
    leer: () => c.fetch<Doc[]>('*[_type in $t && !(_id in path("versions.**"))]', { t: TIPOS }, { tag: 'panel.leer' }),
    enviar: async (mutations) => void (await c.request({ method: 'POST', uri: `/data/mutate/${dataset}`, query: { visibility: 'sync' }, body: { mutations }, tag: 'panel.publicar' })),
    subirFoto: async (f) => (await c.assets.upload('image', f, { filename: f.type === 'image/webp' ? 'foto.webp' : 'foto.jpg' }))._id,
  }
}
function EnSanity() {
  const cliente = useClient({ apiVersion: '2025-02-19' }), { basePath, auth } = useWorkspace(), router = useRouter(), p = useRouterState((s) => s.pantalla), almacen = useMemo(() => new Almacen(puente(cliente)), [cliente])
  return <Panel almacen={almacen} paso={typeof p === 'string' ? p : ''} onPaso={(pantalla) => router.navigate(pantalla ? { pantalla } : {})} extras={[{ t: 'Editor de Sanity', on: () => router.navigateUrl({ path: `${basePath.replace(/\/$/, '')}/structure` }) }, { t: 'Cerrar sesión', on: () => void auth.logout?.() }]} />
}
/** Lo primero que se abre. El editor de Sanity queda como «modo avanzado». */
export const panel: Tool = { name: 'panel', title: 'Panel', component: EnSanity, router: route.create('/', [route.create('/:pantalla')]) }
/** En el panel no sale la barra de Sanity; en el modo avanzado, sale con la vuelta. */
export function Barra(props: NavbarProps) {
  const router = useRouter(), activa = useRouterState((s) => s.tool); if (!activa || activa === 'panel') return null
  return <><button type="button" className="kh-vuelve" onClick={() => router.navigate({ tool: 'panel' })}>Volver al panel</button>{props.renderDefault(props)}</>
}
