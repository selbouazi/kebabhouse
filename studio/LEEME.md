# Panel de Kebab House

Tiene la misma cara que la web: el rótulo, el muro de paneles, la carta oscura y sus letras. Lo abren los locales desde el móvil o el ordenador, en español.

Los cambios se apuntan abajo, en «cambios sin publicar»; ahí se repasan y se deshacen. Nada cambia en la web hasta pulsar *Publicar*. Si se cierra sin publicar, siguen guardados en ese aparato.

| Pantalla | Qué se cambia |
|---|---|
| Inicio | Si cada local está abierto y qué le falta. Accesos a lo de cada día y el aviso |
| Carta | Un toque en el local marca «Agotado». Al tocar el plato: precio, foto, tamaños, menú, extras, alérgenos. Se busca, se ordena y se añaden platos y secciones |
| Ofertas | Ofertas con días y fechas, y cupones |
| Locales | Horario, días especiales, teléfono, WhatsApp, servicios, textos, fotos y dirección |
| La web | La portada y los bloques como se ven: textos, fotos, orden, opiniones y preguntas. También colores, pedidos, redes, Google y datos legales |

Al final de cada pantalla está *Modo avanzado*: el editor de Sanity, con el historial de cambios y para añadir un local o borrar una sección.

Los agotados se ven en la web al momento. El resto, en un minuto: Sanity avisa a Vercel y la web se vuelve a compilar.

No está en el panel: el dibujo del pincho, las tipografías, las palabras de los botones pequeños y el texto de las páginas legales (salvo los datos del titular).

## Cómo funciona
Las pantallas están en `panel/`: `Panel.tsx` (pantallas), `campos.ts` (qué se puede cambiar), `almacen.ts` (guardar y publicar) y `panel.css`. Si cambias el esquema en `schemas/`, cambia también `campos.ts`: la prueba avisa si no encajan.

- `npm run prueba` en `studio/` abre el panel en http://localhost:3344 sin cuenta; lo que «publica» se queda en el navegador.
- Con eso abierto, `npm run prueba-interfaz` en la raíz lo prueba entero.

Al compilar, `scripts/cms.mjs` lee lo publicado, baja las fotos nuevas y escribe `src/data/contenido.json`. Si Sanity no responde, la web se queda con lo último bueno.

## Puesta en marcha (una vez)
1. **Entrar:** en `studio/`, `npm install` y `npx sanity login --provider github` (la cuenta de Suli). Con Google, Sanity abre otra cuenta.
2. **Crear el proyecto** y copiar su ID en `proyecto.json`. Es público porque la web lo lee sin clave; no hay nada privado dentro.
   `npx sanity projects create "Kebab House" --dataset=production --dataset-visibility=public`
3. **Cargar lo que ya tiene la web:** en la raíz, `npm run carga-sanity`; en `studio/`, `npm run cargar`. No pisa lo que ya haya.
4. **Permitir los agotados al momento:** `npx sanity cors add https://el-dominio --no-credentials`, con cada dirección donde esté la web.
5. **Publicar el panel:** `npm run deploy` en `studio/`.
6. **Invitar a los locales:** sanity.io/manage, proyecto, *Members*.
7. **Que la web se actualice sola:** hecho. Un *deploy hook* en Vercel (*Settings*, *Git*) y un webhook en sanity.io/manage (*API*, *Webhooks*). El enlace del hook es privado: no lo pongas en el repositorio.

Al poner dominio propio, repite el paso 4 con esa dirección.
