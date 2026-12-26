// Prueba la interfaz del panel con la demo (no toca Sanity): npm --prefix studio run prueba, y luego node scripts/prueba-interfaz.mjs [carpeta de capturas]
import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
const URL = 'http://localhost:3344', carpeta = process.argv[2], mal = [], ok = (b, t) => { if (!b) mal.push(t); console.log(b ? 'bien ' : 'MAL  ', t) }
const n = await chromium.launch({ channel: 'chrome' })
const abre = async (width, height) => { const c = await n.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), p = await c.newPage(); p.setDefaultTimeout(6000); p.on('pageerror', (e) => ok(false, `error de página: ${e.message}`)); p.on('console', (m) => m.type() === 'error' && !/Failed to load resource|fallo de prueba|otra versión/.test(m.text()) && ok(false, `consola: ${m.text().slice(0, 300)}`)); await p.goto(URL); await p.waitForSelector('.port', { timeout: 30000 }); return p }
const ir = (p, t) => p.locator('nav button:visible', { hasText: new RegExp(`^${t}$`) }).first().click()
const p = await abre(1280, 850)

// Cada campo del panel existe en el esquema de Sanity y es del mismo tipo
const dif = await p.evaluate(() => {
  const { campos: C, schemaTypes } = window.prueba, T = Object.fromEntries(schemaTypes.map((t) => [t.name, t])), F = []
  const tipo = { linea: ['string', 'url'], dos: ['corto'], dosLargo: ['largo'], numero: ['number'], euros: ['number'], si: ['boolean'], fecha: ['date'], hora: ['string'], foto: ['image'], refLocal: ['reference'], una: ['string'], plato: ['string'], color: ['string'], varias: ['array'], locales: ['array'], lista: ['array'] }
  const busca = (t, k) => k.split('.').reduce((a, x) => { const b = a && (a.fields ? a : T[a.type]); return b?.fields?.find((f) => f.name === x) }, t)
  const mira = (t, L, d) => { for (const c of L) { const f = busca(t, c.k); if (!f) { F.push(`${d}.${c.k} no existe`); continue } if (!tipo[c.tipo].includes(f.type) && !(T[f.type] && tipo[c.tipo].includes(T[f.type].type))) F.push(`${d}.${c.k}: ${c.tipo} / ${f.type}`); const o = f.options?.list?.map((x) => x.value ?? x); if (o && c.ops && c.ops.map(([k]) => k).sort().join() !== [...o].sort().join()) F.push(`${d}.${c.k}: opciones ${o}`); if (c.items) { const de = f.of.find((x) => (x.name ?? x.type) === c._type); if (!de) F.push(`${d}.${c.k}: no hay ${c._type} en ${f.of.map((x) => x.name ?? x.type)}`); else mira(de.fields ? de : T[de.type], c.items, `${d}.${c.k}`) } } }
  const lista = (doc, k, _type, L) => { const f = T[doc].fields.find((x) => x.name === k), de = f?.of.find((x) => (x.name ?? x.type) === _type); if (!de) F.push(`${doc}.${k}: no hay ${_type} en ${f?.of.map((x) => x.name ?? x.type)}`); else mira(de.fields ? de : T[de.type], L, `${doc}.${k}`) }
  mira(T.seccion, C.SECCION, 'seccion'); lista('seccion', 'platos', 'plato', C.PLATO); lista('ofertas', 'lista', 'oferta', C.OFERTA); lista('cupones', 'lista', 'cupon', C.CUPON); mira(T.local, [...C.CONTACTO, ...C.FICHA, ...C.DIRECCION], 'local'); lista('local', 'diasEspeciales', 'diaEspecial', C.ESPECIAL)
  const h = T.local.fields.find((x) => x.name === 'horario'), H = h.fields ? h : T[h.type]; for (const [d] of C.DIAS) { const f = H.fields.find((x) => x.name === d); mira(f.fields ? f : T[f.type], C.DIA, `horario.${d}`) }
  mira(T.aviso, C.AVISO, 'aviso'); mira(T.pedido, C.PEDIDO, 'pedido'); mira(T.textos, ['portadaTexto', 'boton', 'platosTitulo', 'cuantosTitulo', 'cuantosTexto', 'cartaTitulo', 'localesTitulo', 'opinionesTitulo', 'preguntasTitulo', 'pieLema'].map(C.TEXTO), 'textos'); mira(T.fotos, C.PORTADA, 'fotos'); lista('fotos', 'escaparate', 'estrella', C.ESTRELLA); lista('opiniones', 'lista', 'opinion', C.OPINION); lista('preguntas', 'lista', 'pregunta', C.PREGUNTA); mira(T.ajustes, [...C.MARCA, ...C.REDES_, ...C.GOOGLE, ...C.LEGAL], 'ajustes')
  const b = T.ajustes.fields.find((x) => x.name === 'secciones').of[0]; if ((b.name ?? b.type) !== 'bloque') F.push('ajustes.secciones: no es bloque')
  // Lo que hay publicado ahora no puede dar fallos, y no debe quedarse nada del esquema fuera del panel
  for (const d of window.prueba.docs()) { const f = C.revisa(d); if (f) F.push(`${d._id} ya publicado: ${f.texto}`) }
  const E = (t, L, extra) => T[t].fields.map((f) => f.name).filter((k) => !L.some((c) => c.k.split('.')[0] === k) && !extra.includes(k)).forEach((k) => F.push(`${t}.${k} no se puede cambiar desde el panel`))
  E('plato', C.PLATO, []); E('local', [...C.CONTACTO, ...C.FICHA, ...C.DIRECCION], ['identificador', 'horario', 'diasEspeciales']); E('ajustes', [...C.MARCA, ...C.REDES_, ...C.GOOGLE, ...C.LEGAL], ['secciones']); E('pedido', C.PEDIDO, []); E('aviso', C.AVISO, []); E('seccion', C.SECCION, ['platos', 'identificador'])
  return F
})
for (const d of dif) ok(false, d); ok(!dif.length, 'los campos encajan con el esquema')

const enviados = () => p.evaluate(() => JSON.parse(JSON.stringify(window.prueba.enviados))), foto = async (q, t, full) => carpeta && q.screenshot({ path: `${carpeta}/${t}.png`, fullPage: !!full })
const pub = p.locator('.pub'), publicar = async () => { await pub.getByRole('button', { name: 'Publicar', exact: true }).click(); await pub.getByText('Publicado.').waitFor() }
ok(!(await pub.count()), 'sin cambios no sale la franja'); await foto(p, 'pc-inicio')
// Agotado y vuelta atrás
await ir(p, 'Carta'); await foto(p, 'pc-carta'); const b = p.locator('.pt__a').first().getByRole('button').first(), nombre = await p.locator('.pt__t .sub').first().innerText()
await b.click(); ok((await b.innerText()).includes('Agotado'), 'un toque marca agotado'); await b.click(); ok(!(await pub.count()), 'otro toque lo deja como estaba')
await b.click(); await publicar(); let E = await enviados(); ok(E.length === 1 && Object.keys(E[0].patch.set).join() === 'platos' && E[0].patch.set.platos[0].agotado.length === 1, 'publica solo los platos de esa sección')
await b.click(); await publicar(); ok(!(await p.evaluate(() => window.prueba.docs().filter((d) => d._type === 'seccion').sort((a, z) => a.orden - z.orden)[0].platos[0].agotado?.length)), 'vuelve a quedar')
// Precio con coma, precio mal escrito y repaso
await p.locator('.pt__b').first().click(); await foto(p, 'pc-plato'); const pr = p.locator('.hoja').getByLabel('Precio', { exact: true }); await pr.fill('9,x'); await p.locator('.hoja .mal').first().waitFor(); ok(true, 'avisa de un precio mal escrito')
await p.getByRole('button', { name: 'Listo', exact: true }).click(); await pub.getByRole('button', { name: 'Publicar', exact: true }).click(); ok((await pub.innerText()).includes('Precio'), 'no publica un precio mal escrito')
await p.locator('.pt__b').first().click(); await pr.fill('9,5'); await pr.blur(); ok((await pr.inputValue()) === '9,50', 'el precio se escribe con coma'); await p.keyboard.press('Escape'); ok(!(await p.locator('.hoja').count()), 'Escape cierra')
await pub.locator('.pub__n').click(); const rep = await p.locator('.repaso').innerText(); ok(rep.includes(nombre) && rep.includes('9,50'), `el repaso lo explica: ${rep.replace(/\n/g, ' ')}`); await foto(p, 'pc-repaso'); await p.getByRole('button', { name: 'Listo', exact: true }).click()
// Se conserva al recargar; si otro publica entre medias, no se pierde lo suyo
await p.reload(); await pub.waitFor(); ok(true, 'los cambios a medias siguen al recargar')
await p.evaluate(() => { const d = window.prueba.docs().filter((x) => x._type === 'seccion').sort((a, z) => a.orden - z.orden)[0]; d._rev = 'otro'; d.platos[1].agotado = ['cunit'] }); await publicar()
const j = await p.evaluate(() => window.prueba.docs().filter((x) => x._type === 'seccion').sort((a, z) => a.orden - z.orden)[0].platos.slice(0, 2)); ok(j[0].precio === 9.5 && j[1].agotado?.[0] === 'cunit', 'junta los cambios de dos personas')
// Fallos al publicar
await ir(p, 'Carta'); await b.click(); await p.evaluate(() => { window.falla = 401 }); await pub.getByRole('button', { name: 'Publicar', exact: true }).click(); await pub.getByText('caducado').waitFor(); await publicar(); ok(true, 'si falla lo dice y se puede repetir')
// Plato nuevo: exige nombre, se quita con confirmación
await p.getByRole('button', { name: 'Añadir plato' }).first().click(); await p.getByRole('button', { name: 'Listo', exact: true }).click(); await pub.getByRole('button', { name: 'Publicar', exact: true }).click(); ok((await pub.innerText()).includes('Nombre'), 'un plato sin nombre no se publica')
await p.locator('.pt__b', { hasText: 'Sin nombre' }).click(); await p.getByRole('button', { name: 'Quitar de la web' }).click(); await p.getByRole('button', { name: 'Sí, quitar' }).click(); ok(!(await pub.count()), 'quitar el nuevo no deja cambios')
await p.getByRole('searchbox').fill('falafel'); ok((await p.locator('.pt li').count()) > 0 && (await p.locator('.pt li').count()) < 15, 'el buscador filtra'); await p.getByRole('searchbox').fill('')
// Ofertas, cupones, horario y festivos
await ir(p, 'Ofertas'); await foto(p, 'pc-ofertas'); await p.getByRole('button', { name: 'Añadir cupón' }).click(); await p.locator('.hoja').getByLabel('Código').fill('PRUEBA10'); await p.locator('.hoja').getByLabel('Castellano').fill('10 % menos'); await p.locator('.hoja').getByLabel('Cuánto').fill('10'); await p.getByRole('button', { name: 'Listo', exact: true }).click(); await publicar(); E = await enviados(); const cu = E.at(-1).patch.set.lista.at(-1); ok(cu.codigo === 'PRUEBA10' && cu.valor === 10 && cu.texto._type === 'corto', 'cupón nuevo')
await ir(p, 'Locales'); await foto(p, 'pc-locales'); await p.getByRole('button', { name: /^Horario/ }).first().click(); await foto(p, 'pc-horario'); await p.locator('.hoja').getByText('Cerrado todo el día').click(); await p.getByRole('button', { name: 'Listo', exact: true }).click(); await publicar(); E = await enviados(); ok(E.at(-1).patch.set.horario.lunes.cerrado === true && E.at(-1).patch.set.horario.martes, 'cerrar los lunes')
await p.getByRole('button', { name: /^Cerrar un día/ }).first().click(); await p.getByRole('button', { name: 'Añadir día' }).click(); await p.locator('.hoja').getByLabel('Día', { exact: true }).first().fill('2030-01-01'); await p.getByRole('button', { name: /Ponerlo también/ }).click(); await p.getByRole('button', { name: 'Listo', exact: true }).click(); await publicar(); ok((await p.evaluate(() => window.prueba.docs().filter((d) => d._type === 'local' && d.diasEspeciales?.some((x) => x.desde === '2030-01-01')).length)) === 2, 'festivo en los dos locales')
// La web por bloques
await ir(p, 'La web'); await foto(p, 'pc-web'); const orden = () => p.locator('.bloque').evaluateAll((l) => l.map((x) => x.getAttribute('aria-label')).join()), o1 = await orden(); await p.locator('.bloque__m').first().getByRole('button', { name: 'Bajar' }).click(); ok((await orden()) !== o1, 'los bloques se mueven'); await p.locator('.bloque__m').first().getByRole('button', { name: 'Esconder' }).click(); await p.getByRole('button', { name: /^Enseñar/ }).click(); await publicar(); ok(true, 'esconder y enseñar bloques')
await p.getByRole('button', { name: /^Nombre y colores/ }).click(); await p.locator('.hoja').getByLabel('Rótulo', { exact: true }).fill('#113355'); ok((await p.locator('.kh').evaluate((k) => getComputedStyle(k).getPropertyValue('--negro').trim())) === '#113355', 'el color se ve al momento'); await p.getByRole('button', { name: 'Listo', exact: true }).click(); await pub.locator('.pub__n').click(); await p.locator('.repaso .cierra').click(); ok(!(await pub.count()), 'deshacer deja todo como estaba')

// Accesibilidad
const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const axe = async (q, t) => { await q.evaluate(AXE); const v = await q.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] })).violations.map((x) => `${x.id}: ${x.nodes.slice(0, 2).map((y) => y.target + ' ' + (y.any[0]?.message ?? '')).join(' | ')}`)); ok(!v.length, `accesible: ${t} ${v.join('; ')}`) }
{ const q = await abre(1280, 850); for (const t of ['Inicio', 'Carta', 'Ofertas', 'Locales', 'La web']) { await ir(q, t); await axe(q, t) } await ir(q, 'Carta'); await q.locator('.pt__b').nth(1).click(); await q.waitForLoadState('networkidle'); await axe(q, 'plato'); await foto(q, 'pc-plato2') }

// Móvil: nada se sale de ancho ni hay botones pequeños
for (const w of [360, 390]) { const m = await abre(w, 780); for (const t of ['Inicio', 'Carta', 'Ofertas', 'Locales', 'La web']) { await ir(m, t); await m.waitForTimeout(250); const r = await m.evaluate(() => { const k = document.querySelector('.kh__todo'); return { ancho: k.scrollWidth - k.clientWidth, peq: [...document.querySelectorAll('.kh button')].filter((x) => { const c = x.getBoundingClientRect(); return c.width && c.height < 40 }).map((x) => x.innerText).slice(0, 4) } }); ok(r.ancho <= 0, `${w} ${t}: sin desbordar (${r.ancho})`); ok(!r.peq.length, `${w} ${t}: botones cómodos ${r.peq}`); if (w === 390) await foto(m, `m-${t.replace(' ', '')}`) } if (w === 390) { await ir(m, 'Carta'); await m.locator('.pt__a button').first().click(); await foto(m, 'm-franja'); await m.locator('.pt__b').first().click(); await m.waitForTimeout(300); await foto(m, 'm-plato') } }
await n.close(); console.log(mal.length ? `\n${mal.length} fallos` : '\nTodo bien'); process.exit(mal.length ? 1 : 0)
