# G07 — Plan para el detalle lateral de un pedido

**Estado histórico: propuesta original pendiente de aprobación.** Posteriormente se aprobó una [propuesta visual de tarjetas y detalle](PROPUESTA_TARJETA_MODAL/) cuya implementación se describe en [Estado actual de G07](ESTADO_ACTUAL.md); esa aprobación no implica aceptar cada punto de este plan histórico. Este plan amplía el rediseño de Comandas del handoff 2; conserva como referencia histórica la [especificación G07 aprobada y congelada](COMANDAS_SPEC.md).

Para distinguir las capacidades ya existentes de las propuestas de este plan, consultar [Estado actual de G07](ESTADO_ACTUAL.md).

## Objetivo

Permitir que el personal consulte y gestione el detalle de un pedido desde un panel lateral, manteniendo visible y operativo el tablero de comandas. Las tarjetas seguirán mostrando la información necesaria para identificar y avanzar cada pedido.

## Plan de implementación

1. **Tarjeta y acceso.** Conservar folio, nombre, tiempo de espera, productos, estado financiero y la acción principal aplicable a la etapa. Agregar un botón «Ver detalle» por pedido.
2. **Panel accesible y adaptable.** Implementar un `<dialog>` nativo con título asociado, foco inicial, foco contenido, cierre mediante botón y Escape, y devolución del foco al control de apertura. En escritorio y tableta se abrirá desde la derecha; en móvil ocupará el ancho disponible, con contenido desplazable.
3. **Información del pedido.** Organizar el detalle en folio y estado; nombre y WhatsApp; productos y cantidades; modalidad y dirección de entrega; total, estado de pago e historial de abonos. Los pedidos anteriores sin nombre mostrarán «No disponible».
4. **Acciones existentes.** Permitir confirmar, avanzar, entregar o cancelar, registrar abonos y avisar por WhatsApp cuando corresponda a la etapa y al método de pago. Preservar las validaciones, confirmaciones, estados de carga y protección contra pagos duplicados existentes.
5. **Actualización y errores.** Refrescar los datos del panel después de registrar un pago o cambiar de etapa. Si el pedido deja de estar disponible, por ejemplo al cancelarlo, cerrar el panel y comunicar el resultado. Ante errores, conservar el estado correcto y permitir el reintento según el contrato existente.
6. **Datos del detalle.** Reutilizar `KitchenCard` y las consultas actuales. Si se muestran precios por producto o desglose de entrega, incorporar los importes guardados en el pedido, sin recalcular con precios actuales. Mantener el aislamiento por negocio y sucursal.
7. **Verificación.** Probar apertura, cierre, foco y teclado; contenido y estados; acciones, errores y reintentos; pedidos antiguos sin nombre; y cambios de sucursal. Ejecutar las pruebas de integración y comprobar en navegador los flujos de CoDi y pago manual en móvil y escritorio.

## Criterios de aceptación

- El detalle corresponde al pedido seleccionado y refleja los datos confirmados por el servidor.
- El tablero y sus acciones principales siguen siendo utilizables en sus etapas y tamaños actuales.
- Las acciones y los importes mostrados respetan el estado real del pedido y del pago.
- El panel se puede usar con teclado, lector de pantalla y controles táctiles, sin perder el contexto al cerrarlo.
- Los pedidos sin nombre y los errores de actualización tienen una presentación clara.
