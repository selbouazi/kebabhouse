// Capturas de una página por pantallas. Uso: node scripts/capturas.mjs <base> <carpeta> <noche|dia> /ruta/ …
import { chromium } from 'playwright'; import fs from 'node:fs';
const [, , base, dir, hora, ...rutas] = process.argv; fs.mkdirSync(dir, { recursive: true });
let b; try { b = await chromium.launch({ channel: 'chrome' }); } catch { b = await chromium.launch(); }
await Promise.all(rutas.flatMap((r) => [[1440, 900], [390, 844]].map(async ([w, h]) => {
  const c = await b.newContext({ viewport: { width: w, height: h }, isMobile: w < 500, hasTouch: w < 500 }), p = await c.newPage(); const err = []; p.on('pageerror', (e) => err.push(String(e))); p.on('console', (m) => m.type() === 'error' && err.push(m.text()));
  await p.clock.install({ time: new Date(hora === 'noche' ? '2026-12-28T21:30:00+01:00' : '2026-12-28T13:30:00+01:00') }); await p.goto(base + r, { waitUntil: 'networkidle' }); await p.clock.runFor(1500); await p.waitForTimeout(700);
  const alto = await p.evaluate(() => document.documentElement.scrollHeight), n = r.replace(/\W+/g, '_') + w + hora; let y = 0, i = 0; for (; y < alto && i < 14; y += h - 80, i++) { await p.evaluate((t) => scrollTo({ top: t, behavior: 'instant' }), y); await p.waitForTimeout(350); await p.screenshot({ path: `${dir}/${n}_${String(i).padStart(2, '0')}.png` }); }
  const d = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); console.log(r, w, 'alto', alto, d > 0 ? `DESBORDA ${d}` : 'sin desborde', err.join(' | ')); await c.close();
}))); await b.close();
