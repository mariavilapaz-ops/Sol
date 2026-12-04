SOL · CAMPOS DE SOLANA — AJUSTES PARA IPHONE

Abrir index.html directamente en el navegador. No requiere frameworks ni dependencias externas.

Cambios de esta entrega:
- Galería usa input type=file accept=image/* sin atributo capture.
- El menú «+» permanece visible al abrir/cancelar/seleccionar desde Fototeca; el toque dentro del menú no cierra el teclado personalizado.
- El teclado conserva su retícula y teclas; el fondo inferior se dibuja en una capa separada hasta la zona segura.
- El área de mensajes mantiene una franja superior fija de 18 px durante el scroll.
- El textarea gestiona el conteo de líneas con su propio scrollHeight y sigue automáticamente el cursor al superar cuatro líneas.
- La escritura conserva el manejo inmediato por pointerdown y el cambio de mayúsculas/minúsculas.
- El botón superior usa el SVG vectorial también en modo Grande.

Validación realizada:
- app.js: node --check sin errores.
- styles.css: parseado con PostCSS sin errores de sintaxis.
- Referencias locales de recursos: 26 comprobadas, ninguna ausente.

Nota: la apertura real de Fototeca y el comportamiento de safe-area deben confirmarse en Safari de iPhone; no es posible reproducir el selector nativo de iOS en el navegador de escritorio.
