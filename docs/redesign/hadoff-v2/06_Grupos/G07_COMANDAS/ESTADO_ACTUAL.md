# G07 — Estado actual comprobado en código

**Estado de G07: cerrado.** Consulta el [registro de cierre](CIERRE.md) para alcance y validación.

Esta nota registra el estado del repositorio al revisar `components/menu/kitchen-board.tsx`, `modules/menu/kitchen.ts`, `modules/menu/labels.ts`, `app/(aplicacion)/comandas/page.tsx` y las rutas `app/api/comandas/route.ts` y `app/api/comandas/pagos/route.ts`. La [especificación de 2026](COMANDAS_SPEC.md) y sus imágenes conservan su carácter histórico; la [propuesta de tarjeta compacta y detalle](PROPUESTA_TARJETA_MODAL/) fue aprobada para implementación.

## Etapas y ámbito

El tablero actual contempla cinco etapas: **Por confirmar**, **Confirmadas**, **En preparación**, **Listas para entregar** y **Entregadas**. En modo catálogo, las cuatro últimas se denominan Recibidos, En surtido, Listos para recoger y Entregados; el título cambia de Comandas a Pedidos. La pantalla admite `?etapa=pendiente` para seleccionar inicialmente Por confirmar; de otro modo selecciona Confirmadas.

La pantalla muestra el contexto del comercio y la sucursal activos mediante los controles de contexto. La consulta se limita a ese ámbito, incluye pedidos de menú y comandas creadas en caja, y excluye cancelados. El tablero se vuelve a montar al cambiar de comercio o sucursal. Incluye pedidos entregados durante el día comercial y también entregados con pago manual aún incompleto, según las condiciones de la consulta. El orden procede de la fecha de creación descendente. Los contadores del tablero reflejan los registros cargados por esa consulta, no un total histórico.

## Datos visibles y pagos

La tarjeta compacta muestra folio, minutos de espera calculados a partir de confirmación o creación, origen, estado financiero y hasta tres líneas de productos; si hay más, indica que se consultan en el detalle. El detalle contiene la lista completa, fecha de recepción, nombre del cliente (o «No disponible»), modalidad de entrega y dirección para domicilio. Los estados financieros comprenden pago confirmado, tardío en revisión, en revisión, parcial y pendiente, según los datos disponibles.

Para métodos distintos de CoDi, el detalle muestra total, pagado y saldo, historial de abonos cuando existe y, si hay saldo, un formulario para registrar pagos en efectivo o transferencia. El formulario usa una clave de idempotencia por intento y solicita reintentar con el mismo importe y método cuando el resultado es incierto, incluso al cerrar y abrir el detalle durante la misma sesión del tablero. CoDi obtiene la confirmación del estado del cobro; el registro manual no se presenta para ese método.

## Acciones existentes

- **Por confirmar:** «Confirmar pedido» envía la transición al servidor, que verifica las condiciones del pedido y las existencias aplicables. La confirmación de preparación no altera por sí misma el estado del pago.
- **Confirmadas:** «Empezar» avanza a preparación y «Listo» permite el salto directo a listo.
- **En preparación:** «Listo» avanza a listo. **Listas para entregar:** «Entregar» avanza a entregado. **Entregadas:** se muestra «Entregado» como texto.
- Las tarjetas no entregadas ofrecen «Cancelar pedido» con confirmación; el servidor valida el estado y gestiona las reservas o existencias según corresponda.
- Cuando hay enlace disponible, «Compartir por WhatsApp» abre el enlace de aviso manual. No acredita envío automático.

Las transiciones y los pagos se confirman en el servidor. Para las transiciones, la interfaz muestra carga y bloquea por pedido, informa errores de respuesta o conexión y solicita actualizar los datos tras una respuesta satisfactoria. El bloqueo se mantiene hasta recibir una lista donde el pedido haya cambiado de etapa o ya no aparezca; se intenta devolver el foco a la etapa correspondiente. El registro de pagos tiene su propio estado de carga y mensaje.

## Presentación actual y diferencias con la referencia

La implementación presenta un selector de cinco etapas con estado seleccionado accesible y una lista en pantallas menores al breakpoint `lg`; a partir de `lg` muestra cinco columnas de ancho mínimo en una región desplazable horizontalmente con indicación visible y acceso por teclado. El detalle se abre como hoja inferior en móvil y panel lateral de altura completa en tablet y escritorio, con fondo bloqueado. Las capturas en `IMPLEMENTACION_AISLADA` y `VALIDACION_APP` documentan el diseño anterior a la tarjeta compacta; las referencias históricas muestran cuatro etapas. Las imágenes aprobadas son conceptuales y no incorporan etapas ni campos inexistentes en la implementación.
