# Panel de Kebab House

Lo abren los locales desde el móvil o el ordenador. Está pensado para quien no sabe de ordenadores: una pregunta por pantalla, botones grandes y un solo botón para guardar. Al guardar se publica y sale «Listo», con «Me he equivocado, déjalo como estaba».

La primera vez pregunta en qué local están y lo recuerda en ese aparato.

| Botón | Qué hace |
|---|---|
| Se ha acabado un plato | «Hoy no queda», solo en su local. Lo que falta sale arriba para volver a ponerlo |
| Cambiar un precio, Cambiar una foto | En los dos locales |
| Cerrar un día o cambiar horas | Hoy, mañana, otro día o vacaciones; y el horario de cada día |
| Ofertas, Poner un aviso | Cambiar, hacer una nueva, quitarla; avisos con fin |
| Otras cosas | Añadir, renombrar o quitar platos, y teléfonos |
| Otras cosas, *Todo lo demás* | El panel completo: textos, colores, cupones, alérgenos, orden, Google, datos legales. Ahí los cambios se juntan abajo hasta pulsar *Publicar* |
| Otras cosas, *Editor de Sanity* | Historial de cambios, añadir un local o borrar una sección |

En el panel fácil se escribe en castellano. Si cambian un texto y no ponen el catalán, la página en catalán lo enseña en castellano.

Los agotados se ven en la web al momento. El resto, en un minuto: Sanity avisa a Vercel y la web se vuelve a compilar.

No está en el panel: el dibujo del pincho, las tipografías, las palabras de los botones pequeños y el texto de las páginas legales (salvo los datos del titular).

## Cómo funciona
Las pantallas están en `panel/`: `Facil.tsx` (lo de cada día), `Completo.tsx` (todo lo demás), `campos.ts` (qué se puede cambiar), `almacen.ts` (guardar y publicar) y `panel.css`. Si cambias el esquema en `schemas/`, cambia también `campos.ts`: la prueba avisa si no encajan.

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
