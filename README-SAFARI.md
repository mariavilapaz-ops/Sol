# Sol · Campos de Solana — revisión 3

## Archivos
- `index.html`, `styles.css`, `app.js`
- `manifest.webmanifest`
- `assets/` con los recursos originales y el nuevo `assets/svg/imagotipo.svg`

## Safari en iPhone
La aplicación mantiene fijo el documento y el contenedor principal. `visualViewport` calcula el área cubierta por el teclado y ajusta únicamente el borde inferior de la conversación y del compositor.

El editor es `contenteditable` (no un campo dentro de un formulario) y conserva `spellcheck`, `autocorrect` y `autocapitalize`. Esto reduce los casos en que Safari presenta la barra de navegación de campos (^ / v / ✓), pero iOS decide cuándo mostrar sus controles de edición y no existe una API web para ocultarlos de forma garantizada.

La barra de dirección y los controles del navegador Safari tampoco pueden ocultarse desde una página web normal. Para abrir Sol sin la interfaz habitual del navegador:
1. Abre la URL en Safari.
2. Pulsa Compartir.
3. Selecciona «Añadir a pantalla de inicio».
4. Abre Sol desde el nuevo icono.

El manifiesto y las etiquetas `apple-mobile-web-app-capable` habilitan el modo independiente cuando iOS lo admite. El comportamiento final depende de la versión de iOS y de la forma en que se instaló la web app.

## Nota de compatibilidad
La restricción de zoom está configurada mediante la etiqueta viewport y la prevención de gestos de Safari. iOS puede ignorar restricciones de zoom por accesibilidad; no se puede garantizar el bloqueo absoluto en todos los dispositivos.
