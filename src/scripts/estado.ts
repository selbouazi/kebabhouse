import { D, elige, localElegido, x } from './datos'; import { estado, frase } from '../lib/horario';
function pinta() {
  for (const l of D.locales) { const e = estado(l.h, l.s), t = frase(e, D.lang); document.querySelectorAll<HTMLElement>(`[data-estado="${l.id}"]`).forEach((n) => { n.textContent = t; n.dataset.tipo = e.tipo; }); }
}
function local() {
  const id = localElegido(), l = D.locales.find((q) => q.id === id) ?? D.locales[0];
  document.querySelectorAll<HTMLElement>('[data-elige]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.elige === id)));
  document.querySelectorAll<HTMLAnchorElement>('[data-llama]').forEach((a) => { a.href = l.telHref; });
  document.documentElement.dataset.local = id; // La carta tacha lo agotado en el local elegido
  document.querySelectorAll<HTMLElement>('[data-agotado]').forEach((n) => { const a = (n.dataset.agotado ?? '').split(' ').filter(Boolean), e = (n.dataset.solo ?? '').split(' ').filter(Boolean), no = id ? a.includes(id) || (e.length > 0 && !e.includes(id)) : a.length >= D.locales.length; n.toggleAttribute('data-no', no); n.querySelectorAll<HTMLButtonElement>('button').forEach((b) => (b.disabled = no)); });
}
pinta(); local(); setInterval(pinta, 30000); document.addEventListener('kh-local', local);
document.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLElement>('[data-elige]'); if (b) elige(b.dataset.elige!); });
// ¿Cuál me pilla más cerca? La posición se usa aquí mismo y no sale del móvil.
document.querySelectorAll<HTMLButtonElement>('[data-cerca]').forEach((b) => b.addEventListener('click', () => {
  const s = document.querySelector<HTMLElement>('[data-cerca-res]')!; s.textContent = x('Buscando dónde estás…', 'Buscant on ets…');
  if (!navigator.geolocation) { s.textContent = x('Tu navegador no da la posición. Elige el local a mano.', 'El teu navegador no dona la posició. Tria el local a mà.'); return; }
  navigator.geolocation.getCurrentPosition(({ coords: c }) => {
    const r = Math.PI / 180, km = (l: { lat: number; lng: number }) => 12742 * Math.asin(Math.sqrt(Math.sin(((l.lat - c.latitude) * r) / 2) ** 2 + Math.cos(c.latitude * r) * Math.cos(l.lat * r) * Math.sin(((l.lng - c.longitude) * r) / 2) ** 2));
    const l = [...D.locales].sort((a, z) => km(a) - km(z))[0], n = km(l); elige(l.id);
    s.textContent = x(`${l.nombre}, a ${n.toLocaleString('es-ES', { maximumFractionDigits: 1 })} km en línea recta. Lo dejamos elegido para tu pedido.`, `${l.nombre}, a ${n.toLocaleString('es-ES', { maximumFractionDigits: 1 })} km en línia recta. El deixem triat per a la comanda.`);
  }, () => { s.textContent = x('No hemos podido ver dónde estás. Elige el local a mano.', 'No hem pogut veure on ets. Tria el local a mà.'); }, { timeout: 8000, maximumAge: 300000 });
}));
// Agotados al momento: se preguntan al panel sin esperar a que la web se vuelva a compilar
if (D.sanity?.id && document.querySelector('[data-agotado]')) {
  const q = encodeURIComponent('*[_type=="seccion"].platos[count(agotado)>0]{"id":_key,"a":agotado}');
  fetch(`https://${D.sanity.id}.apicdn.sanity.io/v2025-02-19/data/query/${D.sanity.dataset}?query=${q}`).then((r) => r.json()).then(({ result }) => { if (!Array.isArray(result)) return; const m = new Map(result.flat().map((p: any) => [p.id, (p.a ?? []).join(' ')])); document.querySelectorAll<HTMLElement>('[data-agotado]').forEach((n) => { n.dataset.agotado = m.get(n.dataset.id) ?? ''; }); D.platos.forEach((p) => { p.a = (m.get(p.id) ?? '').split(' ').filter(Boolean); }); local(); }).catch(() => {});
}
