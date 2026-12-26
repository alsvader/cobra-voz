# G06 — simulador local de pago de pedido

La URL de un enlace de pedido emitido por el adaptador mock se presenta como
`/pedido/[token]/simulador` solo al trabajar desde localhost con entorno local
explícito y base de datos local. Los enlaces de proveedor real y las solicitudes
no locales conservan su comportamiento anterior. No se alteró el adaptador ni
se emite un pago real.

La pantalla identifica la simulación y ofrece «Simular pago» o volver al
seguimiento pendiente. El pago de prueba pasa por `recordPeyPayment`, con
identificadores de evento y transacción locales idempotentes, y abre la comanda
con las reglas existentes. El simulador permite avanzar secuencialmente por
preparación, listo y entregado mediante `advanceKitchenOrder`; en modo catálogo
no ofrece etapas. El seguimiento local de un pedido mock pagado conserva un
acceso al simulador para probar cada estado.

El endpoint solo admite la mutación en entorno local, base local, host local,
adaptador mock y mismo origen; además exige un token de pedido con enlace mock
registrado. No permite simular enlaces reales. El importe de prueba es el
importe comercial del adaptador mock, sin afirmar una operación bancaria.

`runtime-320.jsonl` y `runtime-390.jsonl` registran el flujo desde el menú,
seguimiento pendiente, pago de prueba conciliado y las tres etapas, sin
errores de página ni desbordamiento. La prueba de BD usa rollback y verifica
idempotencia, rechazo de enlaces no mock, orden de etapas y modo catálogo.
Los pedidos sintéticos creados en la prueba de navegador permanecen en la BD
local, como los demás datos de fixture de G06.
