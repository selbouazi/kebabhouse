// Servidor de dist/ para las pruebas, con compresión y 404 como los de verdad.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib';
const D = 'dist', T = { '.html': 'text/html;charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.txt': 'text/plain', '.xml': 'text/xml', '.webmanifest': 'application/manifest+json' };
export async function sirve() {
  const s = http.createServer((q, r) => { let f = path.join(D, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); const ok = fs.existsSync(f); if (!ok) f = `${D}/404.html`; const e = path.extname(f), b = fs.readFileSync(f), z = /html|js|css|svg|xml|txt/.test(e); r.writeHead(ok ? 200 : 404, { 'content-type': T[e] ?? 'application/octet-stream', 'cache-control': 'max-age=3600', ...(z && { 'content-encoding': 'gzip' }) }); r.end(z ? zlib.gzipSync(b) : b); });
  await new Promise((r) => s.listen(0, r)); return { base: `http://localhost:${s.address().port}`, cierra: () => s.close() };
}
