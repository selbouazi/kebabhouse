/** Las dos caras del panel: la fácil, que se abre siempre, y la completa. La dirección dice en qué paso se está, y el botón de atrás del móvil funciona. */
import { useEffect, type CSSProperties } from 'react'
import type { Almacen } from './almacen'
import { Completo, esPantalla } from './Completo'
import { Facil } from './Facil'
import { Caja, useDoc, useEstado } from './piezas'
import './panel.css'

type Props = { almacen: Almacen; paso: string; onPaso: (p: string) => void; extras?: { t: string; on: () => void }[] }
export function Panel({ almacen, ...p }: Props) {
  useEffect(() => { void almacen.carga(); const f = () => document.visibilityState === 'visible' && almacen.refresca(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [almacen])
  return <Caja.Provider value={almacen}><Dentro {...p} /></Caja.Provider>
}
function Dentro({ paso, onPaso, extras = [] }: Omit<Props, 'almacen'>) {
  const ruta = paso ? paso.split('~') : [], ve = (...r: string[]) => onPaso(r.join('~')), { fase } = useEstado(), col = useDoc('ajustes').colores ?? {}
  // Los colores que se eligen se ven en el propio panel antes de publicar
  const estilo = Object.fromEntries(Object.entries(col).filter(([k, v]) => !k.startsWith('_') && /^#[0-9a-f]{6}$/i.test(String(v))).map(([k, v]) => [`--${k}`, v])) as CSSProperties
  return <div className="kh" lang="es" style={estilo}>{ruta[0] === 'todo' && fase === 'listo' ? <Completo pantalla={esPantalla(ruta[1]) ? ruta[1] : 'carta'} onPantalla={(p) => ve('todo', p)} vuelve={() => ve()} /> : <Facil ruta={ruta} ve={ve} extras={extras} />}</div>
}
