import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { estado, frase, type Especial, type Tramos } from '../../src/lib/horario'
import { cambios, clave, igual, mira, type Almacen, type Cambio, type Doc, type Paso } from './almacen'
import * as C from './campos'
import { Caja, Editor, Fichas, Hoja, Imagen, Muro, Pincho, Rotulo, euros, useAlmacen, useDoc, useDocs, useEstado } from './piezas'
import './panel.css'

export const PANTALLAS = [['inicio', 'Inicio'], ['carta', 'Carta'], ['ofertas', 'Ofertas'], ['locales', 'Locales'], ['web', 'La web']] as const
export type Pantalla = (typeof PANTALLAS)[number][0]
export const esPantalla = (v: unknown): v is Pantalla => PANTALLAS.some(([p]) => p === v)
type Sitio = { t: string; doc: string; ruta?: Paso[]; campos: C.Campo[]; quita?: boolean; nota?: string }
type Abre = (s: Sitio | 'cambios' | { horario: string } | { festivos: string }) => void

export function Panel({ almacen, pantalla, onPantalla, extras = [] }: { almacen: Almacen; pantalla: Pantalla; onPantalla: (p: Pantalla) => void; extras?: { t: string; on: () => void }[] }) {
  useEffect(() => { void almacen.carga(); const f = () => document.visibilityState === 'visible' && almacen.refresca(); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [almacen])
  return <Caja.Provider value={almacen}><Dentro pantalla={pantalla} onPantalla={onPantalla} extras={extras} /></Caja.Provider>
}
function Dentro({ pantalla, onPantalla, extras }: { pantalla: Pantalla; onPantalla: (p: Pantalla) => void; extras: { t: string; on: () => void }[] }) {
  const a = useAlmacen(), e = useEstado(), [abierto, abre] = useState<Parameters<Abre>[0] | null>(null), col = useDoc('ajustes').colores ?? {}, caja = useRef<HTMLDivElement>(null)
  const L = useMemo(() => cambios(e), [e]), cierra = () => abre(null)
  useEffect(() => { caja.current?.scrollTo(0, 0) }, [pantalla])
  useEffect(() => { if (!L.length) return; const f = (q: BeforeUnloadEvent) => q.preventDefault(); addEventListener('beforeunload', f); return () => removeEventListener('beforeunload', f) }, [L.length])
  // Los colores que se eligen se ven en el propio panel antes de publicar
  const estilo = Object.fromEntries(Object.entries(col).filter(([k, v]) => !k.startsWith('_') && /^#[0-9a-f]{6}$/i.test(String(v))).map(([k, v]) => [`--${k}`, v])) as CSSProperties
  const nav = (clase: string) => <nav className={clase} aria-label="Partes del panel">{PANTALLAS.map(([p, t]) => <button key={p} type="button" aria-current={p === pantalla ? 'page' : undefined} onClick={() => onPantalla(p)}>{t}</button>)}</nav>
  return <div className="kh" lang="es" style={estilo}><div className="kh__todo" ref={caja}>
    <header className="cab"><div className="cab__f"><Rotulo />{nav('cab__nav')}</div></header>
    <main>{e.fase === 'cargando' ? <p className="espera" role="status"><Pincho />Encendiendo la plancha…</p> : e.fase === 'fallo' ? <div className="espera" role="alert"><p>No se ha podido abrir. Mira si tienes internet.</p><button type="button" className="boton" onClick={() => void a.carga()}>Probar otra vez</button></div>
      : pantalla === 'inicio' ? <Inicio abre={abre} ve={onPantalla} /> : pantalla === 'carta' ? <Carta abre={abre} /> : pantalla === 'ofertas' ? <Ofertas abre={abre} /> : pantalla === 'locales' ? <Locales abre={abre} /> : <Web abre={abre} ve={onPantalla} />}</main>
    {extras.length > 0 && <footer className="extras">{extras.map((x) => <button key={x.t} type="button" onClick={x.on}>{x.t}</button>)}</footer>}
  </div>
    <Publicar L={L} abre={abre} />{nav('barra')}
    {abierto === 'cambios' ? <Repaso L={L} onCierra={cierra} /> : abierto && 'horario' in abierto ? <Horario id={abierto.horario} onCierra={cierra} /> : abierto && 'festivos' in abierto ? <Festivos id={abierto.festivos} onCierra={cierra} /> : abierto && <EnHoja key={abierto.t + JSON.stringify(abierto.ruta)} s={abierto} onCierra={cierra} />}
  </div>
}
function EnHoja({ s, onCierra }: { s: Sitio; onCierra: () => void }) {
  const a = useAlmacen(), d = useDoc(s.doc), ruta = s.ruta ?? [], u = ruta.at(-1), donde = ruta.slice(0, -1), [seguro, pon] = useState(false)
  return <Hoja titulo={s.t} onCierra={onCierra}>{s.nota && <p className="ayuda">{s.nota}</p>}<Editor doc={s.doc} ruta={ruta} campos={s.campos} />
    {s.quita && typeof u === 'object' && (seguro ? <div className="seguro"><p>¿Lo quitas de la web? Se irá al publicar.</p><div className="botones"><button type="button" className="boton" onClick={() => { a.pon(s.doc, donde, mira(d, donde).filter((x: any) => x._key !== u._key)); onCierra() }}>Sí, quitar</button><button type="button" className="boton boton--hueco" onClick={() => pon(false)}>No</button></div></div> : <button type="button" className="cierra" onClick={() => pon(true)}>Quitar de la web</button>)}
  </Hoja>
}

const tramos = (l: Doc): Tramos => C.DIAS.map(([d]) => { const h = l.horario?.[d]; return !h || h.cerrado ? [] : ([[h.abre, h.cierra], h.partido ? [h.abre2, h.cierra2] : []].filter(([x, y]) => x && y) as [string, string][]) })
const ahoraEn = (l: Doc) => estado(tramos(l), (l.diasEspeciales ?? []).filter((x: any) => x.desde).map((x: any) => [x.desde, x.hasta || x.desde, x.tipo, x.abre, x.cierra] as Especial))
const slug = (l: Doc) => l.identificador?.current as string
const fecha = (f?: string) => (f ? f.split('-').reverse().join('/') : '')

function Inicio({ abre, ve }: { abre: Abre; ve: (p: Pantalla) => void }) {
  const L = useDocs('local'), S = useDocs('seccion'), av = useDoc('aviso'), F = useDoc('fotos'), P = S.flatMap((s) => s.platos ?? []), ag = (id: string) => P.filter((p: any) => p.agotado?.includes(id)), sin = P.filter((p: any) => typeof p.precio !== 'number' && !p.tamanos?.length && !p.oculto)
  return <><section className="port"><Muro filas={9} /><div className="marco port__c"><div className="port__rot"><Rotulo /></div>
    <div className="port__vent">{L.map((l) => { const e = ahoraEn(l), n = ag(slug(l)).length; return <button key={l._id} type="button" onClick={() => ve('locales')}><b className="sub">{l.nombre}</b><span>{frase(e, 'es')}</span><span>{n ? `${n} ${n === 1 ? 'plato agotado' : 'platos agotados'}` : 'No falta nada'}</span></button> })}</div>
    <Imagen foto={F.portada} ancho={700} className="port__plato" /></div></section>
    <section className="marco hacer"><h1 className="titulo">¿Qué cambiamos hoy?</h1><div className="tejas">
      <button type="button" onClick={() => ve('carta')}><b className="sub">Se ha acabado algo</b><span>Márcalo y en la web sale «Hoy no queda»</span></button>
      <button type="button" onClick={() => ve('carta')}><b className="sub">Un precio o una foto</b><span>{sin.length ? `${sin.length} platos aún no tienen precio` : 'Todos los platos tienen precio'}</span></button>
      <button type="button" onClick={() => ve('ofertas')}><b className="sub">Una oferta o un cupón</b><span>Con días y fecha de fin</span></button>
      <button type="button" onClick={() => ve('locales')}><b className="sub">Cerramos un día</b><span>Festivos, vacaciones y horario</span></button>
      <button type="button" onClick={() => abre({ t: 'Aviso en la web', doc: 'aviso', campos: C.AVISO })}><b className="sub">Poner un aviso</b><span>{av.activo ? `Ahora: ${av.texto?.es ?? ''}` : 'Ahora no hay ninguno'}</span></button>
      <button type="button" onClick={() => ve('web')}><b className="sub">Textos, fotos y colores</b><span>La portada, tal como se ve</span></button>
    </div></section></>
}

const sinTildes = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
function Carta({ abre }: { abre: Abre }) {
  const a = useAlmacen(), S = useDocs('seccion'), L = useDocs('local'), [q, pon] = useState(''), [ver, ponVer] = useState('todo'), caja = useRef<HTMLDivElement>(null)
  const vale = (p: any) => sinTildes(`${p.nombre?.es ?? ''} ${p.descripcion?.es ?? ''}`).includes(sinTildes(q.trim())) && (ver === 'todo' || (ver === 'agotados' ? p.agotado?.length : typeof p.precio !== 'number' && !p.tamanos?.length))
  const mueve = (s: Doc, i: number, n: number) => { const l = [...s.platos]; l.splice(i + n, 0, ...l.splice(i, 1)); a.pon(s._id, ['platos'], l) }, [orden, ponOrden] = useState('')
  const nuevo = (s: Doc) => { const k = clave(); a.pon(s._id, ['platos'], [...(s.platos ?? []), { _key: k, _type: 'plato' }]); abre({ t: 'Plato nuevo', doc: s._id, ruta: ['platos', { _key: k }], campos: C.PLATO, quita: true }) }
  const seccion = () => { const id = `seccion-${clave()}`; a.crea({ _id: id, _type: 'seccion', identificador: { _type: 'slug', current: id }, orden: Math.max(0, ...S.map((s) => s.orden ?? 0)) + 10, platos: [] }); abre({ t: 'Sección nueva', doc: id, campos: C.SECCION }) }
  const V = S.map((s) => ({ s, P: (s.platos ?? []).filter(vale) })).filter(({ P }) => P.length || (!q && ver === 'todo'))
  return <div className="ca" ref={caja}><div className="marco ca__cab"><h1 className="titulo">La carta</h1><div className="ca__f"><label><span className="oculto">Buscar un plato</span><input type="search" value={q} placeholder="Buscar: taco, falafel, pizza…" onChange={(e) => pon(e.target.value)} /></label><Fichas t="Qué platos ver" ops={[['todo', 'Todos'], ['agotados', 'Agotados'], ['sin', 'Sin precio']]} v={ver} on={ponVer} /></div></div>
    <nav className="ca__nav" aria-label="Secciones"><div className="marco">{V.map(({ s }) => <button key={s._id} type="button" onClick={() => caja.current?.querySelector(`#${CSS.escape(s._id)}`)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })}>{s.corto?.es || s.nombre?.es || 'Nueva'}</button>)}</div></nav>
    <div className="marco">{!V.length && <p className="nada">No hay ningún plato así.</p>}{V.map(({ s, P }) => <section key={s._id} id={s._id} className="ca__s"><div className="ca__t"><h2 className="titulo">{s.nombre?.es || 'Sección nueva'}</h2><div className="mini"><button type="button" onClick={() => abre({ t: 'La sección', doc: s._id, campos: C.SECCION })}>Cambiar título</button>{(s.platos?.length ?? 0) > 1 && !q && ver === 'todo' && <button type="button" aria-pressed={orden === s._id} onClick={() => ponOrden(orden === s._id ? '' : s._id)}>{orden === s._id ? 'Ya está ordenado' : 'Ordenar'}</button>}</div></div>
      <ul className="pt">{P.map((p: any, i: number) => <li key={p._key} className={p.oculto ? 'pt--no' : undefined}><button type="button" className="pt__b" onClick={() => abre({ t: p.nombre?.es || 'Plato', doc: s._id, ruta: ['platos', { _key: p._key }], campos: C.PLATO, quita: true })}>{p.foto?.asset ? <Imagen foto={p.foto} ancho={320} /> : <span className="pt__v" aria-hidden="true"><Pincho /></span>}<span className="pt__t"><b className="sub">{p.nombre?.es || 'Sin nombre'}</b><span className={`precio${typeof p.precio === 'number' || p.tamanos?.length ? '' : ' precio--no'}`}>{p.tamanos?.length ? p.tamanos.map((t: any) => euros(t.precio)).join(' / ') : euros(p.precio) || 'Pon el precio'}</span>{p.oculto && <small>Escondido</small>}</span><span className="pt__c">Cambiar</span></button>
        {orden === s._id ? <div className="mini pt__a"><button type="button" disabled={!i} onClick={() => mueve(s, i, -1)}>Subir</button><button type="button" disabled={i === P.length - 1} onClick={() => mueve(s, i, 1)}>Bajar</button></div> : <div className="pt__a" role="group" aria-label={`¿Queda ${p.nombre?.es ?? ''}?`}>{L.map((l) => { const no = p.agotado?.includes(slug(l)); return <button key={l._id} type="button" aria-pressed={!!no} onClick={() => a.pon(s._id, ['platos', { _key: p._key }, 'agotado'], no ? p.agotado.filter((x: string) => x !== slug(l)) : [...(p.agotado ?? []), slug(l)])}><span>{l.nombre}</span> <b>{no ? 'Agotado' : 'Queda'}</b></button> })}</div>}</li>)}</ul>
      {!q && ver === 'todo' && <button type="button" className="boton boton--luz" onClick={() => nuevo(s)}>Añadir plato</button>}</section>)}
      {!q && ver === 'todo' && <button type="button" className="boton boton--hueco" onClick={seccion}>Añadir otra sección</button>}</div></div>
}

function Mover({ doc, ruta = ['lista'], i, n }: { doc: string; ruta?: Paso[]; i: number; n: number }) { const a = useAlmacen(), d = useDoc(doc), va = (m: number) => { const l = [...mira(d, ruta)]; l.splice(i + m, 0, ...l.splice(i, 1)); a.pon(doc, ruta, l) }; return <div className="mini"><button type="button" disabled={!i} onClick={() => va(-1)}>Subir</button><button type="button" disabled={i === n - 1} onClick={() => va(1)}>Bajar</button></div> }
function Ofertas({ abre }: { abre: Abre }) {
  const a = useAlmacen(), O: any[] = useDoc('ofertas').lista ?? [], K: any[] = useDoc('cupones').lista ?? []
  const mas = (doc: string, t: string, campos: C.Campo[], x: any) => { const k = clave(); a.pon(doc, ['lista'], [...(doc === 'ofertas' ? O : K), { _key: k, ...x }]); abre({ t, doc, ruta: ['lista', { _key: k }], campos, quita: true }) }
  const cuando = (x: any) => [x.dias?.length ? x.dias.map((d: string) => C.DIAS.find(([k]) => k === d)?.[1]).join(', ') : '', x.hasta ? `Hasta el ${fecha(x.hasta)}` : '', x.oculto ? 'Escondida' : ''].filter(Boolean).join('. ')
  return <><section className="ca of"><div className="marco"><h1 className="titulo">Para compartir</h1><ul className="of__l">{O.map((o, i) => <li key={o._key} className={o.oculto ? 'of--no' : undefined}><h2 className="sub">{o.nombre?.es || 'Oferta nueva'}</h2><p>{o.contenido?.es}</p>{cuando(o) && <p><b>{cuando(o)}</b></p>}<div className="of__p"><span className="precio">{euros(o.precio) || 'Sin precio'}</span><button type="button" className="boton boton--tinta" onClick={() => abre({ t: o.nombre?.es || 'Oferta', doc: 'ofertas', ruta: ['lista', { _key: o._key }], campos: C.OFERTA, quita: true })}>Cambiar<span className="oculto"> {o.nombre?.es}</span></button></div><Mover doc="ofertas" i={i} n={O.length} /></li>)}</ul><button type="button" className="boton boton--luz" onClick={() => mas('ofertas', 'Oferta nueva', C.OFERTA, { _type: 'oferta' })}>Añadir oferta</button></div></section>
    <section className="mantel"><div className="greca" /><div className="marco"><h2 className="titulo">Cupones</h2><p className="intro">El descuento sale en el mensaje del pedido y lo aplicáis al cobrar.</p>{K.length ? <ul className="cu">{K.map((c) => <li key={c._key}><button type="button" onClick={() => abre({ t: c.codigo || 'Cupón', doc: 'cupones', ruta: ['lista', { _key: c._key }], campos: C.CUPON, quita: true })}><b className="titulo">{c.codigo || 'Sin código'}</b><span>{c.tipo === 'euros' ? `${euros(c.valor)} menos` : `${c.valor ?? '?'} % menos`}</span><span>{c.hasta ? `Hasta el ${fecha(c.hasta)}` : 'Sin fecha de fin'}</span></button></li>)}</ul> : <p>Ahora no hay ninguno.</p>}<button type="button" className="boton boton--tinta" onClick={() => mas('cupones', 'Cupón nuevo', C.CUPON, { _type: 'cupon', tipo: 'porcentaje' })}>Añadir cupón</button></div></section></>
}

const dice = (h: any) => (!h || h.cerrado ? 'Cerrado' : `${h.abre ?? '?'} a ${h.cierra ?? '?'}${h.partido ? ` y ${h.abre2 ?? '?'} a ${h.cierra2 ?? '?'}` : ''}`)
function Locales({ abre }: { abre: Abre }) {
  const L = useDocs('local')
  return <div className="lo"><div className="marco lo__cab"><h1 className="titulo">Locales y horarios</h1></div>{L.map((l) => { const iguales = C.DIAS.every(([d]) => igual(l.horario?.[d], l.horario?.lunes)), E = (l.diasEspeciales ?? []).filter((x: any) => (x.hasta || x.desde) >= new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid' }).format(new Date())); return <article key={l._id} className="lo__l"><div className="lo__f"><Imagen foto={l.foto} ancho={1000} /></div><div className="lo__d"><h2 className="titulo">{l.nombre}</h2><p className="sub">{frase(ahoraEn(l), 'es')}</p>
    <dl>{iguales ? <div><dt>Todos los días</dt><dd>{dice(l.horario?.lunes)}</dd></div> : C.DIAS.map(([d, t]) => <div key={d}><dt>{t}</dt><dd>{dice(l.horario?.[d])}</dd></div>)}</dl>
    {E.length > 0 && <p><b>Días especiales:</b> {E.map((x: any) => fecha(x.desde)).join(', ')}</p>}<p>{l.telefono}. {l.whatsapp ? `WhatsApp ${l.whatsapp}` : <b>Falta el WhatsApp para recibir pedidos</b>}</p>
    <div className="botones"><button type="button" className="boton boton--tinta" onClick={() => abre({ horario: l._id })}>Horario<span className="oculto"> de {l.nombre}</span></button><button type="button" className="boton boton--tinta" onClick={() => abre({ festivos: l._id })}>Cerrar un día<span className="oculto"> en {l.nombre}</span></button><button type="button" className="boton boton--hueco" onClick={() => abre({ t: 'Teléfono y WhatsApp', doc: l._id, campos: C.CONTACTO })}>Teléfono y WhatsApp</button><button type="button" className="boton boton--hueco" onClick={() => abre({ t: 'Texto y fotos', doc: l._id, campos: C.FICHA })}>Texto y fotos</button><button type="button" className="boton boton--hueco" onClick={() => abre({ t: 'Dirección', doc: l._id, campos: C.DIRECCION, nota: 'Si el local se muda, cambia también el punto del mapa.' })}>Dirección</button></div></div></article> })}</div>
}
function Horario({ id, onCierra }: { id: string; onCierra: () => void }) {
  const a = useAlmacen(), l = useDoc(id), [d, pon] = useState('lunes'), t = C.DIAS.find(([k]) => k === d)![1]
  return <Hoja titulo={`Horario de ${l.nombre}`} onCierra={onCierra}><div className="semana" role="group" aria-label="Día">{C.DIAS.map(([k, n]) => <button key={k} type="button" aria-pressed={k === d} onClick={() => pon(k)}><b>{n}</b><span>{dice(l.horario?.[k])}</span></button>)}</div><h3 className="sub">{t}</h3><Editor key={d} doc={id} ruta={['horario', d]} campos={C.DIA} /><button type="button" className="boton boton--hueco" onClick={() => a.pon(id, ['horario'], { ...l.horario, ...Object.fromEntries(C.DIAS.map(([k]) => [k, { ...l.horario?.[d] }])) })}>Poner este horario todos los días</button></Hoja>
}
function Festivos({ id, onCierra }: { id: string; onCierra: () => void }) {
  const a = useAlmacen(), l = useDoc(id), E: any[] = l.diasEspeciales ?? [], otros = useDocs('local').filter((x) => x._id !== id)
  return <Hoja titulo={`Días especiales en ${l.nombre}`} onCierra={onCierra}>{!E.length && <p>No hay ninguno. Añade el día que cerráis o que abrís con otro horario.</p>}{E.map((x) => <div key={x._key} className="sub-lista__i"><Editor doc={id} ruta={['diasEspeciales', { _key: x._key }]} campos={C.ESPECIAL} /><div className="mini"><button type="button" onClick={() => a.pon(id, ['diasEspeciales'], E.filter((y) => y._key !== x._key))}>Quitar</button>{x.desde && otros.filter((o) => !(o.diasEspeciales ?? []).some((y: any) => y.desde === x.desde)).map((o) => <button key={o._id} type="button" onClick={() => a.pon(o._id, ['diasEspeciales'], [...(o.diasEspeciales ?? []), { ...x, _key: clave() }])}>Ponerlo también en {o.nombre}</button>)}</div></div>)}<button type="button" className="boton boton--tinta" onClick={() => a.pon(id, ['diasEspeciales'], [...E, { _key: clave(), _type: 'diaEspecial', tipo: 'cerrado' }])}>Añadir día</button></Hoja>
}

function Web({ abre, ve }: { abre: Abre; ve: (p: Pantalla) => void }) {
  const a = useAlmacen(), T = useDoc('textos'), F = useDoc('fotos'), A = useDoc('ajustes'), O: any[] = useDoc('opiniones').lista ?? [], Q: any[] = useDoc('preguntas').lista ?? [], S = useDocs('seccion'), L = useDocs('local'), B: any[] = A.secciones ?? [], fuera = Object.keys(C.BLOQUES).filter((k) => !B.some((b) => b.cual === k)), P = S.flatMap((s) => s.platos ?? [])
  const txt = (t: string, ...k: string[]) => abre({ t, doc: 'textos', campos: k.map(C.TEXTO) }), boton = (t: string, on: () => void, c = 'boton--tinta') => <button type="button" className={`boton ${c}`} onClick={on}>{t}</button>
  const mas = (doc: string, t: string, campos: C.Campo[], ruta: string, l: any[], x: any) => { const k = clave(); a.pon(doc, [ruta], [...l, { _key: k, ...x }]); abre({ t, doc, ruta: [ruta, { _key: k }], campos, quita: true }) }
  const quita = (b: any) => a.pon('ajustes', ['secciones'], B.filter((x) => x._key !== b._key))
  const pinta: Record<string, () => React.ReactNode> = {
    platos: () => <div className="bl bl--ambar"><h2 className="titulo">{T.platosTitulo?.es}</h2><ul className="estre">{(F.escaparate ?? []).map((e: any) => <li key={e._key}><button type="button" onClick={() => abre({ t: 'Plato estrella', doc: 'fotos', ruta: ['escaparate', { _key: e._key }], campos: C.ESTRELLA, quita: true })}><Imagen foto={e.foto} ancho={500} className={e.recortada ? 'corte' : undefined} /><b>{P.find((p: any) => p._key === e.plato)?.nombre?.es ?? 'Elige el plato'}</b></button></li>)}</ul><div className="botones">{boton('Cambiar título', () => txt('Platos estrella', 'platosTitulo'))}{(F.escaparate ?? []).length < 3 && boton('Añadir plato', () => mas('fotos', 'Plato estrella', C.ESTRELLA, 'escaparate', F.escaparate ?? [], { _type: 'estrella' }))}</div></div>,
    cuantos: () => <div className="bl bl--blanco"><h2 className="titulo">{T.cuantosTitulo?.es}</h2><p>{T.cuantosTexto?.es}</p><div className="botones">{boton('Cambiar textos', () => txt('¿Cuántos sois?', 'cuantosTitulo', 'cuantosTexto'))}{boton('Ver las ofertas', () => ve('ofertas'), 'boton--hueco')}</div></div>,
    carta: () => <div className="bl bl--negro"><h2 className="titulo">{T.cartaTitulo?.es}</h2><p>{S.map((s) => s.nombre?.es).join(', ')}</p><div className="botones">{boton('Cambiar título', () => txt('La carta', 'cartaTitulo'), 'boton--luz')}{boton('Ir a la carta', () => ve('carta'), 'boton--hueco')}</div></div>,
    locales: () => <div className="bl bl--naranja"><h2 className="titulo">{T.localesTitulo?.es}</h2><p>{L.map((l) => l.nombre).join(' y ')}</p><div className="botones">{boton('Cambiar título', () => txt('Locales', 'localesTitulo'))}{boton('Ir a los locales', () => ve('locales'), 'boton--hueco')}</div></div>,
    opiniones: () => <div className="bl bl--negro"><h2 className="titulo">{T.opinionesTitulo?.es}</h2><ul className="citas">{O.map((o) => <li key={o._key}><button type="button" onClick={() => abre({ t: 'Opinión', doc: 'opiniones', ruta: ['lista', { _key: o._key }], campos: C.OPINION, quita: true })}>«{o.texto?.es}»</button></li>)}</ul><div className="botones">{boton('Cambiar título', () => txt('Opiniones', 'opinionesTitulo'), 'boton--luz')}{boton('Añadir opinión', () => mas('opiniones', 'Opinión nueva', C.OPINION, 'lista', O, { _type: 'opinion' }), 'boton--hueco')}</div></div>,
    preguntas: () => <div className="bl bl--blanco"><h2 className="titulo">{T.preguntasTitulo?.es}</h2><ul className="preg">{Q.map((q, i) => <li key={q._key}><button type="button" onClick={() => abre({ t: 'Pregunta', doc: 'preguntas', ruta: ['lista', { _key: q._key }], campos: C.PREGUNTA, quita: true })}>{q.p?.es || 'Pregunta nueva'}</button><Mover doc="preguntas" i={i} n={Q.length} /></li>)}</ul><div className="botones">{boton('Cambiar título', () => txt('Preguntas', 'preguntasTitulo'))}{boton('Añadir pregunta', () => mas('preguntas', 'Pregunta nueva', C.PREGUNTA, 'lista', Q, { _type: 'pregunta' }), 'boton--hueco')}</div></div>,
  }
  return <><section className="port port--web"><Muro filas={7} /><div className="marco port__c"><div className="port__rot"><h1 className="oculto">La web</h1><Rotulo /></div><div className="port__i"><p>{T.portadaTexto?.es}</p><span className="boton" aria-hidden="true">{T.boton?.es}</span></div><Imagen foto={F.portada} ancho={700} className="port__plato" /><div className="botones port__b">{boton('Cambiar textos', () => txt('Portada', 'portadaTexto', 'boton'), 'boton--luz')}{boton('Cambiar el plato', () => abre({ t: 'El plato de la portada', doc: 'fotos', campos: C.PORTADA }), 'boton--luz')}</div></div></section>
    {B.map((b, i) => pinta[b.cual] && <section key={b._key} className="bloque" aria-label={C.BLOQUES[b.cual]}><div className="bloque__m"><b>{C.BLOQUES[b.cual]}</b><Mover doc="ajustes" ruta={['secciones']} i={i} n={B.length} /><div className="mini"><button type="button" onClick={() => quita(b)}>Esconder</button></div></div>{pinta[b.cual]()}</section>)}
    {fuera.length > 0 && <section className="marco escond"><h2 className="sub">Escondidos</h2><div className="botones">{fuera.map((k) => <span key={k}>{boton(`Enseñar ${C.BLOQUES[k]}`, () => a.pon('ajustes', ['secciones'], [...B, { _key: clave(), _type: 'bloque', cual: k }]), 'boton--hueco')}</span>)}</div></section>}
    <section className="marco hacer"><h2 className="titulo">Lo demás</h2><div className="tejas">
      <button type="button" onClick={() => abre({ t: 'Nombre y colores', doc: 'ajustes', campos: C.MARCA, nota: 'Los colores se ven aquí mismo antes de publicar.' })}><b className="sub">Nombre y colores</b><span>La fachada, de día o de noche</span></button>
      <button type="button" onClick={() => abre({ t: 'Pedidos', doc: 'pedido', campos: C.PEDIDO })}><b className="sub">Pedidos</b><span>Carnes, salsas y nota final</span></button>
      <button type="button" onClick={() => abre({ t: 'Redes sociales', doc: 'ajustes', campos: C.REDES_, nota: 'Pega el enlace o escribe el @usuario. Las vacías no salen.' })}><b className="sub">Redes sociales</b><span>Instagram, TikTok…</span></button>
      <button type="button" onClick={() => abre({ t: 'Aviso en la web', doc: 'aviso', campos: C.AVISO })}><b className="sub">Aviso</b><span>Una frase arriba del todo</span></button>
      <button type="button" onClick={() => abre({ t: 'Cómo sale en Google', doc: 'ajustes', campos: C.GOOGLE })}><b className="sub">Google</b><span>Título, descripción y foto</span></button>
      <button type="button" onClick={() => abre({ t: 'Pie y datos legales', doc: 'ajustes', campos: C.LEGAL, nota: 'La ley pide que salgan en el aviso legal.' })}><b className="sub">Datos legales</b><span>{A.legal?.titular || 'Sin rellenar'}</span></button>
      <button type="button" onClick={() => txt('Frase del final', 'pieLema')}><b className="sub">Frase del final</b><span>{T.pieLema?.es}</span></button>
    </div></section></>
}

const NOMBRES: Record<string, string> = { ofertas: 'Ofertas', cupones: 'Cupones', aviso: 'Aviso', pedido: 'Pedidos', textos: 'Textos', fotos: 'Fotos de la portada', opiniones: 'Opiniones', preguntas: 'Preguntas', ajustes: 'Ajustes' }
function cuenta(c: Cambio, d?: Doc): [string, string] {
  const x = c.ahora ?? c.antes, u = c.ruta.at(-1), n = (v: any) => (v?.nombre?.es ?? v?.codigo ?? v?.p?.es ?? v?.texto?.es ?? (v?.desde ? fecha(v.desde) : '')) || 'Sin nombre', donde = d ? (typeof d.nombre === 'string' ? d.nombre : d.nombre?.es) ?? NOMBRES[d._id] : ''
  if (!c.ruta.length) return [n(x), 'Sección nueva']
  if (typeof u === 'object') { if (c.que !== 'cambiado') return [n(x), c.que === 'nuevo' ? 'Nuevo' : 'Se quita']; const L = C.campos(d!, c.ruta).filter((k) => !igual(mira(c.antes, C.camino(k.k)), mira(c.ahora, C.camino(k.k)))); return [n(x), L.map((k) => (k.tipo === 'euros' ? `${k.t}: ${euros(mira(c.antes, C.camino(k.k))) || 'sin precio'} a ${euros(mira(c.ahora, C.camino(k.k))) || 'sin precio'}` : k.t)).join(', ')] }
  if (c.que === 'orden') return [donde || '', 'Orden']
  if (u === 'horario') return [donde || '', `Horario: ${C.DIAS.filter(([k]) => !igual(c.antes?.[k], c.ahora?.[k])).map(([, t]) => t.toLowerCase()).join(', ')}`]
  return [d?._type === 'ajustes' || !donde ? NOMBRES[c.doc] ?? donde : donde, C.campos(d!, []).filter((k) => k.k.split('.')[0] === u && !igual(mira({ [u]: c.antes }, C.camino(k.k)), mira({ [u]: c.ahora }, C.camino(k.k)))).map((k) => k.t).join(', ') || String(u)]
}
function Repaso({ L, onCierra }: { L: Cambio[]; onCierra: () => void }) {
  const a = useAlmacen(), { mio } = useEstado()
  return <Hoja titulo="Sin publicar" onCierra={onCierra}>{L.length ? <ul className="repaso">{L.map((c) => { const [t, s] = cuenta(c, mio.get(c.doc)); return <li key={c.id}><div><b>{t}</b><p>{s}</p></div><button type="button" className="cierra" onClick={() => a.deshaz(c)}>Deshacer<span className="oculto"> {t}</span></button></li> })}</ul> : <p>No queda nada por publicar.</p>}{L.length > 1 && <button type="button" className="boton boton--hueco" onClick={() => a.deshazTodo()}>Deshacer todo</button>}</Hoja>
}
function Publicar({ L, abre }: { L: Cambio[]; abre: Abre }) {
  const a = useAlmacen(), { envio, error, mio, base } = useEstado(), [fallo, pon] = useState<string>()
  useEffect(() => { pon(undefined) }, [mio]); useEffect(() => { if (envio !== 'hecho') return; const t = setTimeout(() => a.cierraAviso(), 7000); return () => clearTimeout(t) }, [envio, a])
  const va = () => { for (const [id, d] of mio) { if (igual(d, base.get(id))) continue; const f = C.revisa(d); if (f) { const x = mira(d, f.ruta), n = x?.nombre?.es ?? x?.codigo ?? x?.nombre; pon(`${typeof n === 'string' && f.ruta.length ? `${n}. ` : ''}${f.texto}`); return } } void a.publica() }
  if (!L.length && envio !== 'hecho' && envio !== 'enviando') return null
  return <div className="pub" role="status">{envio === 'hecho' && !L.length ? <p><b>Publicado.</b> Los agotados salen ya; lo demás, al actualizarse la web.</p> : <><p>{fallo || error || (envio === 'enviando' ? 'Publicando…' : <button type="button" className="pub__n" onClick={() => abre('cambios')}>{L.length} {L.length === 1 ? 'cambio' : 'cambios'} sin publicar</button>)}</p><button type="button" className="boton" disabled={envio === 'enviando'} onClick={va}>Publicar</button></>}</div>
}
