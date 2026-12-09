# CobraVoz · PRD 03 · Modo fila

**Versión 0.1 · Aprobado y congelado**

## Problema y objetivo

En hora pico, generar un cobro por persona obliga al comerciante a interrumpir la atención o la preparación. Una terminal de mostrador permite que el comprador escanee el QR de la sucursal, capture el importe en su banco y pague. El comerciante recibe confirmación visual y audible cuando CobraVoz verifica el pago.

**Punto de partida.** Ya existe el QR de mostrador según el contexto del proyecto. Se probó un pago con un QR Pey de importe abierto y sin expiración. El alcance de este incremento es convertirlo en una pantalla de terminal, con identificación por sucursal, manejo de varios pagos y confirmación confiable.

## Primera versión

1. El comerciante selecciona una sucursal autorizada y abre **Modo fila** en un celular o tablet.
2. La pantalla muestra nombre de la sucursal, QR CoDi, instrucciones breves, estado de conexión y la acción **Activar sonido**. El estado del audio es visible.
3. El cliente escanea el QR, escribe el importe y autoriza en su app bancaria.
4. CobraVoz valida y registra cada transacción. La terminal de la sucursal muestra el último importe confirmado, la hora y una referencia corta. Si hay sonido y la pantalla sigue activa, reproduce **«¡Pago recibido! [importe en pesos]»**.
5. Si llegan varios pagos en pocos segundos, la pantalla conserva cada uno en **Pagos recientes** y reproduce los anuncios en orden, sin superponerlos. Ventas permite verlos con el origen **QR de mostrador**.

## Reglas de negocio

| Tema | Regla |
| --- | --- |
| Identidad del QR | Asociar cada QR emitido a un negocio, sucursal y cuenta receptora a través de una vinculación persistida. El evento se asigna a partir de esa vinculación, independientemente de la sucursal que un operador esté viendo en ese momento. |
| Importe abierto | Propuesta de piloto con **amount: 0** y **expiration: 0**. El importe confirmado debe ser positivo y se toma de la transacción validada por Pey. El cero de la solicitud indica importe abierto. [Creación de QR](https://docs.pey.mx/docs/api/create-qr/). |
| Transacción | Pey indica que cada pago de un QR vigente tiene su propio identificador de transacción. Dos pagos de $150 con identificadores distintos son dos cobros válidos. Una repetición del evento del mismo pago se procesa una vez. [Webhook de QR](https://docs.pey.mx/docs/webhooks/codi/qr/). |
| Confirmación | Mostrar y anunciar pagos nuevos con evidencia bancaria verificada. Para el piloto, designar una pantalla con audio por sucursal. Respetar la preferencia de audio y permitir una activación explícita en pantalla. Si el navegador silencia el sonido, la confirmación visual sigue disponible. |
| Recuperación | Los pagos se registran aunque la PWA esté cerrada. Al volver o recuperar conexión, la terminal actualiza su historial sin reproducir audio retroactivo. El estado de conexión avisa cuándo se está recuperando la verificación. La consulta de transacciones del QR sirve para conciliar eventos faltantes. [Consultar transacciones de un QR](https://docs.pey.mx/docs/api/get-co-di-qr-transactions/). |
| Rotación del QR | Dejar de mostrar o sustituir un QR es una acción local. Confirmar con Pey si el instrumento anterior se puede revocar. Mientras puedan llegar pagos, conservar su asociación original y una forma de revisar los movimientos recibidos por ese QR. |
| Alcance del pago | El QR de importe abierto registra cuánto se recibió. Como no incluye un carrito ni un folio de pedido, esos pagos se consultan por transacción y quedan disponibles en Ventas sin renglones de productos. |
| Protección del cobro exacto | Para un cobro por importe dictado o carrito con total fijo, un segundo pago bancario distinto sigue tratándose como una incidencia. El modo fila imputa como ventas normales las transacciones distintas de su QR abierto que cumplan las validaciones. |

## Criterios de aceptación

| ID | Prueba | Resultado esperado |
| --- | --- | --- |
| MF-01 | Dos personas pagan $150 con el mismo QR durante una sesión de terminal activa. | Dos transacciones distintas, dos registros con la sucursal correcta y dos anuncios completos sin superposición. |
| MF-02 | Volver a procesar el evento de una de esas transacciones. | No se agrega otro registro ni se reproduce otro anuncio. |
| MF-03 | Pagar en un QR de otra sucursal y abrir la terminal de la primera. | El pago aparece en la sucursal receptora. La primera pantalla no lo anuncia. |
| MF-04 | Interrumpir la conexión o cerrar la terminal mientras entra un pago y luego reabrirla. | El pago se recupera en el historial. No se reproduce un anuncio retroactivo. |
| MF-05 | Apagar el sonido o probar un navegador que requiere interacción para habilitarlo. | La interfaz informa el estado del audio y el importe aparece visualmente al confirmar. |
| MF-06 | Recibir un pago sin evidencia válida o asociado a una referencia inesperada. | CobraVoz no lo anuncia como un pago confirmado. Se aplica el procedimiento de conciliación o revisión. |
| MF-07 | Pagar un QR de monto exacto que ya fue acreditado. | El segundo movimiento queda en revisión. No se transforma en una venta normal de modo fila. |

## Registro de validación

**Prueba manual local completada.** En el worktree `codex/modo-fila-pagos-qr`, con Pey simulado, se realizaron dos pagos del mismo importe sobre un único QR de Mostrador. Los dos anuncios se encolaron y se escucharon completos, uno después del otro, sin traslaparse. Al pulsar **Activar sonido**, el botón cambió a **Sonido activado** y quedó deshabilitado. Resultado reportado por el equipo.

**Prueba con CoDi real.** El equipo confirmó que se recibieron correctamente los pagos de prueba sobre el QR estático de Mostrador.

**Nota de compatibilidad observada.** En esta prueba, el QR estático funcionó con Santander. Con Banamex no funcionó.

**Medición del piloto.** Medir los pasos del comerciante por pago, tiempo entre confirmación y mensaje visual, y pagos válidos conciliados frente a eventos duplicados. Validar en los celulares o tablets que se usarán en la demo, con la pantalla activa.

**Evolución posible.** Terminal dedicada, impresos permanentes una vez definida la rotación y varias pantallas por sucursal con elección de cuál emite el audio.
