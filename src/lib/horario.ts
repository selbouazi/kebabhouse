// Estado de un local en hora de Madrid. Entiende cierres pasada la medianoche y días especiales.
export type Tramos = [string, string][][];
export type Especial = [string, string, string, string?, string?];
export const ahora = (d = new Date()) => { const o: Record<string, string> = {}; new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short' }).formatToParts(d).forEach((q) => (o[q.type] = q.value)); return { iso: `${o.year}-${o.month}-${o.day}`, d: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(o.weekday), m: +o.hour * 60 + +o.minute }; };
const M = (h: string) => +h.slice(0, 2) * 60 + +h.slice(3);
export type Estado = { tipo: 'abierto' | 'cerrado' | 'llama'; hasta?: string; faltan?: number; abre?: string; en?: number; dia?: number };
export function estado(h: Tramos, s: Especial[] = [], fecha = new Date()): Estado {
  const en = (k: number) => { const p = ahora(new Date(+fecha + k * 864e5)), e = s.find((x) => p.iso >= x[0] && p.iso <= x[1]); return { d: p.d, llama: e?.[2] === 'llama', t: (!e || e[2] === 'llama' ? h[p.d] : e[2] === 'horario' && e[3] && e[4] ? [[e[3], e[4]]] : []) as [string, string][] }; };
  const { m } = ahora(fecha), fin = ([a, b]: [string, string]) => (M(b) <= M(a) ? M(b) + 1440 : M(b)), hoy = en(0);
  for (const x of en(-1).t) if (fin(x) - 1440 > m) return { tipo: 'abierto', hasta: x[1], faltan: fin(x) - 1440 - m };
  if (hoy.llama) return { tipo: 'llama' };
  for (const x of hoy.t) if (m >= M(x[0]) && m < fin(x)) return { tipo: 'abierto', hasta: x[1], faltan: fin(x) - m };
  for (let k = 0; k < 15; k++) { const q = en(k); if (k && q.llama) continue; for (const x of q.t) if (k || M(x[0]) > m) return { tipo: 'cerrado', abre: x[0], en: k, dia: q.d }; }
  return { tipo: 'cerrado' };
}
export function frase(e: Estado, lang: 'es' | 'ca') {
  const es = lang === 'es', H = (h = '') => h.replace(/^0/, '').replace(/:00$/, '');
  if (e.tipo === 'llama') return es ? 'Hoy es festivo, llama antes' : 'Avui és festiu, truca abans';
  if (e.tipo === 'abierto') return e.faltan! <= 45 ? (es ? `Cierra en ${e.faltan} min` : `Tanca en ${e.faltan} min`) : e.hasta === '24:00' ? (es ? 'Abierto hasta medianoche' : 'Obert fins a mitjanit') : es ? `Abierto hasta las ${H(e.hasta)}` : `Obert fins a les ${H(e.hasta)}`;
  if (!e.abre) return es ? 'Cerrado' : 'Tancat';
  const D = es ? ['el lunes', 'el martes', 'el miércoles', 'el jueves', 'el viernes', 'el sábado', 'el domingo'] : ['dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte', 'diumenge'];
  return `${es ? 'Abre' : 'Obre'} ${e.en === 0 ? (es ? 'hoy' : 'avui') : e.en === 1 ? (es ? 'mañana' : 'demà') : D[e.dia!]} ${es ? 'a las' : 'a les'} ${H(e.abre)}`;
}
