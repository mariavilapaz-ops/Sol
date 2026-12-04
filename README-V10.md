# Sol Chatbot — V10

## Cambios de esta entrega
- El filtro de edad y el compositor usan `--content-gutter` y `--content-width` compartidos.
- El botón Continuar y la barra Preguntar a Sol tienen el mismo ancho CSS calculado desde el marco raíz.
- El coordinador del teclado conserva la altura de layout capturada con el teclado cerrado.
- `visualViewport.offsetTop` compensa el pan visual de Safari en el marco raíz; `visualViewport.height` calcula el espacio inferior ocupado por el teclado.
- Solo se actualiza `--composer-bottom`; el historial adapta su área disponible mediante sus límites CSS.
- El scroll vertical de la conversación sigue limitado a `#messages`.

## Nota de compatibilidad iOS
Safari conserva control sobre la composición del teclado y el movimiento de su visual viewport. La página no puede ocultar de forma garantizada todas las barras propias del navegador. Esta versión compensa el desplazamiento del visual viewport para mantener el marco de la aplicación visualmente anclado, pero debe validarse en el dispositivo y versión de iOS de destino.
