SOL · CHATBOT CAMPOS DE SOLANA
Base restaurada desde sol-chatbot-v8 + ajustes de Mensaje_Dictado y alineación compacta del composer.

ARCHIVOS
- index.html: estructura de pantallas y componentes del chat.
- styles.css: estilos responsive, animaciones y variantes Estándar/Grande.
- app.js: secuencia inicial, conversación, composer, menús, cambio de tamaño, dictado y adjuntos.
- assets/: tipografías y recursos SVG/PNG locales originales.

AJUSTES DE ESTA VERSIÓN
- Se conserva la arquitectura v8 con HTML, CSS y JavaScript separados.
- Mensaje_Dictado.svg se carga como imagen local desde assets/svg/Mensaje_Dictado.svg; no se incrusta código SVG en el HTML.
- El aviso utiliza el vector original de 330 × 36 px, al 100% de opacidad, alineado a la grilla superior debajo del área segura.
- Se mantienen las disolvencias de entrada y salida de 500 ms y el tiempo de exposición configurado en la lógica v8.
- En el composer compacto, el texto y los botones se alinean verticalmente; la expansión dinámica hasta cuatro líneas y el scroll interno permanecen gestionados por la lógica v8.

CÓMO PROBAR
1. Descomprime el ZIP conservando la carpeta assets/ junto a los tres archivos principales.
2. Abre index.html en Safari o Chrome.
3. Completa la secuencia inicial y abre Accesibilidad.
4. Pulsa cualquiera de las opciones de Dictado para ver el aviso superior.
5. Prueba el composer en Estándar y Grande, tanto con una línea como con varias.

NOTA
La lógica de conversación sigue siendo demostrativa; no existe conexión con API ni catálogo de vinos. Se validó la sintaxis de JavaScript y la existencia de las rutas locales. No se ha realizado una comparación visual automatizada en Safari contra todos los frames de Figma.


AJUSTES DE TECLADO Y MÁRGENES MÓVILES
- html y body permanecen fijos, sin scroll global ni desplazamiento por rebote.
- El marco principal sigue la altura y el offsetTop del Visual Viewport cuando cambia el área visible.
- Al abrir el teclado, el historial reduce su espacio y el composer se ancla a 8 px del borde inferior del área visible.
- Al enviar con Enter, el textarea pierde el foco para cerrar el teclado; el composer recupera su margen inferior con safe-area.
- Cabecera, isotipo, mensajes, preguntas rápidas, composer y menú Más comparten la misma referencia de margen lateral.
- Se conserva interactive-widget=resizes-content en el meta viewport y el bloqueo de gestos de zoom de iOS.

VALIDACIÓN
- JavaScript validado con node --check.
- Se conservaron los recursos locales de assets/.
- La adaptación debe comprobarse también en Safari iOS y Chrome Android reales: el comportamiento exacto del teclado y de las barras del navegador depende de cada versión del sistema.
