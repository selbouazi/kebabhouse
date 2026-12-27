// Foto fija del pincho 3D, para mientras carga y para quien no quiere movimiento. Uso, con la web en marcha: node herramientas/poster.mjs
import { chromium } from 'playwright'; import sharp from 'sharp'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width: 1440, height: 1064 }, deviceScaleFactor: 1.5 })
await p.goto('http://localhost:4391/'); await p.waitForSelector('[data-3d]'); await p.waitForTimeout(2600); await p.addStyleTag({ content: '*{background:transparent!important;border-color:transparent!important}astro-dev-toolbar,header,.barra,[data-fijo]>:not(canvas){visibility:hidden!important;opacity:0!important}' }); await p.waitForTimeout(500)
const c = await p.locator('[data-fijo]').boundingBox(), w = c.height * .6, f = await p.screenshot({ omitBackground: true, clip: { x: 720 - w / 2, y: c.y, width: w, height: c.height } })
for (const [s, a] of [['', 840], ['-m', 620]]) console.log(s, (await sharp(f).resize(a, Math.round(a / .6)).webp({ quality: 76, alphaQuality: 70 }).toFile(`public/3d/pincho${s}.webp`)).size); await b.close()
