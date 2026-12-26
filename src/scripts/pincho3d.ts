// El pincho 3D de la portada. Gira solo, se arrastra, y al bajar suelta lonchas que caen sobre el plato. Se carga aparte, cuando la página ya se ve.
import { ACESFilmicToneMapping, AdditiveBlending, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DoubleSide, Group, InstancedMesh, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, Object3D, PMREMGenerator, PerspectiveCamera, Points, PointsMaterial, RepeatWrapping, Scene, SRGBColorSpace, ImageBitmapLoader, Texture, Vector2, Vector3, WebGLRenderer, PointLight } from 'three';

const suave = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mez = (a: number, b: number, t: number) => a + (b - a) * t;
let s0 = 5; const az = () => (s0 = (s0 * 16807) % 2147483647) / 2147483647;

export async function pincho(sec: HTMLElement, lienzo: HTMLCanvasElement, plato: HTMLElement) {
  const movil = matchMedia('(max-width: 63.99rem)'), chico = movil.matches ? '-m' : '', lector = new ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' }), carga = { loadAsync: async (u: string) => { const t = new Texture(await lector.loadAsync(u)); t.flipY = false; t.generateMipmaps = true; t.needsUpdate = true; return t; } }, respira = () => new Promise((q) => setTimeout(q)); // las fotos se abren fuera del hilo principal
  const r = new WebGLRenderer({ canvas: lienzo, alpha: true, antialias: true, powerPreference: 'high-performance' }); r.toneMapping = ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
  const [color, normal, orm, rel] = await Promise.all([carga.loadAsync(`/3d/color${chico}.webp`), carga.loadAsync(`/3d/normal${chico}.webp`), carga.loadAsync('/3d/orm.webp'), fetch('/3d/relieve.bin').then((q) => q.arrayBuffer()).then((b) => new Uint8Array(b))]);
  for (const t of [color, normal, orm] as Texture[]) { t.wrapS = RepeatWrapping; t.anisotropy = 8; } color.colorSpace = SRGBColorSpace;
  const e = new Scene(), cam = new PerspectiveCamera(24, 1, .1, 60), todo = new Group(), gira = new Group(); e.add(todo); todo.add(gira);

  // Luz: la brasa a la derecha, una ventana suave a la izquierda
  { const f = new Scene(), pon = (c: string, k: number, x: number, y: number, z: number, w: number, h: number, d: number) => { const m = new Mesh(new BoxGeometry(w, h, d), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k) })); m.position.set(x, y, z); f.add(m); };
    f.background = new Color('#120a07'); pon('#ff8a48', 8, 6, 0, -1.5, .3, 8, 3); pon('#ff9d4a', 5, 5, -1, 5, .3, 6, 1.2); pon('#fff0da', 5, -5, 3, 5, 3, 5, .3); pon('#ffe2bd', 1.6, 0, 7, 0, 6, .3, 6); pon('#ff7a30', 2.5, -6, -1, -4, .3, 6, 2); const p = new PMREMGenerator(r); e.environment = p.fromScene(f, .02).texture; e.environmentIntensity = .8; }
  const sol = new DirectionalLight('#fff1dc', 2.1); sol.position.set(-3, 3.2, 5); const brasa = new PointLight('#ff7a34', 22, 0, 2); brasa.position.set(2.6, -.2, -.6); const roce = new PointLight('#ffb27a', 5, 0, 2); roce.position.set(2.4, .3, 2); e.add(sol, brasa, roce);

  await respira();
  // Carne: una columna con el relieve de verdad y los detalles en la textura
  const NX = 192, NY = 256, pos: number[] = [], uv: number[] = [], idx: number[] = [], radio = (i: number, j: number) => .2 + (rel[j * NX + (i % NX)] / 255) * .7;
  const anillo = (j: number, y: number, k: number, v: number) => { for (let i = 0; i <= NX; i++) { const a = (i / NX) * Math.PI * 2, R = radio(i, j) * k; pos.push(Math.sin(a) * R, y, Math.cos(a) * R); uv.push(i / NX, v); } };
  anillo(0, 1.5, .02, .985); anillo(0, 1.51, .6, .985); for (let j = 0; j < NY; j++) anillo(j, 1.5 - (j / (NY - 1)) * 3, 1, 1 - j / (NY - 1)); anillo(NY - 1, -1.5, .5, .01);
  for (let j = 0; j < NY + 2; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new MeshPhysicalMaterial({ map: color, normalMap: normal, roughnessMap: orm, aoMap: orm, roughness: 1, metalness: 0, clearcoat: .35, clearcoatRoughness: .38, sheen: .12, sheenColor: new Color('#ff7a2a'), sheenRoughness: .6 }); mat.normalScale.set(.95, .95); mat.color.setRGB(.86, 1, 1.12); const carne = new Mesh(g, mat); gira.add(carne);
  const acero = new MeshStandardMaterial({ color: '#d8cfc4', metalness: 1, roughness: .24 }), cil = (a: number, b: number, h: number, y: number) => { const m = new Mesh(new CylinderGeometry(a, b, h, 40), acero); m.position.y = y; gira.add(m); }; cil(.032, .032, 4.3, 0); cil(.4, .4, .035, -1.53); cil(.075, .075, .12, -1.62); cil(.07, .09, .1, 1.58);

  await respira();
  // Lonchas: trocitos de la misma carne, curvados y arrugados
  const N = movil.matches ? 46 : 62, mL = new MeshPhysicalMaterial({ map: color, normalMap: normal, roughness: .5, side: DoubleSide, clearcoat: .3, clearcoatRoughness: .4, normalScale: new Vector2(.45, .45), color: new Color(.95, 1.3, 1.75) }), formas = [0, 1, 2, 3].map((n) => { const A = 12, B = 6, p: number[] = [], u: number[] = [], q: number[] = [], L = .19 + az() * .09, H = .06 + az() * .035, u0 = az(), v0 = .3 + az() * .45, f = az() * 9; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const x = i / A - .5, y = j / B - .5, br = 1 - .5 * Math.abs(x * 2) ** 3 + .16 * Math.sin(i * 1.9 + f + j * .3); p.push(x * L * (1 + .1 * Math.sin(j * 2 + f)), y * H * 2 * br, .05 * Math.cos(x * 3 + f * .1) + .016 * Math.sin(i * 1.3 + f) + .012 * Math.sin(j * 1.8 + i * .7)); u.push(u0 + x * L * .28, v0 + y * H * .55); } for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) { const a = j * (A + 1) + i, b = a + A + 1; q.push(a, a + 1, b, b, a + 1, b + 1); } const h = new BufferGeometry(); h.setAttribute('position', new BufferAttribute(new Float32Array(p), 3)); h.setAttribute('uv', new BufferAttribute(new Float32Array(u), 2)); h.setIndex(q); h.computeVertexNormals(); void n; const m = new InstancedMesh(h, mL, N); m.frustumCulled = false; m.count = 0; e.add(m); return m; });
  type Loncha = { t: number; a: number; y: number; lado: number; lx: number; ly: number; g: Vector3; r: Vector3; k: number }; const nueva = (t: number): Loncha => { const c = az() * 6.283, d = Math.sqrt(az()); return { t, a: (az() - .5) * 1.5 - .15, y: -.75 + az() * 1.75, lado: (az() - .4) * .8, lx: Math.cos(c) * d, ly: Math.sin(c) * d, g: new Vector3(az() * 9 - 4, az() * 9 - 4, az() * 7 - 3), r: new Vector3((az() - .5) * 1.1, (az() - .5) * 1.1, az() * 6.28), k: .8 + az() * .5 }; };
  const lluvia = Array.from({ length: N - 20 }, (_, i) => nueva(.12 + (i / (N - 20)) * .56 + az() * .03)); let sueltas: Loncha[] = [];

  // Chispas
  const nC = movil.matches ? 26 : 60, ch = Array.from({ length: nC }, () => ({ x: .5 + az() * 1.8, f: az() * 9, v: .12 + az() * .3, y: az() })), cp = new Float32Array(nC * 3), cg = new BufferGeometry(); cg.setAttribute('position', new BufferAttribute(cp, 3));
  const pt = document.createElement('canvas'); pt.width = pt.height = 32; { const c = pt.getContext('2d')!, d = c.createRadialGradient(16, 16, 0, 16, 16, 16); d.addColorStop(0, '#fff'); d.addColorStop(.3, '#ffb060'); d.addColorStop(1, 'rgba(255,80,10,0)'); c.fillStyle = d; c.fillRect(0, 0, 32, 32); }
  const chispas = new Points(cg, new PointsMaterial({ map: new CanvasTexture(pt), size: .04, transparent: true, blending: AdditiveBlending, depthWrite: false, color: '#ff9a50' })); chispas.frustumCulled = false; e.add(chispas);

  let fino = Math.min(devicePixelRatio, movil.matches ? 1.75 : 2), cuadros = 0, lento = 0, w = 0, h = 0, alto = 1, p = 0, meta = 0, vel = .32, ang = .4, ve = true, ratX = 0, tx = 0, antes = performance.now(), coge: number | null = null, marcha = 0;
  const mide = () => { w = lienzo.clientWidth; h = lienzo.clientHeight; r.setPixelRatio(fino); r.setSize(w, h, false); alto = 3 / (movil.matches ? .56 : .8); cam.aspect = w / h; cam.position.set(0, 0, alto / 2 / Math.tan((12 * Math.PI) / 180)); cam.updateProjectionMatrix(); };
  const lee = () => { const q = sec.getBoundingClientRect(); meta = Math.min(1, Math.max(0, -q.top / Math.max(1, q.height - h))); };
  const o = new Object3D(), A = new Vector3(), B = new Vector3();
  function pinta(ahora: number) {
    marcha = 0; const dt = Math.min(.05, (ahora - antes) / 1000); antes = ahora; cuadros++; lento += dt; /* móvil lento: menos nitidez, misma fluidez */ if (cuadros >= 45) { if (lento / cuadros > .023 && fino > .7) { fino *= .75; r.setPixelRatio(fino); } cuadros = lento = 0; } p += (meta - p) * (1 - Math.exp(-dt * 9)); vel += (.32 - vel) * (1 - Math.exp(-dt * 1.6)); ang += vel * dt; tx += (ratX - tx) * (1 - Math.exp(-dt * 4));
    const m = suave(.02, .55, p), mo = movil.matches, ancho = alto * (w / h);
    todo.position.set(mo ? 0 : mez(0, ancho * .22, m), mo ? mez(.12, alto * .3, m) : mez(-.02, alto * .33, m), 0); const k = mez(1, mo ? .8 : .92, m); todo.scale.setScalar(k); gira.scale.set(mez(1, .86, p), 1, mez(1, .86, p)); gira.rotation.y = ang + p * 3; todo.rotation.set(.05, 0, -tx * .035);
    brasa.position.x = todo.position.x + 2.6; roce.position.x = todo.position.x + 2.4; brasa.intensity = 22 + Math.sin(ahora * .009) * 3 + Math.sin(ahora * .023) * 2.5;
    // Dónde está el plato, en medidas de la escena
    const q = plato.getBoundingClientRect(), c = lienzo.getBoundingClientRect(), z = 1.1, esc = (alto * (cam.position.z - z)) / cam.position.z / h, px = (q.left + q.width / 2 - c.left - w / 2) * esc, py = -(q.top + q.height / 2 - c.top - h / 2) * esc, pr = (q.width / 2) * esc; const cuenta = [0, 0, 0, 0];
    const pon = (l: Loncha, t: number, i: number, alPlato: boolean) => { if (t <= 0 || (t >= 1 && !alPlato)) return; const R = .56 * k; A.set(todo.position.x + Math.sin(l.a) * R, todo.position.y + l.y * k, Math.cos(l.a) * R); if (alPlato) B.set(px + l.lx * pr * .46, py + l.ly * pr * .4 + pr * -.04, z + i * .0016); else B.set(A.x + l.lado, -alto * .75, 1.5);
      const f = Math.min(1, t), cae = f * f, sale = Math.sin(Math.min(1, f * 1.6) * Math.PI) * .32; o.position.set(mez(A.x, B.x, suave(0, 1, f)) + l.lado * sale, mez(A.y, B.y, cae) + sale * .25, mez(A.z, B.z, Math.min(1, f * 1.8)) + sale * .3); const giro = 1 - f; o.rotation.set(l.r.x + l.g.x * giro, l.r.y + l.g.y * giro, l.r.z + l.g.z * giro); o.scale.setScalar(l.k * k * Math.min(1, f * 7) * (alPlato ? mez(1, (pr / .95) * .92, f) : 1.15)); o.updateMatrix(); const n = i % 4; formas[n].setMatrixAt(cuenta[n]++, o.matrix); };
    lluvia.forEach((l, i) => pon(l, (p - l.t) / .2, i, true)); sueltas = sueltas.filter((l) => ahora - l.t < 1300); sueltas.forEach((l, i) => pon(l, (ahora - l.t) / 1300, i, false)); formas.forEach((f, i) => { f.count = cuenta[i]; f.instanceMatrix.needsUpdate = true; });
    ch.forEach((q2, i) => { q2.y = (q2.y + q2.v * dt) % 1; cp[i * 3] = todo.position.x + q2.x + Math.sin(q2.y * 7 + q2.f) * .12; cp[i * 3 + 1] = mez(-alto * .5, alto * .5, q2.y); cp[i * 3 + 2] = -.4 + Math.sin(q2.f) * .8; }); cg.attributes.position.needsUpdate = true; (chispas.material as PointsMaterial).opacity = 1 - m * .7;
    r.render(e, cam); if (ve && !document.hidden) sigue();
  }
  const sigue = () => { if (!marcha) marcha = requestAnimationFrame(pinta); };
  const corta = (n = 7) => { const t = performance.now(); if (sueltas.length > 20 - n) return; for (let i = 0; i < n; i++) sueltas.push(nueva(t + i * 45)); vel = 1.5; sigue(); };
  const fijo = sec.querySelector<HTMLElement>('[data-fijo]')!;
  fijo.addEventListener('pointerdown', (q) => { if (!(q.target as Element).closest('a, button')) coge = q.clientX; }); addEventListener('pointerup', () => (coge = null)); addEventListener('pointercancel', () => (coge = null));
  addEventListener('pointermove', (q) => { ratX = (q.clientX / innerWidth) * 2 - 1; if (coge !== null) { const d = q.clientX - coge; coge = q.clientX; ang += d * .008; vel = Math.max(-5, Math.min(5, d * .35)); } }, { passive: true });
  new IntersectionObserver(([q]) => { ve = q.isIntersecting; antes = performance.now(); if (ve) sigue(); }).observe(fijo); document.addEventListener('visibilitychange', () => { antes = performance.now(); if (!document.hidden && ve) sigue(); });
  addEventListener('scroll', lee, { passive: true }); new ResizeObserver(() => { mide(); lee(); sigue(); }).observe(lienzo); mide(); lee(); p = meta; for (const x of [color, normal, orm]) { r.initTexture(x); await respira(); } await r.compileAsync(e, cam); await respira(); pinta(performance.now()); return { corta };
}
