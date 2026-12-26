/** El panel de prueba: lee lo publicado (es público) pero «publica» solo en la memoria del navegador. Ni cuenta ni riesgo. */
import { useSyncExternalStore } from 'react'
// @ts-expect-error Sanity no trae los tipos de react-dom, y solo hacen falta aquí
import { createRoot } from 'react-dom/client'
import proyecto from '../../proyecto.json'
import { Almacen, type Doc, type Mutacion } from '../almacen'
import * as campos from '../campos'
import { direccionFoto } from '../foto'
import { Panel } from '../Panel'
import { schemaTypes } from '../../schemas'

let D: Doc[] | null = null
const enviados: Mutacion[] = []
const almacen = new Almacen({
  clave: 'prueba', urlFoto: (f, a) => direccionFoto(proyecto.projectId, proyecto.dataset, f, a), subirFoto: async () => 'image-0-1x1-jpg',
  leer: async () => { if (!D) { const r = await fetch(`/sanity/v2025-02-19/data/query/${proyecto.dataset}?query=${encodeURIComponent('*[!(_type match "sanity.*") && !(_type match "system.*")]')}`); if (!r.ok) throw new Error(String(r.status)); D = (await r.json()).result } return structuredClone(D!) },
  enviar: async (M) => {
    const v = (window as any).falla; if (v) { (window as any).falla = 0; throw Object.assign(new Error('fallo de prueba'), { statusCode: v }) }
    for (const { patch, create } of JSON.parse(JSON.stringify(M))) { if (create) { D!.push({ ...create, _rev: '1' }); continue } const d = D!.find((x) => x._id === patch.id)!; if (d._rev !== patch.ifRevisionID) throw Object.assign(new Error('otra versión'), { statusCode: 409 }); Object.assign(d, patch.set, { _rev: String(Math.random()) }); for (const k of patch.unset ?? []) delete d[k] }
    enviados.push(...M)
  },
})
Object.assign(window, { prueba: { almacen, enviados, campos, schemaTypes, docs: () => D } })
const oye = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }
function Prueba() { const p = useSyncExternalStore(oye, () => decodeURIComponent(location.hash.slice(1))); return <Panel almacen={almacen} paso={p} onPaso={(x) => { location.hash = x }} extras={[{ t: 'Editor de Sanity', on: () => {} }]} /> }
createRoot(document.getElementById('panel')!).render(<Prueba />)
