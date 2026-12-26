/** El panel de cada día: una pregunta por pantalla y un solo botón para guardar. Lo demás está en Completo.tsx, detrás de «Todo lo demás». */
import { Fragment, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { frase } from '../../src/lib/horario'
import { cambios, clave, igual, type Doc } from './almacen'
import { DIA, DIAS, pega, CONTACTO, OFERTA } from './campos'
import { ahoraEn, dice, fecha, slug } from './comun'
import { prepararFoto } from './foto'
import { Fichas, Formulario, Imagen, Muro, Numero, Pincho, Rotulo, euros, useAlmacen, useDoc, useDocs, useEstado } from './piezas'
type Ve = (...ruta: string[]) => void
type P = { ruta: string[]; ve: Ve; local: Doc }
const hoy = (mas = 0) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date(Date.now() + mas * 864e5))
const GUARDA = 'kh-panel-local'

/* Dibujos grandes: se entienden sin leer */
const D: Record<string, ReactNode> = {
  acabado: <><circle cx="32" cy="32" r="21" /><circle cx="32" cy="32" r="12" /><path d="M9 55 55 9" /></>,
  precio: <><path d="M33 8h22v22L30 55 8 33z" /><circle cx="45" cy="18" r="3.5" /><path d="M35 28c-6-4-13 3-9 9s10 3 11 1M20 29l9 9M23 26l9 9" /></>,
  foto: <><path d="M7 19h13l5-8h14l5 8h13v33H7z" /><circle cx="32" cy="34" r="10" /></>,
  horario: <><circle cx="32" cy="32" r="23" /><path d="M32 17v16l10 7" /></>,
  ofertas: <><path d="M18 46 46 18" /><circle cx="20" cy="21" r="7" /><circle cx="44" cy="43" r="7" /></>,
  aviso: <><path d="M9 25v14h10l24 13V12L19 25zM19 39l4 15h7l-4-11M51 25q5 7 0 14" /></>,
}
const Dibujo = ({ de }: { de: string }) => <svg className="dib" viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="4.5" strokeLinejoin="miter" aria-hidden="true">{D[de]}</svg>

export function Facil({ ruta, ve: va, extras }: { ruta: string[]; ve: Ve; extras: { t: string; on: () => void }[] }) {
  const a = useAlmacen(), e = useEstado(), L = useDocs('local'), [id, pon] = useState(() => { try { return localStorage.getItem(GUARDA) } catch { return null } }), local = L.find((l) => l._id === id), caja = useRef<HTMLDivElement>(null), [n, sube] = useState(0), k = ruta.join('~') + n
  // Cada paso empieza de cero, también al repetir el mismo
  const ve: Ve = (...r) => { sube(n + 1); va(...r) }
  useEffect(() => { caja.current?.scrollTo(0, 0); caja.current?.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true }) }, [k, e.fase])
  const elige = (x: string) => { try { localStorage.setItem(GUARDA, x) } catch { /* navegación privada */ } pon(x); ve() }
  const p = local && { ruta, ve, local }, medias = e.fase === 'listo' && e.envio !== 'enviando' && !ruta[0] ? cambios(e).length : 0
  return <div className="fa" ref={caja}>
    <Fragment key={k}>{e.fase === 'cargando' ? <p className="espera" role="status"><Pincho />Un momento…</p> : e.fase === 'fallo' ? <div className="espera" role="alert"><p>No hay internet. Conéctate y prueba otra vez.</p><button type="button" className="boton gr" onClick={() => void a.carga()}>Probar otra vez</button></div>
      : !p || ruta[0] === 'local' ? <Hoja1 t="¿En qué local estás?" ve={p && ve}><div className="fa__loc">{L.map((l) => <button key={l._id} type="button" onClick={() => elige(l._id)}><Imagen foto={l.foto} ancho={700} /><b>{l.nombre}</b></button>)}</div></Hoja1>
      : ruta[0] === 'acabado' ? <Acabado {...p} /> : ruta[0] === 'precio' ? <Precio {...p} /> : ruta[0] === 'foto' ? <Foto {...p} /> : ruta[0] === 'horario' ? <Horario {...p} /> : ruta[0] === 'ofertas' ? <Ofertas {...p} /> : ruta[0] === 'aviso' ? <Aviso {...p} />
      : ruta[0] === 'nuevo' ? <Nuevo {...p} /> : ruta[0] === 'nombre' ? <Nombre {...p} /> : ruta[0] === 'quitar' ? <Quitar {...p} /> : ruta[0] === 'telefono' ? <Telefono {...p} /> : ruta[0] === 'otras' ? <Otras {...p} extras={extras} />
      : <Inicio {...p} medias={medias} />}</Fragment>
  </div>
}

function Inicio({ ve, local, medias }: P & { medias: number }) {
  const a = useAlmacen(), av = useDoc('aviso'), n = useDocs('seccion').flatMap((s) => s.platos ?? []).filter((p: any) => p.agotado?.includes(slug(local))).length
  const B: [string, string, string?][] = [['acabado', 'Se ha acabado un plato', n ? `Ahora ${n === 1 ? 'falta 1' : `faltan ${n}`}` : undefined], ['precio', 'Cambiar un precio'], ['foto', 'Cambiar una foto'], ['horario', 'Cerrar un día o cambiar horas'], ['ofertas', 'Ofertas'], ['aviso', 'Poner un aviso', av.activo && !(av.hasta && av.hasta < hoy()) ? 'Hay uno puesto' : undefined]]
  return <><header className="fa__port"><Muro filas={4} /><div className="fa__m"><div className="fa__rot"><Rotulo /><p><span><b>{local.nombre}</b> {frase(ahoraEn(local), 'es')}</span><button type="button" onClick={() => ve('local')}>Cambiar de local</button></p></div></div></header>
    <main className="fa__m fa__in">{medias > 0 && <div className="fa__av" role="status"><p>Has dejado cambios sin guardar.</p><div className="botones"><button type="button" className="boton boton--tinta" onClick={() => ve('todo')}>Verlos</button><button type="button" className="boton boton--hueco" onClick={() => a.deshazTodo()}>Borrarlos</button></div></div>}
      <h1 tabIndex={-1}>¿Qué quieres hacer?</h1><div className="fa__seis">{B.map(([k, t, s]) => <button key={k} type="button" onClick={() => ve(k)}><Dibujo de={k} /><b>{t}</b>{s && <span>{s}</span>}</button>)}</div><button type="button" className="fa__fila fa__otra" onClick={() => ve('otras')}><b>Otras cosas</b></button></main></>
}
/** Una pantalla: atrás, una pregunta y lo que se contesta. */
function Hoja1({ t, sub, ve, atras = [], children, sucio }: { t: string; sub?: ReactNode; ve?: Ve; atras?: string[]; children: ReactNode; sucio?: boolean }) {
  const [pide, pon] = useState(false)
  return <><header className="fa__cab"><div className="fa__m">{ve ? <button type="button" onClick={() => (sucio ? pon(true) : ve(...atras))}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" fill="none" stroke="currentColor" strokeWidth="3.5" /></svg>Atrás</button> : <Rotulo />}</div></header>
    <main className="fa__m fa__p"><h1 tabIndex={-1}>{t}</h1>{sub && <p className="fa__sub">{sub}</p>}{pide && <div className="fa__av" role="alert"><p>No lo has guardado. ¿Salir igualmente?</p><div className="botones"><button type="button" className="boton boton--tinta" onClick={() => pon(false)}>Quedarme</button><button type="button" className="boton boton--hueco" onClick={() => ve!(...atras)}>Salir sin guardar</button></div></div>}{children}</main></>
}
type Hecho = { t: string; otra: string; aOtra: string[] }
/** Guardar en un paso: se publica y se enseña «Listo», con la opción de deshacerlo. */
function useGuardar(ve: Ve) {
  const a = useAlmacen(), [hecho, pon] = useState<Hecho | null>(null), [mal, ponMal] = useState(''), [va, ponVa] = useState(false), [atras, ponAtras] = useState(false)
  const guarda = async (f: () => void, h: Hecho) => { ponMal(''); ponVa(true); const r = await a.hazlo(f); ponVa(false); if (r) ponMal(r); else pon(h) }
  const deshace = async () => { ponMal(''); ponVa(true); const r = await a.deshazUltimo(); ponVa(false); if (r) ponMal(r); else ponAtras(true) }
  const listo = hecho && <main className="fa__listo"><div className="fa__m"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 34 25 49 54 16" fill="none" stroke="currentColor" strokeWidth="9" /></svg><h1 tabIndex={-1} ref={(n) => n?.focus()}>{atras ? 'Deshecho' : 'Listo'}</h1><p>{atras ? 'Está como antes.' : hecho.t}</p><button type="button" className="boton gr boton--luz" onClick={() => ve()}>Volver al inicio</button><button type="button" className="boton gr boton--hueco" onClick={() => { pon(null); ponAtras(false); ve(...hecho.aOtra) }}>{hecho.otra}</button>{!atras && <button type="button" className="fa__des" disabled={va} onClick={() => void deshace()}>{va ? 'Un momento…' : 'Me he equivocado, déjalo como estaba'}</button>}{mal && <p role="alert">{mal}</p>}</div></main>
  const boton = (t: string, f: () => void, h: Hecho, falta?: string) => <div className="fa__g">{(mal || falta) && <p className="mal" role="alert">{mal || falta}</p>}<button type="button" className="boton gr" disabled={va || !!falta} onClick={() => void guarda(f, h)}>{va ? 'Guardando…' : t}</button></div>
  return { listo, boton, guarda, mal, va }
}

/* Elegir un plato: primero de qué tipo, luego cuál */
const sinPrecio = (p: any) => typeof p.precio !== 'number' && !p.tamanos?.length && !p.oculto
function Elige({ de, t, ruta, ve, sub, vale = () => true, pie, extra, al = [] }: { de: string; t: string; ruta: string[]; ve: Ve; sub?: string; vale?: (p: any) => boolean; pie?: (p: any) => string; extra?: ReactNode; al?: string[] }) {
  const S = useDocs('seccion').map((s) => ({ s, P: (s.platos ?? []).filter((p: any) => p.nombre?.es && vale(p)) })).filter(({ P }) => P.length), una = S.find(({ s }) => s._id === ruta[1])
  if (ruta[1] === 'sin') { const F = S.flatMap(({ s, P }) => P.filter(sinPrecio).map((p: any) => [s, p])); return <Hoja1 t="¿Qué plato?" sub="Estos aún no tienen precio." ve={ve} atras={[de]}><ul className="fa__l">{F.map(([s, p]: any) => <Fila key={p._key} foto={p.foto} t={p.nombre.es} s="Sin precio" on={() => ve(de, s._id, p._key)} />)}</ul></Hoja1> }
  if (una) return <Hoja1 t="¿Qué plato?" ve={ve} atras={[de]}><ul className="fa__l">{una.P.map((p: any) => <Fila key={p._key} foto={p.foto} t={p.nombre.es} s={pie?.(p) ?? (p.tamanos?.length ? p.tamanos.map((x: any) => euros(x.precio)).join(' / ') : euros(p.precio) || 'Sin precio')} on={() => ve(de, una.s._id, p._key)} />)}</ul></Hoja1>
  const n = S.flatMap(({ P }) => P).filter(sinPrecio).length
  return <Hoja1 t={t} sub={sub} ve={ve} atras={al}>{extra}<ul className="fa__l">{de === 'precio' && n > 0 && <Fila t="Los que no tienen precio" s={`${n} platos`} on={() => ve(de, 'sin')} />}{S.map(({ s, P }) => <Fila key={s._id} foto={P.find((p: any) => p.foto)?.foto ?? s.foto} t={s.nombre?.es} on={() => ve(de, s._id)} />)}</ul></Hoja1>
}
const Fila = ({ foto, t, s, on }: { foto?: any; t: string; s?: string; on: () => void }) => <li><button type="button" className="fa__fila" onClick={on}>{foto?.asset ? <Imagen foto={foto} ancho={320} /> : <i aria-hidden="true"><Pincho /></i>}<span><b>{t}</b>{s && <small>{s}</small>}</span></button></li>
const usePlato = (ruta: string[]) => { const s = useDoc(ruta[1] ?? 'nada'), p = ruta[2] ? s.platos?.find((x: any) => x._key === ruta[2]) : undefined; return p }

function Acabado({ ruta, ve, local }: P) {
  const a = useAlmacen(), S = useDocs('seccion'), p = usePlato(ruta), g = useGuardar(ve), id = slug(local), no = S.flatMap((s) => (s.platos ?? []).filter((x: any) => x.agotado?.includes(id)).map((x: any) => [s, x]))
  if (g.listo) return g.listo
  if (!p) return <Elige de="acabado" t="¿Qué se ha acabado?" ruta={ruta} ve={ve} vale={(x) => !x.oculto && (!x.soloEn?.length || x.soloEn.includes(id))} pie={(x) => (x.agotado?.includes(id) ? 'Se ha acabado' : 'Queda')} extra={no.length > 0 && <section className="fa__no"><h2>Ahora falta en {local.nombre}</h2><ul className="fa__l">{no.map(([s, x]: any) => <Fila key={x._key} foto={x.foto} t={x.nombre?.es} s="Toca si ya hay otra vez" on={() => ve('acabado', s._id, x._key)} />)}</ul><h2>Se ha acabado otra cosa</h2></section>} />
  const falta = p.agotado?.includes(id), pon = (acabado: boolean) => void g.guarda(() => a.pon(ruta[1], ['platos', { _key: p._key }, 'agotado'], [...(p.agotado ?? []).filter((x: string) => x !== id), ...(acabado ? [id] : [])]), { t: acabado ? `En la web ya pone que hoy no queda ${p.nombre.es} en ${local.nombre}. Cuando vuelva a haber, entra aquí y tócalo.` : `En la web ya se puede pedir ${p.nombre.es} en ${local.nombre}.`, otra: 'Otro plato', aOtra: ['acabado'] })
  return <Hoja1 t={`¿Queda ${p.nombre.es} en ${local.nombre}?`} ve={ve} atras={['acabado', ruta[1]]}><Imagen foto={p.foto} ancho={900} className="fa__foto" /><div className="fa__dos"><button type="button" className="boton gr boton--tinta" disabled={g.va} aria-pressed={!falta} onClick={() => (falta ? pon(false) : ve('acabado', ruta[1]))}>Sí, queda</button><button type="button" className="boton gr" disabled={g.va} aria-pressed={!!falta} onClick={() => (falta ? ve('acabado', ruta[1]) : pon(true))}>No, se ha acabado</button></div>{g.va && <p role="status">Guardando…</p>}{g.mal && <p className="mal" role="alert">{g.mal}</p>}</Hoja1>
}
function Precio({ ruta, ve }: P) {
  const a = useAlmacen(), p = usePlato(ruta), g = useGuardar(ve), [v, pon] = useState<Record<string, any>>({}), id = useId()
  if (g.listo) return g.listo
  if (!p) return <Elige de="precio" t="¿De qué es el plato?" sub="El precio cambia en los dos locales." ruta={ruta} ve={ve} />
  const T: any[] = p.tamanos?.length ? p.tamanos : [{ _key: 'uno', precio: p.precio }], de = (x: any) => (x._key in v ? v[x._key] : x.precio), mal = T.some((x) => { const n = de(x); return typeof n !== 'number' || Number.isNaN(n) || n <= 0 || n > 500 }), sucio = T.some((x) => de(x) !== x.precio)
  return <Hoja1 t={`¿Cuánto vale ${p.nombre.es}?`} ve={ve} atras={['precio', ruta[1]]} sucio={sucio}><div className="fa__pre">{T.map((x) => <div key={x._key}><label htmlFor={id + x._key}>{x.nombre?.es ?? 'Precio'}</label><Numero id={id + x._key} v={de(x)} on={(n) => pon({ ...v, [x._key]: n })} euro />{typeof x.precio === 'number' && <small>Antes: {euros(x.precio)}</small>}</div>)}</div>
    {g.boton('Guardar', () => (p.tamanos?.length ? a.pon(ruta[1], ['platos', { _key: p._key }, 'tamanos'], T.map((x) => ({ ...x, precio: de(x) }))) : a.pon(ruta[1], ['platos', { _key: p._key }, 'precio'], de(T[0]))), { t: `${p.nombre.es} vale ahora ${T.map((x) => euros(de(x))).join(' / ')}. En un minuto se ve en la web.`, otra: 'Cambiar otro precio', aOtra: ['precio'] }, sucio && mal ? 'Escribe el precio con números, por ejemplo 8,50' : undefined)}</Hoja1>
}
function PonFoto({ v, on, t }: { v: any; on: (f: any) => void; t: string }) {
  const a = useAlmacen(), [e, pon] = useState(''), id = useId()
  const elige = async (f?: File) => { if (!f) return; pon('Subiendo la foto…'); try { const b = await prepararFoto(f); if (!b) { pon('Eso no es una foto. Elige otra.'); return } on({ _type: 'image', asset: { _type: 'reference', _ref: await a.subeFoto(b) } }); pon('') } catch { pon('No se ha podido subir. Mira si hay internet y prueba otra vez.') } }
  return <><Imagen foto={v} ancho={900} className="fa__foto" /><label className="boton gr boton--tinta" htmlFor={id}>{t}<input id={id} type="file" accept="image/*" className="oculto" onChange={(q) => { void elige(q.target.files?.[0]); q.target.value = '' }} /></label><p role="status" className="fa__sub">{e}</p></>
}
function Foto({ ruta, ve }: P) {
  const a = useAlmacen(), p = usePlato(ruta), g = useGuardar(ve), [f, pon] = useState<any>()
  if (g.listo) return g.listo
  if (!p) return <Elige de="foto" t="¿De qué es el plato?" ruta={ruta} ve={ve} pie={(x) => (x.foto?.asset ? 'Tiene foto' : 'Sin foto')} />
  return <Hoja1 t={f ? '¿Queda bien?' : `Foto de ${p.nombre.es}`} sub={f ? undefined : 'Hazla de cerca y con el móvil tumbado.'} ve={ve} atras={['foto', ruta[1]]} sucio={!!f}><PonFoto v={f ?? p.foto} on={pon} t={f ? 'Elegir otra' : 'Hacer o elegir foto'} />{f && g.boton('Guardar esta foto', () => a.pon(ruta[1], ['platos', { _key: p._key }, 'foto'], { ...f, ...(p.foto?.alt && { alt: p.foto.alt }) }), { t: `${p.nombre.es} ya tiene la foto nueva. En un minuto se ve en la web.`, otra: 'Cambiar otra foto', aOtra: ['foto'] })}</Hoja1>
}

function Horario({ ruta, ve, local }: P) {
  const a = useAlmacen(), g = useGuardar(ve), L = useDocs('local'), E: any[] = (local.diasEspeciales ?? []).filter((x: any) => (x.hasta || x.desde) >= hoy()), [cual, ponCual] = useState(''), [d, ponD] = useState<string>(), [h, ponH] = useState<string>(), [quien, ponQuien] = useState('uno'), [v, ponV] = useState<any>()
  if (g.listo) return g.listo
  if (ruta[1] === 'cerrar') {
    const desde = cual === 'hoy' ? hoy() : cual === 'manana' ? hoy(1) : d, hasta = cual === 'varios' ? h : undefined, falta = !desde || (cual === 'varios' && !h) ? 'Elige el día' : desde < hoy() ? 'Ese día ya ha pasado' : hasta && hasta < desde ? 'El último día tiene que ser después del primero' : ''
    return <Hoja1 t="¿Qué día cerráis?" ve={ve} atras={['horario']} sucio={!!cual}><Fichas t="Qué día" ops={[['hoy', 'Hoy'], ['manana', 'Mañana'], ['otro', 'Otro día'], ['varios', 'Varios días']]} v={cual} on={ponCual} />{(cual === 'otro' || cual === 'varios') && <div className="fa__fe"><label>{cual === 'varios' ? 'Primer día' : 'Día'}<input type="date" min={hoy()} value={d ?? ''} onChange={(e) => ponD(e.target.value || undefined)} /></label>{cual === 'varios' && <label>Último día<input type="date" min={d ?? hoy()} value={h ?? ''} onChange={(e) => ponH(e.target.value || undefined)} /></label>}</div>}
      {cual && <><h2>¿Dónde?</h2><Fichas t="Dónde" ops={[['uno', `Solo ${local.nombre}`], ['todos', 'Todos los locales']]} v={quien} on={ponQuien} />{g.boton('Guardar', () => { for (const l of quien === 'todos' ? L : [local]) a.pon(l._id, ['diasEspeciales'], [...(l.diasEspeciales ?? []).filter((x: any) => x.desde !== desde), { _key: clave(), _type: 'diaEspecial', tipo: 'cerrado', desde, ...(hasta && { hasta }) }]) }, { t: `En la web pondrá que ${quien === 'todos' ? 'todos los locales cierran' : `${local.nombre} cierra`} ${hasta ? `del ${fecha(desde)} al ${fecha(hasta)}` : `el ${fecha(desde)}`}.`, otra: 'Cerrar otro día', aOtra: ['horario', 'cerrar'] }, (cual === 'hoy' || cual === 'manana' || d) ? falta || undefined : undefined)}</>}</Hoja1>
  }
  if (ruta[1] === 'horas' && !ruta[2]) return <Hoja1 t="¿Qué día cambia?" ve={ve} atras={['horario']}><ul className="fa__l"><li><button type="button" className="fa__fila fa__fila--t" onClick={() => ve('horario', 'horas', 'todos')}><span><b>Todos los días igual</b></span></button></li>{DIAS.map(([k, t]) => <li key={k}><button type="button" className="fa__fila fa__fila--t" onClick={() => ve('horario', 'horas', k)}><span><b>{t}</b><small>{dice(local.horario?.[k])}</small></span></button></li>)}</ul></Hoja1>
  if (ruta[1] === 'horas') {
    const t = DIAS.find(([k]) => k === ruta[2])?.[1], x = v ?? local.horario?.[t ? ruta[2] : 'lunes'] ?? {}, mal = DIA.map((c) => pega(c, x)).find(Boolean)
    return <Hoja1 t={t ? `¿A qué hora abrís el ${t.toLowerCase()}?` : '¿A qué hora abrís?'} sub={local.nombre} ve={ve} atras={['horario', 'horas']} sucio={!!v}><Formulario campos={DIA} v={x} on={([k], n) => ponV({ ...x, [k as string]: n })} />{g.boton('Guardar', () => a.pon(local._id, ['horario'], { ...local.horario, ...Object.fromEntries((t ? [ruta[2]] : DIAS.map(([k]) => k)).map((k) => [k, { ...x }])) }), { t: `${local.nombre}, ${t ? t.toLowerCase() : 'todos los días'}: ${dice(x).toLowerCase()}. En un minuto se ve en la web.`, otra: 'Cambiar otro día', aOtra: ['horario', 'horas'] }, v && mal)}</Hoja1>
  }
  return <Hoja1 t="¿Qué quieres hacer?" sub={local.nombre} ve={ve}><div className="fa__dos"><button type="button" className="boton gr" onClick={() => ve('horario', 'cerrar')}>Cerrar un día</button><button type="button" className="boton gr boton--tinta" onClick={() => ve('horario', 'horas')}>Cambiar las horas</button></div>
    {E.length > 0 && <section className="fa__no"><h2>Días cambiados</h2><ul className="fa__l">{E.map((x) => <li key={x._key} className="fa__q"><span><b>{fecha(x.desde)}{x.hasta && x.hasta !== x.desde ? ` a ${fecha(x.hasta)}` : ''}</b><small>{x.tipo === 'cerrado' ? 'Cerrado' : x.tipo === 'llama' ? 'Que llamen antes' : `${x.abre} a ${x.cierra}`}</small></span><button type="button" className="boton boton--hueco" disabled={g.va} onClick={() => void g.guarda(() => a.pon(local._id, ['diasEspeciales'], local.diasEspeciales.filter((y: any) => y._key !== x._key)), { t: `El ${fecha(x.desde)} vuelve a ser un día normal en ${local.nombre}.`, otra: 'Seguir con el horario', aOtra: ['horario'] })}>Quitar</button></li>)}</ul>{g.mal && <p className="mal" role="alert">{g.mal}</p>}</section>}</Hoja1>
}

/** Se escribe en castellano; el catalán es opcional. Si cambia el castellano, el catalán viejo se quita para que no diga otra cosa. */
function Texto({ t, v, on, largo, ayuda }: { t: string; v: any; on: (v: any) => void; largo?: boolean; ayuda?: string }) {
  const [cat, pon] = useState(false), id = useId(), Q = largo ? 'textarea' : 'input'
  return <div className="fa__tx"><label htmlFor={id}>{t}</label>{ayuda && <p id={`${id}a`}>{ayuda}</p>}<Q id={id} aria-describedby={ayuda ? `${id}a` : undefined} value={v?.es ?? ''} {...(largo ? { rows: 3 } : { type: 'text' })} onChange={(e: any) => on({ _type: 'corto', es: e.target.value || undefined, ...(cat && v?.ca && { ca: v.ca }) })} />{cat ? <label>En catalán<Q value={v?.ca ?? ''} lang="ca" {...(largo ? { rows: 3 } : { type: 'text' })} onChange={(e: any) => on({ ...v, _type: 'corto', ca: e.target.value || undefined })} /></label> : <button type="button" onClick={() => pon(true)}>Escribirlo también en catalán</button>}</div>
}
function Ofertas({ ruta, ve }: P) {
  const a = useAlmacen(), g = useGuardar(ve), O: any[] = useDoc('ofertas').lista ?? [], nueva = ruta[1] === 'nueva', o = nueva ? { _key: 'nueva', _type: 'oferta' } : O.find((x) => x._key === ruta[1]), [v, pon] = useState<any>(), id = useId()
  if (g.listo) return g.listo
  if (!o) return <Hoja1 t="¿Qué oferta?" ve={ve}><ul className="fa__l">{O.map((x) => <li key={x._key}><button type="button" className="fa__fila fa__fila--t" onClick={() => ve('ofertas', x._key)}><span><b>{x.nombre?.es}</b><small>{x.oculto ? 'Escondida' : x.contenido?.es}</small></span><strong className="precio">{euros(x.precio)}</strong></button></li>)}</ul><button type="button" className="boton gr boton--tinta" onClick={() => ve('ofertas', 'nueva')}>Hacer una oferta nueva</button></Hoja1>
  const x: any = v ?? o, mal = OFERTA.map((c) => pega(c, x) && `${c.t}: ${pega(c, x)!.toLowerCase()}`).find(Boolean) as string | undefined, otra: Hecho = { t: '', otra: 'Ver las ofertas', aOtra: ['ofertas'] }, guarda = (y: any) => a.pon('ofertas', ['lista'], nueva ? [...O, { ...y, _key: clave() }] : O.map((q) => (q._key === o._key ? y : q)))
  return <Hoja1 t={nueva ? 'Oferta nueva' : o.nombre?.es} ve={ve} atras={['ofertas']} sucio={!!v && !igual(v, o)}><Texto t="Nombre" v={x.nombre} on={(n) => pon({ ...x, nombre: n })} /><Texto t="Qué entra" ayuda="Por ejemplo: 2 dürums, patatas y cola." v={x.contenido} on={(n) => pon({ ...x, contenido: n })} /><div className="fa__pre"><div><label htmlFor={id}>Precio</label><Numero id={id} v={x.precio} on={(n) => pon({ ...x, precio: n })} euro /></div></div>
    {g.boton('Guardar', () => guarda(x), { ...otra, t: `${x.nombre?.es ?? ''}, ${euros(x.precio)}. En un minuto se ve en la web.` }, v ? mal : undefined)}{!nueva && <button type="button" className="fa__des" disabled={g.va} onClick={() => void g.guarda(() => guarda({ ...o, oculto: !(o as any).oculto || undefined }), { ...otra, t: (o as any).oculto ? 'La oferta vuelve a salir en la web.' : 'La oferta ya no sale en la web. Puedes volver a ponerla cuando quieras.' })}>{(o as any).oculto ? 'Volver a ponerla en la web' : 'Quitar esta oferta de la web'}</button>}</Hoja1>
}
function Aviso({ ve }: P) {
  const a = useAlmacen(), g = useGuardar(ve), av = useDoc('aviso'), puesto = av.activo && !(av.hasta && av.hasta < hoy()), [t, pon] = useState<any>(), [h, ponH] = useState('hoy'), x = t ?? (puesto ? av.texto : undefined), h2: Hecho = { t: '', otra: 'Ver el aviso', aOtra: ['aviso'] }
  if (g.listo) return g.listo
  const manda = (d: any) => { for (const [k, v] of Object.entries(d)) a.pon('aviso', [k], v) }
  return <Hoja1 t={puesto ? 'Este es el aviso de ahora' : '¿Qué quieres avisar?'} sub="Sale arriba del todo, en los dos locales." ve={ve} sucio={!!t}><Texto t="Aviso" ayuda="Por ejemplo: El lunes cerramos por la tarde." largo v={x} on={pon} /><h2>¿Hasta cuándo?</h2><Fichas t="Hasta cuándo" ops={[['hoy', 'Solo hoy'], ['semana', 'Una semana'], ['siempre', 'Hasta que lo quite']]} v={h} on={ponH} />{g.boton(puesto ? 'Guardar' : 'Poner el aviso', () => manda({ activo: true, texto: x, desde: undefined, hasta: h === 'hoy' ? hoy() : h === 'semana' ? hoy(7) : undefined }), { ...h2, t: `En un minuto la web dirá: ${x?.es ?? ''}` }, t && !x?.es?.trim() ? 'Escribe el aviso' : undefined)}{puesto && <button type="button" className="fa__des" disabled={g.va} onClick={() => void g.guarda(() => manda({ activo: false }), { ...h2, t: 'El aviso ya no sale en la web.', otra: 'Poner otro aviso' })}>Quitar el aviso</button>}</Hoja1>
}

/* Otras cosas */
function Otras({ ve, extras }: P & { extras: { t: string; on: () => void }[] }) {
  const B = [['nuevo', 'Añadir un plato'], ['nombre', 'Cambiar el nombre de un plato'], ['quitar', 'Quitar un plato'], ['telefono', 'Teléfono y WhatsApp']]
  return <Hoja1 t="Otras cosas" ve={ve}><ul className="fa__l">{B.map(([k, t]) => <li key={k}><button type="button" className="fa__fila fa__fila--t" onClick={() => ve(k)}><span><b>{t}</b></span></button></li>)}<li><button type="button" className="fa__fila fa__fila--t" onClick={() => ve('todo')}><span><b>Todo lo demás</b><small>Textos, colores, cupones, alérgenos… Tiene más botones: si dudas, pide ayuda.</small></span></button></li></ul><div className="fa__ex">{extras.map((x) => <button key={x.t} type="button" onClick={x.on}>{x.t}</button>)}</div></Hoja1>
}
function Nuevo({ ruta, ve }: P) {
  const a = useAlmacen(), g = useGuardar(ve), S = useDocs('seccion'), s = S.find((x) => x._id === ruta[1]), [v, pon] = useState<any>({}), id = useId()
  if (g.listo) return g.listo
  if (!s) return <Hoja1 t="¿Dónde lo ponemos?" ve={ve} atras={['otras']}><ul className="fa__l">{S.map((x) => <Fila key={x._id} foto={(x.platos ?? []).find((p: any) => p.foto)?.foto ?? x.foto} t={x.nombre?.es} on={() => { pon({}); ve('nuevo', x._id) }} />)}</ul></Hoja1>
  const falta = !v.nombre?.es?.trim() ? 'Falta el nombre' : Number.isNaN(v.precio) ? 'Escribe el precio con números, por ejemplo 8,50' : undefined, sucio = Object.keys(v).length > 0
  return <Hoja1 t="Plato nuevo" sub={s.nombre?.es} ve={ve} atras={['nuevo']} sucio={sucio}><Texto t="Nombre" v={v.nombre} on={(n) => pon({ ...v, nombre: n })} /><div className="fa__pre"><div><label htmlFor={id}>Precio</label><Numero id={id} v={v.precio} on={(n) => pon({ ...v, precio: n })} euro /></div></div><Texto t="Qué lleva" ayuda="Si no quieres, déjalo vacío." v={v.descripcion} on={(n) => pon({ ...v, descripcion: n.es ? n : undefined })} /><PonFoto v={v.foto} on={(foto) => pon({ ...v, foto })} t={v.foto ? 'Elegir otra foto' : 'Poner una foto'} />{g.boton('Guardar el plato', () => a.pon(s._id, ['platos'], [...(s.platos ?? []), { ...v, _key: clave(), _type: 'plato' }]), { t: `${v.nombre?.es} ya está en la carta. En un minuto se ve en la web.`, otra: 'Añadir otro plato', aOtra: ['nuevo'] }, sucio ? falta : undefined)}</Hoja1>
}
function Nombre({ ruta, ve }: P) {
  const a = useAlmacen(), g = useGuardar(ve), p = usePlato(ruta), [v, pon] = useState<any>()
  if (g.listo) return g.listo
  if (!p) return <Elige de="nombre" t="¿De qué es el plato?" ruta={ruta} ve={ve} al={['otras']} />
  const x = v ?? p
  return <Hoja1 t={p.nombre.es} ve={ve} atras={['nombre', ruta[1]]} sucio={!!v && !igual(v, p)}><Texto t="Nombre" v={x.nombre} on={(n) => pon({ ...x, nombre: n })} /><Texto t="Qué lleva" v={x.descripcion} on={(n) => pon({ ...x, descripcion: n.es ? n : undefined })} />{g.boton('Guardar', () => a.pon(ruta[1], ['platos', { _key: p._key }], x), { t: `Guardado: ${x.nombre?.es}. En un minuto se ve en la web.`, otra: 'Cambiar otro plato', aOtra: ['nombre'] }, x.nombre?.es?.trim() ? undefined : 'Falta el nombre')}</Hoja1>
}
function Quitar({ ruta, ve }: P) {
  const a = useAlmacen(), g = useGuardar(ve), p = usePlato(ruta), s = useDoc(ruta[1] ?? 'nada')
  if (g.listo) return g.listo
  if (!p) return <Elige de="quitar" t="¿De qué es el plato?" ruta={ruta} ve={ve} al={['otras']} pie={(x) => (x.oculto ? 'Escondido' : 'Sale en la web')} />
  const h = (t: string): Hecho => ({ t, otra: 'Otro plato', aOtra: ['quitar'] }), n = p.nombre.es
  return <Hoja1 t={p.oculto ? `${n} está escondido` : `¿Quitar ${n}?`} ve={ve} atras={['quitar', ruta[1]]}><Imagen foto={p.foto} ancho={900} className="fa__foto" /><div className="fa__dos"><button type="button" className="boton gr boton--tinta" disabled={g.va} onClick={() => void g.guarda(() => a.pon(ruta[1], ['platos', { _key: p._key }, 'oculto'], !p.oculto || undefined), h(p.oculto ? `${n} vuelve a salir en la web.` : `${n} ya no sale en la web. Lo puedes volver a poner desde aquí.`))}>{p.oculto ? 'Volver a ponerlo en la web' : 'Esconderlo un tiempo'}</button><button type="button" className="boton gr" disabled={g.va} onClick={() => void g.guarda(() => a.pon(ruta[1], ['platos'], s.platos.filter((x: any) => x._key !== p._key)), h(`${n} ya no está en la carta.`))}>Quitarlo para siempre</button></div>{g.mal && <p className="mal" role="alert">{g.mal}</p>}</Hoja1>
}
function Telefono({ ve, local }: P) {
  const a = useAlmacen(), g = useGuardar(ve), C = CONTACTO.slice(0, 2), [v, pon] = useState<any>({}), x = { telefono: local.telefono, whatsapp: local.whatsapp, ...v }, mal = C.map((c) => pega(c, x)).find(Boolean)
  if (g.listo) return g.listo
  return <Hoja1 t={`Teléfonos de ${local.nombre}`} ve={ve} atras={['otras']} sucio={Object.keys(v).length > 0}><Formulario campos={C} v={x} on={([k], n) => pon({ ...v, [k as string]: n })} />{g.boton('Guardar', () => { for (const k in v) a.pon(local._id, [k], v[k]) }, { t: 'Teléfonos guardados. En un minuto se ven en la web.', otra: 'Otras cosas', aOtra: ['otras'] }, mal)}</Hoja1>
}
