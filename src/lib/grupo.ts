// Qué ofertas cubren a N personas por menos dinero. Las piezas sueltas solo entran si las ofertas no llegan.
export type Pieza = { id: string; n: string; que: string; precio: number; raciones: number; suelta?: boolean };
export function reparto(piezas: Pieza[], n: number): { pieza: Pieza; veces: number }[] {
  const coste = (p: Pieza) => p.precio + (p.suelta ? 1000 : 0), mejor: ({ c: number; p?: Pieza; de: number } | null)[] = [{ c: 0, de: 0 }];
  for (let i = 1; i <= n; i++) { mejor[i] = null; for (const p of piezas) { const de = Math.max(0, i - p.raciones), a = mejor[de]; if (!a) continue; const c = a.c + coste(p) + (i < p.raciones ? 0.001 : 0); if (!mejor[i] || c < mejor[i]!.c) mejor[i] = { c, p, de }; } }
  const v = new Map<Pieza, number>(); let i = n; while (i > 0 && mejor[i]?.p) { const m = mejor[i]!; v.set(m.p!, (v.get(m.p!) ?? 0) + 1); i = m.de; }
  return [...v].map(([pieza, veces]) => ({ pieza, veces })).sort((a, b) => b.pieza.raciones - a.pieza.raciones);
}
