# Kebab House

Web de los dos locales, El Vendrell y Cunit, en castellano y catalán. Astro estático y panel en Sanity (`studio/`).

```
npm install
npm run dev          # web en local
npm run build        # lee el panel y compila en dist/
npm run pruebas      # pedido, cupones, calculadora, horarios, buscador… sobre dist/
npm run prueba-panel # web → panel → web, sin red
npm run auditoria    # accesibilidad, enlaces, peso y Lighthouse sobre dist/
```

- Contenido: el panel, o `src/data/contenido.json` mientras no esté conectado. Ver `studio/LEEME.md`.
- `src/data/web.json`: `publicado: false` es una propuesta (Google no la indexa). En `true` exige dominio, WhatsApp y datos legales.
- `/pantalla/el-vendrell/` y `/pantalla/cunit/`: la carta para la tele del local. `/mesas/`: QR de cada mesa para imprimir.
- `main` se publica solo en Vercel: https://kebabhouse-mu.vercel.app. Las notas de `docs/` se quedan en local.
