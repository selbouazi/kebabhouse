/**
 * Lo publicado, lo que se está tocando y el envío. Sin React ni Sanity: Sanity entra por el «puente» y así se prueba aparte.
 * Si los dos locales tocan cosas a la vez, se juntan los cambios de los dos (mezcla a tres bandas).
 */
export type Doc = { _id: string; _type: string; _rev?: string; [k: string]: any }
export type Paso = string | { _key: string }
export type Mutacion = Record<string, any>
export interface Puente {
  clave: string
  /** Todos los documentos, también los borradores del modo avanzado. */
  leer: () => Promise<Doc[]>
  enviar: (m: Mutacion[]) => Promise<void>
  subirFoto: (f: Blob) => Promise<string>
  urlFoto: (f: any, ancho: number) => string | null
}
export interface Estado { fase: 'cargando' | 'fallo' | 'listo'; base: Map<string, Doc>; mio: Map<string, Doc>; envio: 'nada' | 'enviando' | 'hecho' | 'error'; error?: string }

export const clave = () => Math.random().toString(36).slice(2, 8) + Math.random().toString(36).slice(2, 8)
const objeto = (v: any): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v)
const conClaves = (v: any): v is { _key: string }[] => Array.isArray(v) && v.length > 0 && v.every((x) => objeto(x) && x._key)
const vacio = (v: any): boolean => v === undefined || v === null || v === false || v === '' || (Array.isArray(v) && !v.length) || (objeto(v) && Object.entries(v).every(([k, x]) => k === '_type' || vacio(x)))
/** «Sin poner» y «vacío» son lo mismo: no cuenta como cambio. */
export function igual(a: any, b: any): boolean {
  if (a === b || (vacio(a) && vacio(b))) return true
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => igual(x, b[i]))
  if (objeto(a) && objeto(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => k === '_rev' || k === '_updatedAt' || igual(a[k], b[k]))
  return false
}
/** `suyo` con los cambios que `mio` hizo sobre `base`. */
export function mezcla(base: any, mio: any, suyo: any): any {
  if (igual(mio, base)) return suyo
  if (igual(suyo, base)) return mio
  if (Array.isArray(mio) || Array.isArray(suyo)) {
    const B = base ?? [], M = mio ?? [], S = suyo ?? []
    if ([B, M, S].every((l) => !l.length || conClaves(l))) {
      const de = (l: any[], k: string) => l.find((x) => x._key === k), orden = (l: any[]) => l.map((x) => x._key).join()
      const junta = (k: string) => { const b = de(B, k), m = de(M, k), s = de(S, k); return !b ? m ?? s : !m ? undefined : !s ? (igual(m, b) ? undefined : m) : mezcla(b, m, s) }
      const primero = orden(M) === orden(B) ? S : M, segundo = primero === S ? M : S
      return [...new Set([...primero, ...segundo].map((x: any) => x._key as string))].map(junta).filter(Boolean)
    }
    if ([...B, ...M, ...S].every((x) => typeof x === 'string')) return [...S.filter((x: string) => !B.includes(x) || M.includes(x)), ...M.filter((x: string) => !B.includes(x) && !S.includes(x))]
    return mio
  }
  if (objeto(mio) && objeto(suyo)) return Object.fromEntries([...new Set([...Object.keys(suyo), ...Object.keys(mio)])].map((k) => [k, k.startsWith('_') && k in suyo ? suyo[k] : mezcla(base?.[k], mio[k], suyo[k])]).filter(([, v]) => v !== undefined))
  return mio
}
export const mira = (v: any, ruta: Paso[]): any => ruta.reduce((a, p) => (typeof p === 'string' ? a?.[p] : (a as any[] | undefined)?.find((x) => x._key === p._key)), v)
/** Copia de `v` con otro valor en `ruta`. */
export function pon(v: any, [p, ...resto]: Paso[], nuevo: any): any {
  if (p === undefined) return nuevo
  if (typeof p !== 'string') return (v as any[]).map((x) => (x._key === p._key ? pon(x, resto, nuevo) : x))
  return { ...v, [p]: pon(v?.[p], resto, nuevo) }
}
/** Lo que hay que mandar para que `antes` quede como `ahora`, solo si nadie lo ha tocado entre medias. */
export function parche(antes: Doc, ahora: Doc): Mutacion | null {
  const set: Record<string, any> = {}, unset: string[] = []
  for (const k of new Set([...Object.keys(antes), ...Object.keys(ahora)])) { if (k.startsWith('_') || igual(antes[k], ahora[k])) continue; if (vacio(ahora[k]) && ahora[k] !== false) unset.push(k); else set[k] = ahora[k] }
  return Object.keys(set).length || unset.length ? { patch: { id: antes._id, ifRevisionID: antes._rev, ...(Object.keys(set).length && { set }), ...(unset.length && { unset }) } } : null
}

export type Cambio = { id: string; doc: string; ruta: Paso[]; que: 'nuevo' | 'quitado' | 'cambiado' | 'orden'; antes: any; ahora: any }
export function cambios({ base, mio }: Pick<Estado, 'base' | 'mio'>): Cambio[] {
  const L: Cambio[] = [], mete = (doc: string, ruta: Paso[], que: Cambio['que'], antes: any, ahora: any) => L.push({ id: `${doc}/${ruta.map((p) => (typeof p === 'string' ? p : p._key)).join('/')}/${que}`, doc, ruta, que, antes, ahora })
  for (const [id, m] of mio) {
    const b = base.get(id); if (!b) { mete(id, [], 'nuevo', undefined, m); continue }
    for (const k of new Set([...Object.keys(b), ...Object.keys(m)])) {
      if (k.startsWith('_') || igual(b[k], m[k])) continue; const B = b[k] ?? [], M = m[k] ?? []
      if ((conClaves(B) || !B.length) && (conClaves(M) || !M.length) && Array.isArray(B) && Array.isArray(M)) {
        const antes = L.length
        for (const x of M) { const y = B.find((q: any) => q._key === x._key); if (!y) mete(id, [k, { _key: x._key }], 'nuevo', undefined, x); else if (!igual(x, y)) mete(id, [k, { _key: x._key }], 'cambiado', y, x) }
        for (const y of B) if (!M.some((x: any) => x._key === y._key)) mete(id, [k, { _key: y._key }], 'quitado', y, undefined)
        const comunes = (l: any[], o: any[]) => l.filter((x) => o.some((q) => q._key === x._key)).map((x) => x._key).join()
        if (comunes(B, M) !== comunes(M, B) || L.length === antes) mete(id, [k], 'orden', B, M)
      } else mete(id, [k], 'cambiado', b[k], m[k])
    }
  }
  return L
}

export class Almacen {
  #e: Estado = { fase: 'cargando', base: new Map(), mio: new Map(), envio: 'nada' }
  #oyen = new Set<() => void>()
  #fotos = new Map<string, string>()
  #leido = 0
  constructor(readonly puente: Puente) {}
  suscribe = (f: () => void) => { this.#oyen.add(f); return () => void this.#oyen.delete(f) }
  estado = () => this.#e
  #pon(p: Partial<Estado>) {
    this.#e = { ...this.#e, ...p }
    // Lo que está a medias se guarda en este aparato
    if (p.mio || p.base) try { const { base, mio } = this.#e, T = [...mio].filter(([id, d]) => d !== base.get(id) && !igual(d, base.get(id))); const k = this.#cajon; if (T.length) localStorage.setItem(k, JSON.stringify(T.map(([id, d]) => [base.get(id) ?? null, d]))); else localStorage.removeItem(k) } catch { /* navegación privada */ }
    this.#oyen.forEach((f) => f())
  }
  get #cajon() { return `kh-panel:${this.puente.clave}` }
  async #lee() { const T = await this.puente.leer(); this.#leido = Date.now(); const es = (d: Doc) => d._id.startsWith('drafts.'); return { base: new Map(T.filter((d) => !es(d)).map((d) => [d._id, d])), borradores: new Map(T.filter(es).map((d) => [d._id.slice(7), d])) } }
  /** Pone lo que se tocó encima de lo último publicado. */
  #sobre(base: Map<string, Doc>, tocado: [Doc | null | undefined, Doc][]) { const mio = new Map(base); for (const [b, m] of tocado) { const s = base.get(m._id); if (s) mio.set(m._id, b ? mezcla(b, m, s) : m); else if (!b) mio.set(m._id, m) } return mio }
  #tocado(): [Doc | undefined, Doc][] { const { base, mio } = this.#e; return [...mio].filter(([id, d]) => !igual(d, base.get(id))).map(([id, d]) => [base.get(id), d]) }
  async carga() {
    const primera = this.#e.fase !== 'listo'; if (primera) this.#pon({ fase: 'cargando' })
    try {
      const { base } = await this.#lee(); let g: [Doc | null | undefined, Doc][] = this.#tocado()
      if (primera) try { g = JSON.parse(localStorage.getItem(this.#cajon) ?? '[]') } catch { g = [] }
      this.#pon({ fase: 'listo', base, mio: this.#sobre(base, g) })
    } catch (e) { console.error(e); if (primera) this.#pon({ fase: 'fallo' }) }
  }
  refresca() { if (this.#e.fase === 'listo' && this.#e.envio !== 'enviando' && Date.now() - this.#leido > 15000) void this.carga() }
  pon(id: string, ruta: Paso[], v: any) { const d = this.#e.mio.get(id) ?? { _id: id, _type: id }; this.#pon({ mio: new Map(this.#e.mio).set(id, pon(d, ruta, v)), envio: this.#e.envio === 'enviando' ? 'enviando' : 'nada' }) }
  crea(d: Doc) { this.#pon({ mio: new Map(this.#e.mio).set(d._id, d) }) }
  deshaz(c: Cambio) {
    const { base, mio } = this.#e, m = new Map(mio), b = base.get(c.doc); if (!b) { m.delete(c.doc); this.#pon({ mio: m }); return }
    const u = c.ruta.at(-1), donde = c.ruta.slice(0, -1), d = m.get(c.doc)!
    if (typeof u === 'object') { const B: any[] = mira(b, donde) ?? [], M: any[] = mira(d, donde) ?? []; const L = c.que === 'nuevo' ? M.filter((x) => x._key !== u._key) : c.que === 'quitado' ? [...M, c.antes].sort((x, y) => B.findIndex((q) => q._key === x._key) - B.findIndex((q) => q._key === y._key)) : M.map((x) => (x._key === u._key ? c.antes : x)); m.set(c.doc, pon(d, donde, L)) }
    else if (c.que === 'orden') { const B: any[] = c.antes, M: any[] = mira(d, c.ruta) ?? []; const i = (x: any) => { const n = B.findIndex((q) => q._key === x._key); return n < 0 ? 1e6 : n }; m.set(c.doc, pon(d, c.ruta, [...M].sort((x, y) => i(x) - i(y)))) }
    else m.set(c.doc, pon(d, c.ruta, c.antes)); this.#pon({ mio: m })
  }
  deshazTodo() { this.#pon({ mio: new Map(this.#e.base), envio: 'nada' }) }
  async publica(): Promise<boolean> {
    const T = this.#tocado(); if (this.#e.envio === 'enviando' || !T.length) return false; const mandado = this.#e.mio; this.#pon({ envio: 'enviando', error: undefined })
    try {
      for (let i = 0; ; i++) {
        const { base, borradores } = await this.#lee(), M: Mutacion[] = []
        for (const [b, m] of T) { const s = base.get(m._id); if (!s) { if (!b) M.push({ create: { ...m, _rev: undefined } }); continue } for (const x of [s, borradores.get(m._id)]) { const p = x && parche(x, mezcla(b, m, x)); if (p) M.push(p) } }
        try { if (M.length) await this.puente.enviar(M); break } catch (e: any) { if (e?.statusCode !== 409 || i > 2) throw e }
      }
      const { base } = await this.#lee(), luego = [...this.#e.mio].filter(([id, d]) => d !== mandado.get(id)).map(([id, d]) => [mandado.get(id), d] as [Doc | undefined, Doc])
      this.#pon({ base, mio: this.#sobre(base, luego), envio: 'hecho' }); return true
    } catch (e: any) {
      console.error(e); const c = e?.statusCode
      this.#pon({ envio: 'error', error: c === 401 ? 'La sesión ha caducado. Recarga la página y entra otra vez: tus cambios están guardados.' : c === 403 ? 'Esta cuenta no tiene permiso para publicar.' : !c || !navigator.onLine ? 'No hay conexión. Tus cambios están guardados; prueba otra vez.' : 'No se ha podido publicar. Tus cambios están guardados; prueba otra vez.' }); return false
    }
  }
  #ultimo: [Doc, Doc][] = []
  /** Cambia y publica de una vez. Devuelve por qué no se ha podido, o nada; si falla, queda como estaba. */
  async hazlo(f: () => void): Promise<string | undefined> {
    const antes = this.#e.mio; f(); const T = this.#tocado(); if (!T.length) return
    if (await this.publica()) { this.#ultimo = T.filter((x): x is [Doc, Doc] => !!x[0]); this.cierraAviso(); return }
    const { error } = this.#e; this.#pon({ mio: antes, envio: 'nada', error: undefined }); return (error ?? 'No se ha podido guardar.').replace('Tus cambios están guardados; prueba', 'Prueba').replace('Recarga la página y entra otra vez: tus cambios están guardados.', 'Recarga la página y entra otra vez.')
  }
  /** «Me he equivocado»: quita solo lo último que se guardó con `hazlo`. */
  async deshazUltimo() { const U = this.#ultimo; return this.hazlo(() => { const m = new Map(this.#e.mio); for (const [antes, luego] of U) { const d = m.get(antes._id); if (d) m.set(antes._id, mezcla(luego, antes, d)) } this.#pon({ mio: m }) }) }
  cierraAviso() { this.#pon({ envio: 'nada', error: undefined }) }
  async subeFoto(f: Blob) { const r = await this.puente.subirFoto(f); this.#fotos.set(r, URL.createObjectURL(f)); return r }
  urlFoto(f: any, ancho: number): string | null { return f?.asset?._ref ? this.#fotos.get(f.asset._ref) ?? this.puente.urlFoto(f, ancho) : null }
}
