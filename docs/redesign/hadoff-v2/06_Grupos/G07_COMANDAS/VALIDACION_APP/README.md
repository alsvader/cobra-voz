# G07 — Validación en aplicación completa

Capturas de `/comandas` en el build de producción local, con sesión de Supabase Auth y datos ficticios creados y eliminados por la prueba E2E. Se muestra un pedido de menú a domicilio con pago parcial. Los nombres de archivo indican el ancho del viewport en CSS px: 320, 390 y 768 con emulación móvil; 1024 y 1440 en Chromium de escritorio. La altura es 844 px para móvil y 900 px para tablet y escritorio.

La comparación con `COMANDAS_DESKTOP.png` y `COMANDAS_ADAPTATIVO.png` confirma el shell, el contexto y la distribución adaptable. Las diferencias de cinco etapas y campos adicionales corresponden a capacidades actuales documentadas en `ESTADO_ACTUAL.md`. Las tarjetas con abonos son más largas que las referencias históricas; el tablero limita su altura y permite desplazamiento vertical y horizontal con teclado para acceder a las etapas restantes.

El flujo E2E comprueba registro de abonos, saldos, confirmación y cancelación con datos locales. También verifica que la región del tablero permanece dentro del viewport y responde al teclado a 1024 px. Las capturas no representan datos de clientes reales ni validan lectores de pantalla o todos los estados posibles.
