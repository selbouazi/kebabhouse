// Redes sociales: lo que se escriba en el panel (enlace, @usuario o usuario) acaba en un enlace bueno. Lo usan la web, el panel y scripts/cms.mjs.
export const REDES = [
  { id: 'instagram', nombre: 'Instagram', host: /(^|\.)instagram\.com$/, url: (u) => `https://www.instagram.com/${u}/` },
  { id: 'facebook', nombre: 'Facebook', host: /(^|\.)(facebook|fb)\.com$/, url: (u) => `https://www.facebook.com/${u}/` },
  { id: 'tiktok', nombre: 'TikTok', host: /(^|\.)tiktok\.com$/, url: (u) => `https://www.tiktok.com/@${u}` },
  { id: 'youtube', nombre: 'YouTube', host: /(^|\.)(youtube\.com|youtu\.be)$/, url: (u) => `https://www.youtube.com/@${u}` },
  { id: 'x', nombre: 'X', host: /(^|\.)(x|twitter)\.com$/, url: (u) => `https://x.com/${u}` },
];
/** Enlace de una red, '' si está vacía o null si no se entiende. */
export function enlaceRed(id, valor) {
  const v = String(valor ?? '').trim(), r = REDES.find((q) => q.id === id); if (!v) return ''; if (!r) return null;
  if (/^(https?:\/\/)?([\w-]+\.)+[a-z]{2,}\//i.test(v)) { try { const u = new URL(/^https?:/i.test(v) ? v : `https://${v}`); if (!r.host.test(u.hostname) || u.pathname === '/') return null; u.protocol = 'https:'; if (!/profile\.php$/.test(u.pathname)) u.search = ''; return u.href; } catch { return null; } }
  const u = v.replace(/^@/, ''); return /^[\w.-]{2,60}$/.test(u) ? r.url(u) : null;
}
/** «690 07 60 67» → «34690076067» ('' vacío, null si no es un teléfono). */
export function telefonoInternacional(valor) {
  const v = String(valor ?? '').trim(); if (!v) return ''; let d = v.replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.length === 9 && /^[6-9]/.test(d) && !v.startsWith('+')) d = `34${d}`; return d.length >= 10 && d.length <= 15 ? d : null;
}
