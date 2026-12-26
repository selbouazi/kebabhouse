import type { Tramos, Especial } from '../lib/horario';
export type L = { id: string; nombre: string; tel: string; telHref: string; wa: string; h: Tramos; s: Especial[]; lat: number; lng: number; servicios: { mesa?: boolean; recoger?: boolean; domicilio?: boolean } };
export type PC = { id: string; n: string; d?: string; p: number | null; t?: [string, number][]; m?: [string, number]; x?: [string, number][]; c?: boolean; f?: string; s?: boolean; a?: string[]; e?: string[] };
export type Cupon = { codigo: string; texto: string; tipo: 'porcentaje' | 'euros'; valor: number; minimo?: number; desde?: string; hasta?: string };
export const D = JSON.parse(document.getElementById('kh')!.textContent!) as { lang: 'es' | 'ca'; nombre: string; sanity?: { id: string; dataset: string }; nota: string; carnes: string[]; salsas: string[]; locales: L[]; cupones: Cupon[]; platos: PC[]; carta: string };
export const x = (a: string, b: string) => (D.lang === 'es' ? a : b);
export const euros = (n: number) => n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '\u00a0€';
export const lee = <T,>(k: string, v: T): T => { try { return JSON.parse(localStorage.getItem(k)!) ?? v; } catch { return v; } };
export const guarda = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* navegación privada */ } };
const q = new URLSearchParams(location.search);
const valido = (id?: string | null) => (D.locales.some((l) => l.id === id) ? id! : '');
if (valido(q.get('local'))) guarda('kh-local', q.get('local'));
export const mesa = { n: valido(q.get('local')) && /^\d{1,3}$/.test(q.get('mesa') ?? '') ? q.get('mesa')! : '' };
export const localElegido = () => valido(lee('kh-local', ''));
export const elige = (id: string) => { guarda('kh-local', id); document.dispatchEvent(new CustomEvent('kh-local')); };
/** Crea nodos sin tocar innerHTML: lo que viene del panel siempre entra como texto. */
export function h(tag: string, at: Record<string, any> = {}, ...hijos: (Node | string | false | null | undefined)[]) { const e = document.createElement(tag); for (const [k, v] of Object.entries(at)) { if (v === undefined || v === false || v === null) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string') (e as any)[k] = v; else e.setAttribute(k, v === true ? '' : v); } e.append(...(hijos.filter((q) => q !== false && q != null) as (Node | string)[])); return e; }
