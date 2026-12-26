"""Fabrica la carne del pincho 3D: relieve, color, normales y brillo. Uso: <python de Blender> herramientas/carne.py carpeta; luego node herramientas/carne.mjs carpeta"""
import sys, numpy as np
out = sys.argv[1]; W, H = 3072, 2048; rng = np.random.default_rng(8)
th = np.arange(W) / W * 2 * np.pi; z = (np.arange(H) + .5) / H; T, Z = np.meshgrid(th, z)
fy, fx = np.fft.fftfreq(H)[:, None] * H, np.fft.fftfreq(W)[None] * W
def ruido(ax, ay, p=1.0, semilla=0):
    """Ruido que casa por los lados; ax y ay: cuántas manchas a lo ancho y a lo alto."""
    n = np.fft.fft2(np.random.default_rng(semilla).standard_normal((H, W))); k = np.sqrt((fx / ax) ** 2 + (fy / ay) ** 2); r = np.fft.ifft2(n * np.where(k < 1, 1, 0) + n * np.where(k >= 1, np.maximum(k, 1) ** (-1 - p), 0)).real
    return (r - r.mean()) / r.std()
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
# Filetes apilados, cada uno con su grosor, su vuelo y su borde ondulado
N = 46; g = rng.uniform(.55, 1.5, N); c = np.concatenate([[0], np.cumsum(g)]) / g.sum()
zz = np.clip(Z + .0075 * ruido(5, 3, 1, 1) + .0022 * ruido(26, 12, 1, 2), 0, .99999); i = np.clip(np.searchsorted(c, zz, 'right') - 1, 0, N - 1); u = (zz - c[i]) / (c[i + 1] - c[i])
vuelo = np.zeros((N, W))
for k in range(1, 15): vuelo += (rng.standard_normal((N, 1)) * np.cos(k * th) + rng.standard_normal((N, 1)) * np.sin(k * th)) / k ** .75
vuelo = vuelo / vuelo.std() * .017 + rng.normal(0, .011, (N, 1)); v = vuelo[i, np.arange(W)[None]]
borde = 1 - np.abs(2 * u - 1) ** 3.2; hueco = sm(0, .16, np.minimum(u, 1 - u))
perfil = .40 + .34 * Z ** .85 - .16 * sm(.93, 1, Z) ** 1.6 - .1 * (1 - sm(0, .05, Z))
bultos = .012 * ruido(9, 14, 1.2, 3) + .0055 * ruido(40, 46, 1, 4); fibra = ruido(28, 210, .7, 5); grano = ruido(230, 230, .6, 6)
R = perfil + v + .026 * (borde - 1) + .012 * (hueco - 1) + bultos + .0013 * fibra + .0009 * grano
# Caras cortadas a cuchillo: planas, verticales y más claras
corte = np.zeros_like(R)
for f, d, a, b in [(.35, -.012, .1, .8), (1.25, .004, .3, .97), (2.2, -.006, .05, .6), (2.95, .006, .35, .95), (3.9, -.012, .12, .85), (4.75, .004, .4, .98), (5.6, -.004, .02, .66)]:
    x = np.cos(T - f); plano = np.where(x > .5, (perfil * .982 + d + .003 * ruido(7, 9, 1, int(f * 100)) + .0016 * fibra + .0045 * (hueco - 1)) / np.maximum(x, .5), 9); plano = np.where((Z > a) & (Z < b), plano, 9); m = R > plano; corte = np.where(m, sm(0, .012, R - plano), corte * 1.0); R = np.where(m, plano, R)
# Color: dorado, tostado en lo que sobresale, claro donde se ha cortado, oscuro entre filetes
def suave(a, s): return np.fft.ifft2(np.fft.fft2(a) * np.exp(-2 * (np.pi * s) ** 2 * ((fx / W) ** 2 + (fy / H) ** 2))).real
saliente = (R - suave(R, 26)) / .011; cav = np.clip(1 + (R - suave(R, 9)) / .012, 0, 1.4)
C = lambda h: (np.array([int(h[j:j + 2], 16) for j in (0, 2, 4)]) / 255) ** 2.2
mez = lambda a, b, t: a + (b - a) * t[..., None]
n1, n2, n3 = ruido(11, 18, 1, 11), ruido(60, 70, 1, 12), ruido(18, 120, .8, 13)
tono = rng.normal(0, 1, N)[i]; col = mez(C('a85a22'), C('cf8a3e'), sm(-1.4, 1.6, n1 * .7 + tono * .7 + n2 * .35))
col = mez(col, C('e0b070'), .6 * sm(.7, 2, n3 + .4 * tono)); costra = sm(-.1, 1.5, saliente * .75 + n1 * .5 + n2 * .35); col = mez(col, C('6e300f'), .8 * costra); col = mez(col, C('260e05'), .85 * sm(1.1, 2.5, saliente * .7 + n2 * .7 + n1 * .5))
claro = mez(C('c98a4e'), C('e9bf8a'), sm(-1.2, 1.4, fibra * .6 + n2 * .5 + tono * .5)); claro = mez(claro, C('9a4c1c'), .75 * sm(.4, 2, n1 + .6 * n2)); col = mez(col, claro, corte * .82)
col = mez(col, C('3a1407'), .88 * (1 - hueco) * (1 - .35 * corte)); col *= (.55 + .45 * np.clip(cav, 0, 1.2))[..., None] * (1 + .09 * fibra + .05 * grano)[..., None]
dth, dz = 2 * np.pi / W, 3.0 / H; Rs = R; nx = -(np.roll(Rs, -1, 1) - np.roll(Rs, 1, 1)) / (2 * dth * perfil); ny = -(np.gradient(Rs, axis=0)) / dz
Nn = np.stack([nx, ny, np.ones_like(R)], -1); Nn /= np.linalg.norm(Nn, axis=-1, keepdims=True)
rug = np.clip(.47 - .16 * n1 * .5 + .13 * costra - .1 * sm(.3, 1.6, n3) + .12 * (1 - hueco) + .05 * grano, .2, .95); ao = np.clip(.25 + .75 * hueco * np.clip(cav, 0, 1), 0, 1)
b = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)[::-1]
b(np.clip(col, 0, 1) ** (1 / 2.2)).tofile(f'{out}/color.raw'); b(Nn * .5 + .5).tofile(f'{out}/normal.raw'); b(np.stack([ao, rug, np.zeros_like(ao)], -1)).tofile(f'{out}/orm.raw')
RR = suave(R, 3); q = RR[(np.arange(256) * (H - 1) / 255).astype(int)][:, (np.arange(192) * W / 192).astype(int)]; b((q - .2) / .7)[::-1].tofile(f'{out}/relieve.bin')
print(R.min(), R.max(), corte.mean())
