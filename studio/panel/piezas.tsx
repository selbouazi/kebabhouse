import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from 'react'
import { clave, mira, type Almacen, type Doc, type Paso } from './almacen'
import { camino, euros, pega, type Campo } from './campos'
import { centroDe, conCentro, prepararFoto } from './foto'

export const Caja = createContext<Almacen | null>(null)
export const useAlmacen = () => useContext(Caja)!
export function useEstado() { const a = useAlmacen(); return useSyncExternalStore(a.suscribe, a.estado) }
export const useDocs = (tipo: string): Doc[] => { const { mio } = useEstado(); return useMemo(() => [...mio.values()].filter((d) => d._type === tipo).sort((a, b) => (a.orden ?? 100) - (b.orden ?? 100)), [mio, tipo]) }
export const useDoc = (id: string): Doc => useEstado().mio.get(id) ?? { _id: id, _type: id }

export const Pincho = () => <svg viewBox="0 0 60 100" aria-hidden="true" focusable="false"><path d="M28 0h4v12h-4zM28 88h4v12h-4z" fill="#fff3dc" /><path d="M6 14q24-10 48 0l1 12Q28 34 5 27z" fill="#ff5238" /><path d="M6 30q24 7 48-1l-3 13q-20 9-42 2z" fill="#fff3dc" /><path d="M10 47q21 7 40-2l-4 13q-15 8-32 3z" fill="#ff5238" /><path d="M15 64q16 5 30-3l-4 12q-11 6-22 2z" fill="#fff3dc" /><path d="M20 78q10 3 20-2l-4 11q-6 3-12 1z" fill="#ff5238" /></svg>
export function Rotulo() { const [a = 'Kebab', ...b] = String(useDoc('ajustes').nombre || 'Kebab House').split(' '); return <span className="rot"><span>{a}</span><Pincho /><b>{b.join(' ')}</b></span> }
/** El mismo muro de paneles que la portada de la web. */
export function Muro({ filas = 7, semilla = 41 }: { filas?: number; semilla?: number }) {
  const F = useMemo(() => { let s = semilla, ant = ''; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, C = ['naranja', 'naranja', 'teja', 'salmon', 'ambar', 'naranja', 'ladrillo', 'salmon', 'tabaco', 'teja']; return Array.from({ length: filas }, () => Array.from({ length: 5 + Math.floor(r() * 2) }, () => { let c = C[Math.floor(r() * C.length)]; if (c === ant) c = C[(C.indexOf(c) + 3) % C.length]; ant = c; return [c, 1 + r() * 2.4] as const })) }, [filas, semilla])
  return <div className="muro" aria-hidden="true">{F.map((f, i) => <div key={i}>{f.map(([c, a], j) => <i key={j} style={{ background: `var(--${c})`, flexGrow: a }} />)}</div>)}</div>
}
export function Imagen({ foto, ancho = 400, alt = '', className, style }: { foto: any; ancho?: number; alt?: string; className?: string; style?: CSSProperties }) { const u = useAlmacen().urlFoto(foto, ancho), c = centroDe(foto); return u ? <img src={u} alt={alt} loading="lazy" className={className} style={{ objectPosition: `${c.x}% ${c.y}%`, ...style }} /> : null }

/** Hoja lateral, como la del pedido de la web. */
export function Hoja({ titulo, onCierra, children, pie }: { titulo: string; onCierra: () => void; children: ReactNode; pie?: ReactNode }) {
  const d = useRef<HTMLDialogElement>(null), id = useId()
  useEffect(() => { const n = d.current!; if (!n.open) n.showModal(); return () => n.close() }, [])
  return <dialog ref={d} className="hoja" aria-labelledby={id} onCancel={(e) => { e.preventDefault(); onCierra() }} onClick={(e) => e.target === d.current && onCierra()}>
    <div className="greca" /><div className="dlg"><div className="dlg__cab"><h2 id={id} className="titulo">{titulo}</h2><button type="button" className="cierra" onClick={onCierra}>Listo</button></div>{children}{pie}</div>
  </dialog>
}
export const Si = ({ v, on, t }: { v: boolean; on: (v: boolean) => void; t: string }) => <label className="si"><input type="checkbox" role="switch" checked={v} onChange={(e) => on(e.target.checked)} /><i aria-hidden="true" /><span>{t}</span></label>
export function Fichas({ ops, v, on, varias, t }: { ops: [string, string][]; v: any; on: (v: any) => void; varias?: boolean; t: string }) {
  const L: string[] = varias ? v ?? [] : v ? [v] : [], n = useId()
  return <div className="fichas" role="group" aria-label={t}>{ops.map(([k, x]) => <label key={k} className="ficha"><input type={varias ? 'checkbox' : 'radio'} name={n} checked={L.includes(k)} onChange={() => on(varias ? (L.includes(k) ? L.filter((q) => q !== k) : ops.map(([q]) => q).filter((q) => q === k || L.includes(q))) : k)} /><span>{x}</span></label>)}</div>
}
/** Precio con coma, como lo escribe la gente. Mientras no se entienda, se marca. */
export function Numero({ v, on, id, euro, mal }: { v: any; on: (v: any) => void; id: string; euro?: boolean; mal?: boolean }) {
  const dice = (n: any) => (typeof n === 'number' && !Number.isNaN(n) ? (euro ? n.toFixed(2) : String(n)).replace('.', ',') : ''), [t, pon] = useState(dice(v)), foco = useRef(false)
  useEffect(() => { if (!foco.current) pon(dice(v)) }, [v])
  return <span className="num"><input id={id} type="text" inputMode="decimal" autoComplete="off" value={t} aria-invalid={mal || undefined} aria-describedby={mal ? `${id}-m` : undefined} onFocus={() => (foco.current = true)} onBlur={() => { foco.current = false; if (typeof v === 'number' && !Number.isNaN(v)) pon(dice(v)) }} onChange={(e) => { const s = e.target.value; pon(s); const n = s.trim().replace('€', '').trim().replace(',', '.'); on(!n ? undefined : /^\d+(\.\d+)?$/.test(n) ? (euro ? Math.round(+n * 100) / 100 : +n) : NaN) }} />{euro && <span aria-hidden="true">€</span>}</span>
}
function Foto({ v, on, t }: { v: any; on: (v: any) => void; t: string }) {
  const a = useAlmacen(), [e, pon] = useState(''), u = a.urlFoto(v, 900), c = centroDe(v), id = useId()
  const elige = async (f?: File) => { if (!f) return; pon('Subiendo la foto…'); try { const b = await prepararFoto(f); if (!b) { pon('Eso no es una foto.'); return } const ref = await a.subeFoto(b); on({ ...(v?.alt && { alt: v.alt }), _type: 'image', asset: { _type: 'reference', _ref: ref } }); pon('') } catch { pon('No se ha podido subir. Prueba otra vez.') } }
  return <div className="foto">{u && <button type="button" className="foto__v" aria-label={`${t}: tocar para marcar el centro`} onClick={(q) => { const r = q.currentTarget.getBoundingClientRect(); if (q.clientX) on(conCentro(v, ((q.clientX - r.left) / r.width) * 100, ((q.clientY - r.top) / r.height) * 100)) }}><img src={u} alt="" /><i style={{ left: `${c.x}%`, top: `${c.y}%` }} /></button>}
    <div className="botones"><label className="boton boton--tinta" htmlFor={id}>{u ? 'Cambiar foto' : 'Poner foto'}<input id={id} type="file" accept="image/*" className="oculto" onChange={(q) => { void elige(q.target.files?.[0]); q.target.value = '' }} /></label>{u && <button type="button" className="boton boton--hueco" onClick={() => on(undefined)}>Quitar</button>}</div><p role="status" className="ayuda">{e}</p></div>
}
function Lista({ c, v, on }: { c: Campo; v: any[]; on: (v: any) => void }) {
  const mueve = (i: number, n: number) => { const l = [...v]; l.splice(i + n, 0, ...l.splice(i, 1)); on(l) }
  return <div className="sub-lista">{v.map((x, i) => <div key={x._key} className="sub-lista__i"><Formulario campos={c.items!} v={x} on={(ruta, nv) => on(v.map((y) => (y._key === x._key ? ponEn(y, ruta, nv) : y)))} /><div className="mini"><button type="button" disabled={!i} onClick={() => mueve(i, -1)}>Subir</button><button type="button" disabled={i === v.length - 1} onClick={() => mueve(i, 1)}>Bajar</button><button type="button" onClick={() => on(v.filter((y) => y._key !== x._key))}>Quitar</button></div></div>)}
    <button type="button" className="boton boton--hueco" onClick={() => on([...v, { _key: clave(), _type: c._type }])}>Añadir {c.uno}</button></div>
}
const ponEn = (o: any, [p, ...r]: Paso[], n: any): any => ({ ...o, [p as string]: r.length ? ponEn(o?.[p as string] ?? {}, r, n) : n })

function UnCampo({ c, p, on }: { c: Campo; p: any; on: (ruta: Paso[], v: any) => void }) {
  const id = useId(), { mio } = useEstado(), [tocado, toca] = useState(false), locales = useDocs('local'), ruta = camino(c.k), v = mira(p, ruta), pon = (x: any) => { toca(true); on(ruta, x) }, mal = pega(c, p), enseña = mal && (tocado || Number.isNaN(v))
  if (c.si && !c.si(p)) return null
  const at = { id, 'aria-invalid': enseña ? true : undefined, 'aria-describedby': enseña ? `${id}-m` : c.ayuda ? `${id}-a` : undefined }, cola = <>{c.ayuda && <p id={`${id}-a`} className="ayuda">{c.ayuda}</p>}{enseña && <p id={`${id}-m`} className="mal" role="alert">{mal}</p>}</>
  const caja = (dentro: ReactNode, grupo?: boolean) => <div className={`campo${c.mitad ? ' campo--m' : ''}`}>{grupo ? <p className="campo__t">{c.t}</p> : <label htmlFor={id} className="campo__t">{c.t}</label>}{dentro}{cola}</div>
  if (c.tipo === 'si') return <div className="campo"><Si v={!!v} on={pon} t={c.t} />{cola}</div>
  if (c.tipo === 'dos' || c.tipo === 'dosLargo') {
    const L = c.tipo === 'dosLargo', uno = (k: 'es' | 'ca', t: string) => { const q = { value: v?.[k] ?? '', lang: k, onChange: (e: any) => pon({ ...v, _type: L ? 'largo' : 'corto', [k]: e.target.value || undefined }), 'aria-invalid': k === 'es' && enseña ? true : undefined }; return <label><span>{t}</span>{L ? <textarea rows={3} {...q} /> : <input type="text" {...q} />}{c.max && (v?.[k]?.length ?? 0) > c.max && <small className="mal">Es largo: mejor por debajo de {c.max} letras</small>}</label> }
    return <fieldset className="campo"><legend className="campo__t">{c.t}</legend><div className="dos">{uno('es', 'Castellano')}{uno('ca', 'Catalán')}</div>{cola}</fieldset>
  }
  switch (c.tipo) {
    case 'euros': case 'numero': return caja(<Numero id={id} v={v} on={pon} euro={c.tipo === 'euros'} mal={!!enseña} />)
    case 'una': return caja(<Fichas t={c.t} ops={c.ops!} v={v} on={pon} />, true)
    case 'varias': return caja(<Fichas t={c.t} varias ops={c.ops!} v={v} on={pon} />, true)
    case 'locales': return caja(<Fichas t={c.t} varias ops={locales.map((l) => [l.identificador?.current, l.nombre])} v={v} on={pon} />, true)
    case 'refLocal': return caja(<Fichas t={c.t} ops={locales.map((l) => [l._id, l.nombre])} v={v?._ref} on={(r) => pon({ _type: 'reference', _ref: r })} />, true)
    case 'hora': return caja(<select {...at} value={v ?? ''} onChange={(e) => pon(e.target.value || undefined)}><option value="">Elige</option>{c.ops!.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select>)
    case 'plato': return caja(<select {...at} value={v ?? ''} onChange={(e) => pon(e.target.value || undefined)}><option value="">Elige un plato</option>{[...mio.values()].filter((d) => d._type === 'seccion').sort((a, b) => a.orden - b.orden).map((s) => <optgroup key={s._id} label={s.nombre?.es}>{(s.platos ?? []).map((q: any) => <option key={q._key} value={q._key}>{q.nombre?.es}</option>)}</optgroup>)}</select>)
    case 'fecha': return caja(<input type="date" {...at} value={v ?? ''} onChange={(e) => pon(e.target.value || undefined)} />)
    case 'color': return caja(<span className="color"><input type="color" aria-label={`${c.t}: elegir`} value={/^#[0-9a-f]{6}$/i.test(v) ? v : '#000000'} onChange={(e) => pon(e.target.value)} /><input type="text" {...at} value={v ?? ''} onChange={(e) => pon(e.target.value.trim().toLowerCase() || undefined)} /></span>)
    case 'foto': return caja(<Foto t={c.t} v={v} on={pon} />, true)
    case 'lista': return caja(<Lista c={c} v={v ?? []} on={pon} />, true)
    default: return caja(c.tipo === 'parrafo' ? <textarea rows={3} {...at} value={v ?? ''} onChange={(e) => pon(e.target.value || undefined)} /> : <input type="text" {...at} value={v ?? ''} onChange={(e) => pon(e.target.value || undefined)} />)
  }
}
export function Formulario({ campos, v, on }: { campos: Campo[]; v: any; on: (ruta: Paso[], v: any) => void }) { return <div className="form">{campos.map((c) => <UnCampo key={c.k} c={c} p={v} on={on} />)}</div> }
/** Formulario atado a un sitio del panel: un documento o una cosa de una lista. */
export function Editor({ doc, ruta = [], campos }: { doc: string; ruta?: Paso[]; campos: Campo[] }) { const a = useAlmacen(), d = useDoc(doc), v = mira(d, ruta); return v ? <Formulario campos={campos} v={v} on={(r, x) => a.pon(doc, [...ruta, ...r], x)} /> : null }
export { euros }
