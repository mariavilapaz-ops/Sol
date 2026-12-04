SOL · CAMPOS DE SOLANA — AJUSTE IPHONE FINAL

Archivos principales:
- index.html
- styles.css
- app.js
- assets/ (fuentes y recursos SVG originales)

Cambios de esta entrega:
1. La conversación conserva el inicio mientras el contenido cabe en el área visible; el desplazamiento comienza cuando el historial realmente desborda.
2. El respiro superior del área de mensajes se reduce de 18 px a 16 px y permanece fijo durante el scroll.
3. El botón + deja de actuar como interruptor de cierre al tocarlo repetidamente; abrirlo no desenfoca el campo ni cierra el teclado personalizado.
4. Se reduce el trabajo por pulsación: no se dispara un evento input sintético por cada tecla, y el cálculo geométrico del composer se agrupa y evita lecturas duplicadas.
5. Se conserva el teclado de ancho completo con fondo hasta la zona segura inferior, manteniendo la retícula de teclas centrada y sin deformarla.
6. Se declaran atributos para evitar autocorrección/capitalización del teclado nativo en el textarea.

Para probar:
Abrir index.html en un navegador moderno. En iPhone, probar desde Safari y revisar el menú + con el teclado abierto y cerrado.

Validación realizada:
- app.js: node --check sin errores.
- styles.css: parseado con tinycss2 sin errores sintácticos.
- index.html: parseado con HTMLParser sin errores estructurales detectados.

No se ha realizado una prueba interactiva automatizada en un iPhone físico; la comprobación final del comportamiento táctil debe hacerse en el dispositivo.
