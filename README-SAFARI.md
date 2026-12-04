# Sol chatbot — V9

## Archivos
- `index.html`, `styles.css`, `app.js`
- `assets/svg/icono-camara.svg` y `assets/svg/icono-galeria.svg`: reemplazados por los SVG entregados con esta versión.
- El resto de `assets/` se conserva desde V8.

## Teclado y viewport
La app usa un marco raíz fijo y bloquea el desplazamiento de `html`, `body` y `window`.
El historial (`#messages`) es el único contenedor con scroll vertical. `visualViewport`
se usa para calcular el espacio inferior ocupado por el teclado y actualizar únicamente
la posición inferior del compositor y de las preguntas rápidas.

Safari en iOS mantiene control del área del navegador (barra de dirección, sugerencias
y controles del teclado). Una página web no puede ocultar ni controlar completamente
esas barras. Para una experiencia más cercana a una app, se puede abrir desde
«Añadir a pantalla de inicio»; aun así, el teclado y las sugerencias pertenecen a iOS.

El editor conserva `autocorrect`, `spellcheck`, `autocapitalize` y `enterkeyhint`.
