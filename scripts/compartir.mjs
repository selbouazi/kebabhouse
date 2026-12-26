// Imagen que sale al compartir la web (1200 × 630), hecha con la propia portada. Uso: node scripts/compartir.mjs <base>
import { chromium } from 'playwright'; import sharp from 'sharp';
const b = await chromium.launch({ channel: 'chrome' }), p = await b.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' }); await p.goto(process.argv[2], { waitUntil: 'networkidle' });
await p.addStyleTag({ content: '.cab,.anuncio,.port__vent,.port__info .boton{display:none!important}.port__casa{height:630px!important;min-height:0!important;padding-top:44px!important}.port__rot{font-size:178px!important}.port__txt{font-size:34px!important}.port__info{padding-bottom:36px!important}.port__plato{width:480px!important;margin-top:-50px!important}' });
await p.evaluate(() => document.documentElement.setAttribute('data-noche', '')); await p.waitForTimeout(400); await sharp(await p.screenshot()).jpeg({ quality: 82, mozjpeg: true }).toFile('public/compartir.jpg'); await b.close();
