# PRD: pago en efectivo en caja

**Estado:** propuesta para revisión · **Alcance:** venta directa desde Caja · **Moneda:** MXN

## Problema y objetivo

Hoy el comercio puede armar un carrito y cobrarlo con CoDi o crear una comanda/pedido. Necesita también registrar las ventas cobradas en efectivo y saber cuánto cambio entregar, para comparar al final del día lo registrado con el dinero físico.

El resultado buscado es que un operador cobre una venta directa en efectivo desde Caja, vea el cambio antes de confirmar y pueda consultar después el importe cobrado y el total de efectivo registrado. El sistema registra una declaración del operador: no verifica que el dinero se haya recibido físicamente.

## Situación actual verificada en el código

- En `components/register/register-cart.tsx`, **Cobrar** envía el carrito a `/api/caja/checkout` y navega a la pantalla del cobro. **Crear comanda** utiliza otro endpoint y deja el pedido pendiente.
- `modules/register/checkout.ts` valida precios y disponibilidad en el servidor, crea una venta con sus líneas, aparta existencias y genera un cobro CoDi. La ruta obtiene el adaptador Pey antes de iniciar el checkout. La venta y su inventario siguen el ciclo del cobro electrónico.
- El modelo `sale_orders` ya admite `payment_method = cash`; `menu_manual_payments` guarda abonos manuales de efectivo o transferencia asociados a una venta y al usuario. El servicio actual de abonos restringe su uso a pedidos de menú o comanda, y no calcula cambio.
- En Ventas, el resumen diario suma pagos electrónicos conciliados y abonos manuales. Los movimientos principales se basan en cobros electrónicos; los abonos manuales se muestran en una sección separada, con paginación propia y sin aplicar los filtros de periodo de movimientos. No existe ahí un total de efectivo por periodo listo para cuadre.
- El flujo de pedidos/comandas tiene sus propios estados, reserva y seguimiento. Una venta directa pagada en efectivo no debe entrar por accidente a ese tablero.

## Usuarios y necesidad

Cajero u operador de la sucursal: cobrar con rapidez, introducir cuánto recibe y entregar el cambio correcto. Responsable del negocio: consultar ventas y cobros en efectivo por sucursal y periodo para compararlos con su conteo físico.

## Experiencia propuesta

1. Con productos en el carrito, **Cobrar** abre un modal de método: **Efectivo** o **CoDi**. Cerrar o volver conserva el carrito. Elegir CoDi continúa el flujo electrónico existente.
2. Al elegir efectivo, el modal muestra total de la venta, campo **Recibido** en pesos, y **Cambio** calculado al escribir. El campo admite centavos y teclado decimal en móvil. Ejemplo: total $350.00, recibido $500.00, cambio $150.00.
3. Si el monto está vacío, es inválido o menor al total, se explica el problema y no se permite confirmar. Si es igual, el cambio es $0.00. **Confirmar pago en efectivo** expresa que el operador ya recibió el dinero.
4. El servidor vuelve a validar el carrito y el monto. Solo tras una respuesta exitosa se muestra un modal de éxito con total, recibido y cambio, y acción **Nueva venta**. El carrito se limpia una sola vez al concluir el éxito. Cerrar antes de confirmar no crea una venta.
5. Si cambian precio o existencias, se informa, se actualiza el carrito como en el flujo actual y se pide revisar de nuevo el total y el efectivo. Si el resultado de red es incierto, se conserva la operación y se ofrece reintentar la misma solicitud; no se permite iniciar otra venta o cambiar método hasta conocer el resultado.

Los modales deben seguir el diseño visual vigente de la aplicación y sentirse parte del flujo de Caja. Tomar como referencia `components/ui/confirm-dialog.tsx` y los diálogos de Caja: superficie y colores semánticos existentes, borde, sombra, fondo oscurecido, tipografía, espaciado, botones y comportamiento adaptable. Reutilizar los componentes y tokens existentes; no introducir una estética o biblioteca de modales ajena. Deben funcionar en móvil y escritorio, tener título y etiquetas accesibles, foco inicial apropiado, foco contenido y restaurado, y cierre mediante controles accesibles. Durante el envío y ante un resultado incierto se evita el cierre que pueda provocar una segunda operación; se comunica el estado claramente.

## Reglas de negocio y aceptación

- Una venta en efectivo confirmada crea una venta de origen Caja, sus líneas y un pago manual `cash` por el **total de la venta**, con sucursal, fecha y usuario. El monto entregado y el cambio se conservan para consulta y auditoría. No crea cobro, QR, pago conciliado de Pey ni comanda.
- Todos los cálculos y validaciones se realizan en centavos enteros; se rechazan importes negativos, no numéricos, con más de dos decimales o fuera de rango. El servidor calcula `cambio = recibido - total validado`, nunca confía en un cambio enviado por el cliente.
- Si el carrito está vacío, el total o precio cambió, no hay existencias suficientes o cambió la sucursal activa, no se registra pago ni se descuentan existencias. Una operación exitosa descuenta el inventario rastreado exactamente una vez; la operación completa es atómica.
- El mismo identificador y la misma solicitud devuelven el mismo resultado incluso con reintentos simultáneos. Si se reutiliza con método, sucursal, artículos, precios, cantidades o efectivo recibido distintos, se rechaza como conflicto. Una falla incierta conserva identificador y datos originales hasta resolverla.
- Efectivo está disponible aunque Pey no esté configurado o no responda. CoDi conserva sus reglas y su ciclo existentes.
- En Ventas se distingue la venta directa en efectivo de un abono de pedido y de un pago electrónico. Se puede consultar fecha, sucursal, folio, productos, total, recibido, cambio y operador cuando esté disponible. Las ventas existentes y los abonos históricos siguen visibles.
- Ventas muestra **Efectivo registrado** para el periodo y alcance seleccionados, incluyendo ventas directas y abonos en efectivo de pedidos una sola vez; excluye transferencias, cobros electrónicos, intentos fallidos y pendientes. Se suma el importe neto registrado, no lo entregado por el cliente. El periodo usa la zona horaria comercial y la fecha del registro. El resumen diario global no duplica estos pagos.
- El resumen es una referencia para comparar con el conteo físico, no un saldo de caja: no incorpora fondo inicial, retiros, gastos, devoluciones ni diferencias de turnos. La interfaz lo indica sin presentarlo como corte o dinero esperado en el cajón.

## Fuera de alcance

Corte formal, apertura/cierre de turno, arqueo y captura de conteo físico; ingresos y egresos ajenos a ventas; pagos mixtos, propinas, descuentos, devoluciones o anulación posterior; habilitar efectivo en el pago público o modificar los pagos de comandas; funcionamiento sin conexión. Estos puntos requieren diseño propio.

## Medición y decisiones pendientes

Medir ventas directas en efectivo confirmadas, errores de validación y reintentos sin registrar datos sensibles. Comparar adopción con ventas directas CoDi y observar incidencias de duplicidad y diferencias reportadas; fijar metas tras establecer una línea base.

Propuesta para validar con producto: el desglose de efectivo incluye también los abonos de pedidos porque representan dinero recibido en la sucursal; el corte usa la fecha de registro. No se asume que todas las ventas de la sucursal compartan un solo cajón. Las anulaciones y correcciones posteriores quedan fuera de esta entrega y deben resolverse antes de ofrecer un arqueo formal.
