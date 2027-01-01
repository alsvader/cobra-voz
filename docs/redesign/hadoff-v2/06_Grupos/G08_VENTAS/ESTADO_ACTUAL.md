# G08 — Ventas: adaptación al producto actual

Las láminas `VENTAS_*.png` y `VENTAS_SPEC.md` son referencias históricas congeladas. Esta nota registra diferencias funcionales comprobadas en el código actual para interpretar el rediseño; no cambia las reglas financieras.

- El resumen de hoy suma pagos CoDi conciliados y abonos manuales registrados, dentro del día comercial y el alcance seleccionado. El número cuenta pagos, no pedidos. El periodo y estado del historial no modifican el resumen; el alcance de negocio o sucursal sí lo modifica.
- Una sola sucursal habilitada fija el alcance a sucursal. Con varias, el control permite elegir entre negocio y sucursal activa. El historial de cobros y los abonos se filtran en ese mismo alcance.
- La pantalla conserva el efectivo registrado del periodo y el historial paginado de abonos, con sus productos guardados. El efectivo no incluye fondo inicial, retiros ni gastos. Los abonos manuales no son filas de cobros CoDi: se presentan en su propia lista.
- Cada fila de cobro muestra el canal registrado (QR, notificación, enlace o mostrador) y el origen Caja o Menú si existe una venta asociada. Un origen ausente no se deduce. El importe recibido solo se muestra si hay conciliación; de otro modo se muestra el importe comercial capturado, salvo mostrador de importe abierto.
- El detalle presenta los datos de la operación y las líneas de productos de la venta asociada cuando existen. El importe comercial guardado puede diferir del recibido; el importe realmente solicitado al proveedor no se conserva como dato histórico y no se infiere. Una operación de mostrador no tiene importe comercial fijo.
- Las láminas originales no incluyen efectivo ni abonos manuales. Estos bloques son parte del producto y deben conservarse al comparar la interfaz. Los datos y totales representados en las imágenes son ficticios.

Fuentes: `modules/sales/service.ts`, `modules/sales/types.ts`, `app/(aplicacion)/ventas/page.tsx`, `app/(aplicacion)/ventas/[id]/page.tsx`, y `components/sales/manual-payment-history.tsx`.

## Cierre parcial de implementación

G08 se cierra **parcialmente**: el rediseño de historial y detalle está integrado en `main` (commit de implementación `41f1cc7`, integración `55ba79d`). El diseño original permanece congelado; este estado describe la implementación y no implica aprobación visual completa ni preparación para producción.

Se comprobaron build, lint, TypeScript, 30 pruebas unitarias, 18 pruebas de base de datos y el recorrido E2E de Ventas. Las [capturas de validación](VALIDACION_APP/README.md) cubren cinco anchos con un cobro QR confirmado y un comercio de prueba.

Quedan pendientes para el cierre completo: revisión visual manual de las variantes de estados, canales y abonos; pruebas de zoom y lector de pantalla; y verificación de errores y demás casos indicados en la especificación. Las capturas disponibles no acreditan esas variantes ni sustituyen la revisión independiente.
