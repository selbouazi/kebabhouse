// Imagen que sale al compartir la web (1200 × 630), hecha con la propia portada 3D. Uso, con la web en marcha: node scripts/compartir.mjs <base>
import { chromium } from 'playwright'; import sharp from 'sharp'
const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11'] }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 }); await p.goto(process.argv[2]); await p.waitForSelector('[data-3d]')
await p.addStyleTag({ content: ':root{--cab:0px!important}header,.barra,.port__pie,astro-dev-toolbar{display:none!important}.port__fijo{height:630px!important}' }); await p.waitForTimeout(3000)
await sharp(await p.screenshot()).resize(1200).jpeg({ quality: 86, mozjpeg: true }).toFile('public/compartir.jpg'); await b.close()
