// Prepara las fotos de originales/ para la web: fotos en dos tamaños, platos recortados y una miniatura por plato de la carta.
// Uso: npm run imagenes
import sharp from 'sharp';
import fs from 'node:fs';
const O = 'originales/', F = 'public/img/', C = 'public/img/carta/';
fs.mkdirSync(C, { recursive: true });
const medidas = {};
const guarda = async (id, img, anchos, q = 74) => { const b = await img.png().toBuffer(), m = await sharp(b).metadata(); for (const w of anchos) await sharp(b).resize({ width: Math.min(w, m.width), withoutEnlargement: true }).webp({ quality: q }).toFile(`${F}${id}${w === anchos[0] ? '' : '-m'}.webp`); const g = await sharp(`${F}${id}.webp`).metadata(); medidas[id] = { src: `/img/${id}.webp`, peq: `/img/${id}-m.webp`, w: g.width, h: g.height }; };
const trozo = (f, x, y, w, h) => sharp(O + f).rotate().extract({ left: Math.round(x), top: Math.round(y), width: Math.floor(w - 1), height: Math.floor(h - 1) });
// Fotos (nombre, archivo, recorte en tanto por uno)
const FOTOS = [
  ['fachada-dia', 'v-fachada-dia.jpg', 0, .17, 1, .52], ['fachada-noche', 'v-fachada-noche.jpg', 0, .17, 1, .52],
  ['interior', 'v-interior.jpg', .16, 0, .84, .62], ['cunit', 'c-fachada.jpg', .12, .2, .84, .7], ['barra', 'c-barra.jpg', 0, .4, 1, .6],
  ['taco', 'c-taco-cerca.jpg', 0, 0, 1, 1], ['taco-tabla', 'c-taco-tabla.jpg', 0, .15, 1, .85], ['tacos-dos', 'c-tacos-dos.jpg', 0, 0, 1, 1],
  ['durum-gratinado', 'v-gratinado-patatas.jpg', 0, 0, 1, 1], ['durum', 'c-durum-patatas.jpg', 0, 0, 1, 1], ['plato-salsa', 'c-plato-salsa.jpg', 0, .1, 1, .75],
];
for (const [id, f, x, y, w, h] of FOTOS) { const m = await sharp(O + f).rotate().toBuffer({ resolveWithObject: true }).then((r) => r.info); await guarda(id, trozo(f, x * m.width, y * m.height, w * m.width, h * m.height), [1500, 760]); }
// Platos recortados por su borde: puntos del contorno en píxeles del original, unidos con una curva
const curva = (p) => { const n = p.length, q = (i) => p[(i + n) % n]; return `M${p[0]}` + p.map((_, i) => { const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)]; return `C${b[0] + (c[0] - a[0]) / 6},${b[1] + (c[1] - a[1]) / 6} ${c[0] - (d[0] - b[0]) / 6},${c[1] - (d[1] - b[1]) / 6} ${c}`; }).join('') + 'Z'; };
const PLATOS = {
  'plato-kebab': ['v-plato-kebab.jpg', [[861,865],[1408,827],[1853,983],[2092,1400],[2195,1858],[2113,2222],[1812,2531],[1374,2760],[929,2774],[468,2552],[194,2274],[98,1893],[163,1511],[375,1164]]],
  'plato-gratinado': ['v-plato-gratinado.jpg', [[950,486],[1276,547],[1587,718],[1866,992],[2053,1314],[2152,1636],[2140,1925],[1990,2151],[1711,2267],[1400,2257],[1089,2157],[810,1983],[592,1732],[421,1394],[319,1056],[328,766],[484,589],[686,509]]],
  cazuela: ['v-cazuela.jpg', [[1317,1014],[1268,1245],[1128,1441],[919,1572],[672,1618],[425,1572],[216,1441],[76,1245],[27,1014],[76,783],[216,587],[425,456],[672,410],[919,456],[1128,587],[1268,783]]],
};
for (const [id, [f, puntos]] of Object.entries(PLATOS)) {
  const { data, info } = await sharp(O + f).rotate().toBuffer({ resolveWithObject: true });
  const mas = Buffer.from(`<svg width="${info.width}" height="${info.height}"><path d="${curva(puntos)}" fill="#fff"/></svg>`);
  const r = await sharp(data).ensureAlpha().composite([{ input: mas, blend: 'dest-in' }]).png().toBuffer();
  await guarda(id, sharp(await sharp(r).trim({ threshold: 1 }).png().toBuffer()), [1000, 560], 80);
}
// Miniaturas de sus dos cartas impresas. Coordenadas en píxeles del original: [x1, y1, x2, y2]
const V = (a, b, c, d, dos) => [(a + 98) * 1.831, (c + (dos ? 786 : 164)) * 1.831, (b + 98) * 1.831, (d + (dos ? 786 : 164)) * 1.831], K = (a, b, c, d) => [a * 2.93, c * 2.93, Math.min(b * 2.93, 2999), d * 2.93];
const CARTA = {
  'v-carta-entrantes.jpg': { nuggets: V(140, 310, 185, 285), alitas: V(380, 620, 182, 287), calamares: V(680, 880, 168, 282), popcorn: V(125, 380, 395, 498), samosas: V(415, 635, 382, 500), primavera: V(685, 912, 378, 492), 'finger-queso': V(112, 325, 602, 714), 'finger-pollo': V(425, 625, 600, 706), pakora: V(722, 912, 582, 718), deluxe: V(95, 315, 174, 294, 1), gratinadas: V(312, 492, 186, 312, 1), fritas: V(508, 698, 202, 306, 1), bravas: V(730, 932, 170, 296, 1), falafel: V(95, 318, 458, 614, 1), 'kebab-box': V(315, 488, 454, 626, 1), 'box-especial': V(512, 722, 430, 638, 1), boquerones: V(765, 935, 452, 622, 1) },
  'c-carta.jpg': { 'p-kebab': K(108, 233, 112, 181), 'p-xxl': K(358, 492, 113, 183), 'p-patatas-carne': K(135, 275, 238, 333), 'p-pechuga': K(404, 500, 240, 326), 'p-popcorn': K(92, 170, 385, 433), 'p-finger': K(257, 322, 380, 444), 'p-samosas': K(405, 504, 382, 444), 'p-seekh': K(84, 168, 485, 531), 'p-alitas': K(240, 326, 487, 533), 'p-nuggets': K(415, 506, 488, 532), 'p-tikka': K(96, 166, 578, 622), 'p-primavera': K(242, 342, 566, 624), 'p-calamares': K(408, 505, 573, 623), 'doner-falafel': K(625, 692, 470, 512), 'durum-falafel': K(786, 850, 466, 518), 'p-falafel': K(942, 1023, 467, 521), 'p-pakora': K(598, 686, 566, 627), pizza: K(626, 693, 34, 73) },
};
for (const [f, l] of Object.entries(CARTA)) for (const [id, [x1, y1, x2, y2]] of Object.entries(l)) {
  // El fondo de la carta impresa no es negro puro: se baja para que se funda con la tarjeta
  const b = await trozo(f, x1, y1, x2 - x1, y2 - y1).linear(1.18, -34).png().toBuffer();
  await sharp(b).resize(420, 300, { fit: 'contain', background: '#000' }).webp({ quality: 76 }).toFile(`${C}${id}.webp`);
}
const MINI = { taco: ['c-taco-tabla.jpg', .12, .1, .72, .86], 'taco-dos': ['c-tacos-dos.jpg', .08, .2, .84, .8], durum: ['c-durum-patatas.jpg', 0, 0, .8, 1], 'durum-gratinado': ['v-gratinado-patatas.jpg', .1, .02, .8, .47], gratinado: ['v-plato-gratinado.jpg', .1, .1, .88, .7], plato: ['c-plato-salsa.jpg', .08, .2, .9, .62] };
for (const [id, [f, x, y, w, h]] of Object.entries(MINI)) { const m = await sharp(O + f).rotate().toBuffer({ resolveWithObject: true }).then((r) => r.info); await trozo(f, x * m.width, y * m.height, w * m.width, h * m.height).resize(420, 300, { fit: 'cover' }).webp({ quality: 74 }).toFile(`${C}f-${id}.webp`); }
fs.writeFileSync('src/data/medidas.json', JSON.stringify(medidas, null, 1) + '\n');
console.log(Object.keys(medidas).length, 'fotos y', fs.readdirSync(C).length, 'miniaturas');
