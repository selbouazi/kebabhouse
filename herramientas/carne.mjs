// Pasa a WebP lo que fabrica carne.py y lo deja en public/3d
import sharp from 'sharp'; import fs from 'node:fs'
const d = process.argv[2], raw = { raw: { width: 3072, height: 2048, channels: 3 } }
for (const [n, q] of [['color', 74], ['normal', 58], ['orm', 58]]) for (const [s, w] of n === 'orm' ? [['', 1024]] : [['', 2048], ['-m', 1024]]) await sharp(fs.readFileSync(`${d}/${n}.raw`), raw).resize(w, w, { fit: 'fill' }).webp({ quality: q, smartSubsample: n !== 'orm' }).toFile(`public/3d/${n}${s}.webp`)
fs.copyFileSync(`${d}/relieve.bin`, 'public/3d/relieve.bin'); for (const f of fs.readdirSync('public/3d')) console.log(f, Math.round(fs.statSync('public/3d/' + f).size / 1024) + ' KB')
