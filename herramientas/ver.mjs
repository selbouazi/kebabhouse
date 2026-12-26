// Capturas de la portada a distintas alturas. Uso: node herramientas/ver.mjs carpeta [web]
import { chromium } from 'playwright'; import sharp from 'sharp'
const [, , S, web = 'http://localhost:4391/'] = process.argv, b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu'] })
await Promise.all([['pc', 1440, 900, [0, .2, .45, .7, 1]], ['m', 390, 844, [0, .2, .45, .7, 1]]].map(async ([n, w, h, ps]) => {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: n === 'm', isMobile: n === 'm' })).newPage(); p.on('console', (m) => ['error', 'warning'].includes(m.type()) && console.log(n, m.text().slice(0, 300))); p.on('pageerror', (e) => console.log(n, 'FALLO', e.message))
  await p.goto(web); await p.waitForSelector('[data-3d]', { timeout: 20000 }).catch(() => console.log(n, 'sin 3D')); await p.waitForTimeout(2600)
  const f = []; for (const q of ps) { await p.evaluate((q) => { const s = document.querySelector('[data-port]'); scrollTo(0, (s.offsetHeight - s.querySelector('[data-fijo]').offsetHeight) * q) }, q); await p.waitForTimeout(1300); f.push(await p.screenshot()) }
  const W = n === 'pc' ? 960 : 300, H = Math.round(W * h / w), c = n === 'pc' ? 2 : 5
  await sharp({ create: { width: W * c, height: H * Math.ceil(f.length / c), channels: 3, background: '#888' } }).composite(await Promise.all(f.map(async (x, i) => ({ input: await sharp(x).resize(W, H).toBuffer(), left: (i % c) * W, top: Math.floor(i / c) * H })))).png().toFile(`${S}/ver-${n}.png`)
})); await b.close()
