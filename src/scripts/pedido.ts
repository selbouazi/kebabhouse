// Ficha de cada plato, pedido y mensaje para el local. No se envía nada solo: la persona lo manda por WhatsApp o lo dice por teléfono.
import { D, elige, euros, guarda, h, lee, localElegido, mesa, x, type PC } from './datos'; import { ahora, estado, frase } from '../lib/horario';
type It = { id: string; t?: number; m?: boolean; c?: string; s?: string[]; x?: number[]; nota?: string; q: number };
const P = new Map(D.platos.map((p) => [p.id, p])), dP = document.getElementById('dlg-plato') as HTMLDialogElement, dC = document.getElementById('dlg-pedido') as HTMLDialogElement;
let items: It[] = lee<It[]>('kh-pedido', []).filter((i) => P.has(i.id)), datos = lee<Record<string, string>>('kh-datos', {}), cupon = '';
const unidad = (i: It) => { const p = P.get(i.id)!, b = p.t ? p.t[i.t ?? 0]?.[1] : p.p; return b == null ? null : b + (i.m && p.m ? p.m[1] : 0) + (i.x ?? []).reduce((n, k) => n + (p.x?.[k]?.[1] ?? 0), 0); };
const detalle = (i: It) => { const p = P.get(i.id)!; return [p.t?.[i.t ?? 0]?.[0], i.c, i.s?.length ? i.s.join(', ') : '', ...(i.x ?? []).map((k) => `+ ${p.x?.[k]?.[0]}`), i.m && p.m ? `+ ${p.m[0].toLowerCase()}` : '', i.nota].filter(Boolean).join(' · ').replaceAll(' · ', ', '); };
const clave = (i: It) => JSON.stringify([i.id, i.t, i.m, i.c, i.s, i.x, i.nota]);
const cuantos = () => items.reduce((n, i) => n + i.q, 0);
const cuenta = () => { let total = 0, sin = 0; items.forEach((i) => { const u = unidad(i); if (u == null) sin += i.q; else total += u * i.q; }); const c = cuponActivo(total); const des = c ? Math.min(total, c.tipo === 'porcentaje' ? (total * c.valor) / 100 : c.valor) : 0; return { total: Math.round((total - des) * 100) / 100, sin, des, c }; };
function cuponActivo(total: number) { const hoy = ahora().iso; return D.cupones.find((c) => c.codigo.toLowerCase() === cupon.trim().toLowerCase() && (!c.desde || hoy >= c.desde) && (!c.hasta || hoy <= c.hasta) && total >= (c.minimo ?? 0)); }
let tt = 0; const toast = (t: string) => { const n = document.querySelector<HTMLElement>('[data-toast]')!; n.textContent = t; n.dataset.ve = ''; clearTimeout(tt); tt = window.setTimeout(() => delete n.dataset.ve, 2600); };
function salva() { guarda('kh-pedido', items); document.querySelectorAll<HTMLElement>('[data-cuantos]').forEach((n) => { n.textContent = String(cuantos()); n.hidden = !cuantos(); }); }
export function mete(i: It) { const y = items.find((j) => clave(j) === clave(i)); if (y) y.q += i.q; else items.push(i); salva(); toast(x('Añadido al pedido', 'Afegit a la comanda')); }
const cant = (v: number, f: (n: number) => void, min = 1) => { const o = h('output', {}, String(v)), pon = (n: number) => { v = Math.max(min, Math.min(30, n)); o.textContent = String(v); f(v); }; return h('div', { class: 'cant' }, h('button', { type: 'button', 'aria-label': x('Quitar uno', 'Treu-ne un'), onclick: () => pon(v - 1) }, '−'), o, h('button', { type: 'button', 'aria-label': x('Añadir uno', 'Afegeix-ne un'), onclick: () => pon(v + 1) }, '+')); };
const fichas = (nombre: string, leyenda: string, ops: string[], tipo: 'radio' | 'checkbox', sel: number[], f: (s: number[]) => void) => { const c = h('div', { class: 'fichas' }); ops.forEach((o, k) => c.append(h('label', { class: 'ficha' }, h('input', { type: tipo, name: nombre, checked: sel.includes(k), onchange: () => f([...c.querySelectorAll('input')].flatMap((n, q) => (n.checked ? [q] : []))) }), h('span', {}, o)))); return h('fieldset', {}, h('legend', { class: 'sub', style: 'margin-bottom:.6rem' }, leyenda), c); };
const cab = (id: string, t: string, d: HTMLDialogElement) => h('div', { class: 'dlg__cab' }, h('h2', { id, class: 'titulo', style: 'font-size:1.875rem' }, t), h('button', { type: 'button', class: 'cierra', onclick: () => d.close() }, x('Cerrar', 'Tanca')));

function abrePlato(id: string) {
  const p = P.get(id); if (!p) return; const i: It = { id, q: 1, ...(p.t && { t: 0 }), ...(p.c && D.carnes.length && { c: D.carnes[0] }) };
  const pre = h('span', {}), pon = () => { const u = unidad(i); pre.textContent = u == null ? x('Añadir, precio en el local', 'Afegeix, preu al local') : `${x('Añadir', 'Afegeix')} ${euros(u * i.q)}`; };
  const nota = h('textarea', { maxlength: '140', placeholder: x('Sin cebolla, salsa aparte…', 'Sense ceba, salsa a part…'), oninput: () => (i.nota = nota.value.trim().replace(/\s+/g, ' ') || undefined) }) as HTMLTextAreaElement;
  dP.replaceChildren(h('div', { class: 'dlg' }, cab('dlg-plato-t', p.n, dP), p.d && h('p', {}, p.d),
    p.t && fichas('tam', x('Tamaño', 'Mida'), p.t.map(([n, e]) => `${n}, ${euros(e)}`), 'radio', [0], ([s]) => { i.t = s; pon(); }),
    p.c && D.carnes.length > 0 && fichas('carne', x('Carne', 'Carn'), D.carnes, 'radio', [0], ([s]) => (i.c = D.carnes[s])),
    D.salsas.length > 0 && p.c && fichas('salsa', x('Salsas', 'Salses'), D.salsas, 'checkbox', [], (s) => (i.s = s.map((k) => D.salsas[k]))),
    p.x?.length && fichas('extra', x('Extras', 'Extres'), p.x.map(([n, e]) => `${n}, +${euros(e)}`), 'checkbox', [], (s) => { i.x = s; pon(); }),
    p.m && fichas('menu', x('¿En menú?', 'En menú?'), [`${x('Con', 'Amb')} ${p.m[0].toLowerCase()}, +${euros(p.m[1])}`], 'checkbox', [], (s) => { i.m = s.length > 0 || undefined; pon(); }),
    h('label', { class: 'campo' }, x('¿Algo que debamos saber?', 'Alguna cosa que hàgim de saber?'), nota),
    h('div', { class: 'botones', style: 'align-items:center;flex-wrap:nowrap' }, cant(1, (n) => { i.q = n; pon(); }), h('button', { type: 'button', class: 'boton boton--tinta', style: 'flex:1', onclick: () => { mete(i); dP.close(); } }, pre)))); pon(); dP.showModal();
}
const tipos = (l: (typeof D.locales)[0]) => ([['mesa', x('Comer allí', 'Menjar allà')], ['recoger', x('Recoger', 'Recollir')], ['domicilio', x('A domicilio', 'A domicili')]] as const).filter(([k]) => l.servicios[k]);
function mensaje() {
  const l = D.locales.find((q) => q.id === localElegido())!, { total, sin, des, c } = cuenta(), tipo = datos.tipo;
  return [`${x('Hola, quiero hacer un pedido en', 'Hola, vull fer una comanda a')} ${D.nombre} ${l.nombre}.`, '', ...items.map((i) => { const u = unidad(i), de = detalle(i); return `${i.q} x ${P.get(i.id)!.n}${de ? ` (${de})` : ''}${u == null ? '' : `: ${euros(u * i.q)}`}`; }), '', c ? `${x('Cupón', 'Cupó')} ${c.codigo}: -${euros(des)}` : null, `Total: ${euros(total)}${sin ? x(' más lo que no tiene precio en la web', ' més el que no té preu al web') : ''}`,
    tipo === 'mesa' ? `${x('Para comer allí', 'Per menjar allà')}${datos.mesa ? `, ${x('mesa', 'taula')} ${datos.mesa}` : ''}` : tipo === 'domicilio' ? `${x('A domicilio', 'A domicili')}: ${datos.dir || x('(dirección)', '(adreça)')}` : x('Para recoger', 'Per recollir'), tipo !== 'mesa' ? `${x('Hora', 'Hora')}: ${datos.hora || x('lo antes posible', 'al més aviat possible')}` : null, datos.nombre ? `${x('Nombre', 'Nom')}: ${datos.nombre}` : null].filter((q) => q !== null).join('\n').replace(/\u00a0/g, ' ');
}
function pintaPedido() {
  const t = x('Tu pedido', 'La teva comanda'), foco = document.activeElement?.getAttribute('data-f');
  if (!items.length) { dC.replaceChildren(h('div', { class: 'greca' }), h('div', { class: 'dlg' }, cab('dlg-pedido-t', t, dC), h('p', {}, x('Todavía no hay nada. Elige en la carta y vuelve.', 'Encara no hi ha res. Tria a la carta i torna.')), h('a', { class: 'boton boton--tinta', href: D.carta, onclick: () => dC.close() }, x('Ver la carta', 'Veure la carta')))); return; }
  if (mesa.n) { datos.tipo = 'mesa'; datos.mesa = mesa.n; }
  const id = localElegido(), l = D.locales.find((q) => q.id === id), T = l ? tipos(l) : [], { total, sin, des, c } = cuenta();
  if (l && !T.some(([k]) => k === datos.tipo)) datos.tipo = T.find(([k]) => k === 'recoger')?.[0] ?? T[0]?.[0] ?? 'recoger';
  const guardaDatos = () => guarda('kh-datos', { nombre: datos.nombre, dir: datos.dir, tipo: datos.tipo });
  const campo = (k: string, et: string, at: Record<string, any> = {}) => h('label', { class: 'campo' }, et, h('input', { type: 'text', 'data-f': k, value: datos[k] ?? '', oninput: (e: Event) => { datos[k] = (e.target as HTMLInputElement).value; guardaDatos(); msj(); }, ...at }));
  const caja = h('p', { class: 'msj', tabindex: '0' }), wa = h('a', { class: 'boton', style: 'width:100%', target: '_blank', rel: 'noopener' }, x('Enviar por WhatsApp', 'Envia per WhatsApp')) as HTMLAnchorElement;
  const msj = () => { if (!l) return; const m = mensaje(); caja.textContent = m; if (l.wa) wa.href = `https://wa.me/${l.wa}?text=${encodeURIComponent(m)}`; };
  const agot = l ? items.filter((i) => { const p = P.get(i.id)!; return p.a?.includes(l.id) || (p.e?.length && !p.e.includes(l.id)); }) : [];
  const e = l && estado(l.h, l.s), sug = D.platos.filter((p) => p.s && !items.some((i) => i.id === p.id) && !(l && p.a?.includes(l.id))).slice(0, 3);
  dC.replaceChildren(h('div', { class: 'greca' }), h('div', { class: 'dlg claro' }, cab('dlg-pedido-t', t, dC),
    h('ul', {}, ...items.map((i, k) => { const u = unidad(i), de = detalle(i); return h('li', { class: 'lin' }, h('div', {}, h('b', {}, P.get(i.id)!.n), de && h('small', {}, de)), h('span', { class: 'precio' }, u == null ? x('En el local', 'Al local') : euros(u * i.q)), cant(i.q, (n) => { if (n < 1) items.splice(k, 1); else i.q = n; salva(); pintaPedido(); }, 0)); })),
    sug.length > 0 && h('section', { class: 'sug' }, h('h3', { class: 'sub' }, x('¿Algo para acompañar?', 'Alguna cosa per acompanyar?')), ...sug.map((p) => h('button', { type: 'button', onclick: () => { mete({ id: p.id, q: 1, ...(p.t && { t: 0 }) }); pintaPedido(); } }, p.f && h('img', { src: p.f, alt: '', width: 64, height: 44, loading: 'lazy' }), h('span', {}, `${x('Añadir', 'Afegeix')} ${p.n.toLowerCase()}`), h('span', { class: 'precio' }, p.t ? euros(p.t[0][1]) : p.p != null && euros(p.p))))),
    D.cupones.length > 0 && h('label', { class: 'campo' }, x('Cupón', 'Cupó'), h('input', { type: 'text', 'data-f': 'cupon', value: cupon, autocomplete: 'off', onchange: (ev: Event) => { cupon = (ev.target as HTMLInputElement).value; pintaPedido(); } }), cupon && h('small', { class: 'nota' }, c ? c.texto : x('Ese cupón no vale ahora o no llega al mínimo.', 'Aquest cupó no val ara o no arriba al mínim.'))),
    des > 0 && h('p', { class: 'total' }, x('Descuento', 'Descompte'), h('span', {}, `-${euros(des)}`)),
    h('p', { class: 'total' }, h('b', {}, 'Total'), h('span', { class: 'precio' }, euros(total))), sin > 0 && h('p', { class: 'nota' }, x('Hay platos sin precio en la web: te lo dicen al confirmar.', 'Hi ha plats sense preu al web: te’l diuen en confirmar.')),
    fichas('loc', x('¿En qué local?', 'A quin local?'), D.locales.map((q) => q.nombre), 'radio', [D.locales.findIndex((q) => q.id === id)], ([s]) => { elige(D.locales[s].id); pintaPedido(); }),
    ...(l ? [h('p', { class: 'nota' }, `${frase(e!, D.lang)}.${e!.tipo === 'cerrado' ? x(' Puedes dejarlo preparado y enviarlo cuando abra.', ' Pots deixar-la preparada i enviar-la quan obri.') : ''}`),
      agot.length > 0 && h('p', { class: 'nota', role: 'alert' }, `${x('Hoy no queda en', 'Avui no en queda a')} ${l.nombre}: ${agot.map((i) => P.get(i.id)!.n).join(', ')}.`),
      fichas('tipo', x('¿Cómo lo quieres?', 'Com la vols?'), T.map(([, n]) => n), 'radio', [T.findIndex(([k]) => k === datos.tipo)], ([s]) => { datos.tipo = T[s][0]; guardaDatos(); pintaPedido(); }),
      datos.tipo === 'mesa' && campo('mesa', x('Número de mesa', 'Número de taula'), { inputmode: 'numeric', maxlength: '3' }), datos.tipo === 'domicilio' && campo('dir', x('Dirección de entrega', 'Adreça de lliurament'), { autocomplete: 'street-address', maxlength: '120' }),
      datos.tipo !== 'mesa' && campo('hora', x('Hora (vacío: lo antes posible)', 'Hora (buit: al més aviat possible)'), { type: 'time' }), campo('nombre', x('Tu nombre', 'El teu nom'), { autocomplete: 'given-name', maxlength: '40' }),
      l.wa ? wa : h('div', { class: 'sug' }, h('p', {}, x('Llama y léenos esto. En un minuto está pedido.', 'Truca i llegeix-nos això. En un minut està demanat.')), caja, h('a', { class: 'boton', href: l.telHref }, `${x('Llamar al', 'Trucar al')} ${l.tel}`)),
      h('button', { type: 'button', class: 'boton boton--hueco', onclick: async () => { try { await navigator.clipboard.writeText(mensaje()); toast(x('Pedido copiado', 'Comanda copiada')); } catch { toast(x('No se ha podido copiar', 'No s’ha pogut copiar')); } } }, x('Copiar el pedido', 'Copia la comanda')), D.nota && h('p', { class: 'nota' }, D.nota)] : [h('p', { class: 'nota' }, x('Elige un local para terminar.', 'Tria un local per acabar.'))]),
    h('button', { type: 'button', class: 'cierra', style: 'justify-self:start', onclick: () => { items = []; salva(); pintaPedido(); } }, x('Vaciar el pedido', 'Buida la comanda'))));
  msj(); if (foco) dC.querySelector<HTMLElement>(`[data-f="${foco}"]`)?.focus();
}
document.addEventListener('click', (e) => { if (document.documentElement.hasAttribute('data-sinpedido')) return; const n = e.target as HTMLElement, a = n.closest<HTMLElement>('[data-plato]'); if (a) abrePlato(a.dataset.plato!); if (n.closest('[data-abre-pedido]')) { pintaPedido(); dC.showModal(); } if (n === dP || n === dC) (n as HTMLDialogElement).close(); });
document.addEventListener('kh-mete', (e) => (e as CustomEvent<It[]>).detail.forEach(mete));
salva();
