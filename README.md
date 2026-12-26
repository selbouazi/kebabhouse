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

## La portada 3D

El pincho se dibuja con three.js en `src/scripts/pincho3d.ts`: gira solo, se arrastra con el dedo, suelta lonchas con el botón «Cortar» y, al bajar, cae sobre el plato. Mientras carga, sin tarjeta gráfica o con «reducir movimiento» se ve una foto fija (`public/3d/pincho.webp`).

- Carne: `herramientas/carne.py` (con el Python de Blender) y `herramientas/carne.mjs`.
- Foto fija: `herramientas/poster.mjs`. Imagen para compartir: `scripts/compartir.mjs`.
- Pruebas: `npm run prueba-portada`, después de `npm run build`.
