# CobraVoz · PRD 01 · Catálogo, existencias y venta en caja

**Versión 0.1 · Borrador para revisión**

## Problema y objetivo

Hoy un comerciante puede cobrar un importe dictado o capturado y consultar sus ventas. Cuando el cliente compra varios artículos, el comerciante todavía necesita calcular el total y recordar qué vendió. Este incremento permite elegir productos en el celular, calcular el total, cobrar con CoDi según el importe configurado para la etapa y conservar el desglose en Ventas. El mismo catálogo abastece el menú o catálogo público del PRD 02.

**Usuarios.** La persona dueña registra productos para su negocio y decide dónde se venden. Quien atiende opera desde su sucursal autorizada. La primera demo usa una taquería. El modelo también contempla una papelería, ferretería o tienda de abarrotes.

## Alcance de la primera versión

| Componente | Requisito |
| --- | --- |
| Catálogo por negocio | Crear, editar y archivar artículos con nombre, categoría y precio base en MXN. Descripción y foto son opcionales. Asignar un artículo a una o varias sucursales desde su ficha. |
| Oferta por sucursal | Cada local decide qué vende, si está disponible o agotado y si usa el precio base o un precio propio. El precio propio es opcional. |
| Existencias | Permitir dos modos por artículo y sucursal. Disponibilidad manual para un platillo o artículo sin conteo y conteo de unidades para artículos que lo necesiten. El local puede ajustar su cantidad con un motivo visible en el historial de ajustes. |
| Paquetes y promociones | Permitir un paquete o promoción sencilla como artículo vendible con nombre y precio propios. Su disponibilidad se controla en esa sucursal. Las reglas de descuento, los calendarios de promociones, las recetas y el descuento por componentes corresponden a una evolución posterior. |
| Venta en caja | Elegir la sucursal autorizada, buscar o filtrar artículos, cambiar cantidades, revisar el total y generar un cobro CoDi por el importe de la etapa. Mostrar el desglose en Ventas al verificar y conciliar el pago. |
| Publicación | La ficha de producto ofrece el control de visibilidad pública cuando la sucursal habilita su menú o catálogo. Un producto puede estar disponible en caja y oculto al público. El PRD 02 define la publicación y el pedido. |

**Ejemplo.** Centro y Plaza venden el mismo «Combo pastor». Centro usa el precio base de $95 y tiene el artículo disponible. Plaza tiene un precio de $99 y lo marca agotado. Actualizar la foto cambia la ficha compartida. Cambiar la disponibilidad en Plaza afecta solo a Plaza.

## Flujo de caja

1. El operador abre **Cobrar productos** con la sucursal activa visible.
2. Busca artículos y ajusta cantidades. El carrito muestra renglones, subtotal por renglón y total. Antes de iniciar el pago, el operador puede elegir **Cancelar venta**.
3. Al confirmar, el servidor revisa oferta, precio y disponibilidad de la sucursal. Si algo cambió desde que se armó el carrito, señala el renglón y pide revisar el nuevo total.
4. CobraVoz conserva el detalle del carrito aceptado y genera el cobro CoDi conforme a la etapa.
5. El servidor confirma la transacción. Ventas muestra el origen **Caja**, la sucursal, los productos, las cantidades, los precios aplicados, el total del carrito, el importe liquidado y la referencia del pago.

### Cancelar una venta en caja

- **Antes de iniciar el pago.** Si el carrito tiene productos, **Cancelar venta** pide confirmar que se descartará. Al confirmar, limpia los artículos y deja Caja lista para atender al siguiente cliente. El carrito era un borrador, por lo que no se registra una venta, no se emite un cobro y las existencias no cambian. Si el operador vuelve atrás desde la confirmación, puede continuar con el mismo carrito.
- **Desde que se solicita el cobro.** La acción pasa a **Cerrar cobro**. Conservar la referencia del intento y aplicar la regla de conciliación y liberación de la reserva. Si se verifica un pago, prevalece la evidencia bancaria y se conserva su registro. El operador atiende una devolución mediante la resolución del pago correspondiente.

## Reglas de negocio

**Importes durante esta fase.** La fase actual es de pruebas a un centavo y, a la vez, medio productiva: el cobro CoDi sí se hace con el banco y queda conciliado. CobraVoz calcula y guarda el total de los productos (por ejemplo, $30.00 MXN), pero envía a Pey $0.01 MXN. El importe liquidado se registra por separado con su referencia bancaria. El servidor confirma el pago cuando la transacción coincide con ese centavo. Enviar a Pey el total del carrito queda para después de salir de esta fase. Al hacerlo se conserva el historial de los cobros y pagos ya registrados.

- El producto pertenece a un negocio. Existencias, precio propio y disponibilidad pertenecen a su oferta por sucursal. Caja usa las ofertas de la sucursal activa y autorizada.
- La sucursal de la venta queda fijada al iniciar el cobro. Cambiar de sucursal después no reubica el pago ni su efecto en existencias.
- Los importes se calculan en el servidor en centavos. El detalle aceptado conserva nombre, cantidad y precio unitario tal como se vendieron. Editar precio, renombrar o archivar un producto afecta ventas futuras.
- Los artículos con conteo comparten la misma disponibilidad por sucursal entre Caja y Menú. Al iniciar el pago se crea la reserva descrita abajo. Los artículos de disponibilidad manual se validan antes del cobro.
- Una transacción verificada se imputa una sola vez. Un segundo pago distinto para el mismo cobro se conserva como movimiento en revisión y no duplica el detalle de venta ni el descuento de existencias. Pey documenta que un QR vigente puede recibir varios pagos, aun con monto fijo. [Webhook de pagos QR de Pey](https://docs.pey.mx/docs/webhooks/codi/qr/).
- Un importe dictado o capturado a mano conserva su flujo de cobro. La entrada **Cobrar productos** añade el desglose cuando se usa el carrito. Un pedido de caja que requiere preparación puede usar la pantalla del PRD 02.

## Reserva de inventario y pagos tardíos

| Estado del cobro | Qué pasa con la reserva |
| --- | --- |
| Se inicia el pago | Apartar las unidades de forma atómica en la sucursal antes de emitir el cobro. El carrito conserva su total aceptado y la reserva tiene una vigencia comercial de 10 minutos para el piloto. |
| Se confirma el pago y la reserva sigue activa | Consumir la reserva una sola vez. Esta regla también aplica si, al revisar el vencimiento, la consulta confirma que el pago ya se liquidó. |
| Vence el plazo comercial o se cierra el cobro desde la app | Consultar a Pey antes de liberar. Si la consulta es concluyente y el cobro no tiene pago liquidado, parcial ni en procesamiento, liberar las unidades una vez y cerrar el intento en CobraVoz. El cierre local delimita la reserva comercial. La posibilidad de que el instrumento siga aceptando pagos depende del método. |
| La consulta falla, es inconclusa o hay un pago parcial o en procesamiento | Mantener la reserva mientras se reintenta la conciliación. Mostrar el estado al operador y señalar para revisión los casos que sigan sin resolverse. |
| Llega un pago después de liberar la reserva | Registrar el importe recibido y su referencia como **Pago recibido · En revisión**. El operador verifica existencias en la misma sucursal. Si puede surtir, confirma la asignación de las unidades de forma atómica y continúa el pedido. Si ya no puede surtir, coordina la devolución con el cliente y conserva la evidencia del pago y de la devolución cuando se complete. |

La conciliación, la liberación y el consumo deben aplicar transiciones atómicas e idempotentes. Un webhook y la tarea de vencimiento que coincidan deben dejar la reserva en un solo estado final. Una transacción en revisión se muestra en el historial y requiere resolución antes de que se descuente inventario adicional, se inicie la preparación o se acredite una venta conciliada.

La consulta de un QR devuelve sus transacciones y el enlace informa su estado de pago. [Consultar transacciones de un QR en Pey](https://docs.pey.mx/docs/api/get-co-di-qr-transactions/) y [estados del enlace de pago](https://docs.pey.mx/docs/webhooks/payment-link/status-update/).

## Criterios de aceptación

| ID | Prueba | Resultado esperado |
| --- | --- | --- |
| CA-01 | Crear un producto y asignarlo a dos sucursales. Cambiar la foto y agotar el producto en una. | La foto cambia en ambas. Solo el local agotado bloquea su venta. |
| CA-02 | Vender dos productos desde Caja con un total de $30.00 y liquidar el cobro de prueba de $0.01. | La venta conserva los renglones, el total de $30.00 y la sucursal correcta. El pago verificado conserva $0.01 y su referencia. |
| CA-03 | Intentar cobrar la última unidad desde dos sesiones de la misma sucursal. | Una sola puede reservarla. La otra ve que la unidad ya no está disponible antes de pagar. |
| CA-04 | Reprocesar el evento de una transacción ya conciliada. | Hay una sola venta y un solo consumo de la reserva. |
| CA-05 | Recibir un segundo pago distinto para un cobro ya conciliado. | Se conserva el pago adicional en revisión. Se entrega un solo pedido y se cambia el stock una sola vez. |
| CA-06 | Cambiar el precio de un producto después de cobrar. | La venta histórica conserva su precio original. |
| CA-07 | Acceder a Caja o a Ventas desde otro negocio o desde una sucursal sin permiso. | El servidor impide el acceso y las mutaciones. |
| CA-08 | Vence la reserva de la última unidad. Pey no muestra un pago liquidado, parcial ni en proceso. | La unidad se puede vender otra vez. Reprocesar el vencimiento no libera otra unidad. |
| CA-09 | Vence la reserva con la consulta de Pey caída o incierta, o con el pago en procesamiento. | La reserva permanece y el cobro queda visible para conciliación o revisión. |
| CA-10 | Una segunda compra toma la última unidad y después llega el pago del primer cobro. | El primer pago se registra en revisión. No desplaza la segunda compra ni dispara una entrega automática. |
| CA-11 | El webhook de pago y la revisión de vencimiento coinciden. | La unidad se consume o se libera una sola vez. Si el pago se confirma después de la liberación, entra a revisión. |
| CA-12 | Agregar productos y confirmar **Cancelar venta** antes de iniciar el pago. | El carrito queda vacío, Caja queda lista para una nueva venta y no se genera un cobro, un movimiento en Ventas ni un cambio de stock. |
| CA-13 | Abrir y cerrar la confirmación de cancelación sin aceptar, y luego iniciar el cobro. | El carrito conserva sus renglones. Una vez iniciado el cobro, el cierre sigue la conciliación y reserva del cobro emitido. |

**Medición del piloto.** Medir el tiempo desde el primer artículo seleccionado hasta que aparece el QR, y registrar cuántas ventas con carrito requieren corregir el total antes de cobrar. La primera medición con banco está en la verificación de esta entrega.

**Propuestas para el piloto.** Una taquería, una sucursal y cinco artículos, incluido un combo. Una segunda sucursal de prueba permite validar precios, existencias e identidad de sucursal aunque la demo muestre una sola.

## Verificación de la entrega

El menú público, el enlace, WhatsApp y las comandas pertenecen al PRD 02. Esta entrega deja el catálogo, la oferta por sucursal y la venta en caja. El cobro por voz y el QR de mostrador no cambian.

### Todavía no

- Enviar a Pey el total del carrito en lugar del centavo. Queda para después de salir de esta fase de pruebas. Hoy el cobro es real: el banco liquida $0.01 y Ventas guarda aparte el total del carrito como importe solicitado.

No hay pantalla para surtir o devolver un pago en revisión. El negocio no tiene un segundo departamento que revise el pago antes de seguir con el pedido. Ese pago se conserva en el historial como **Pago recibido · En revisión** y no abre otra acción.

La foto ya se vio en la ficha compartida: la misma imagen de «Combo pastor» carga para Principal y Norte, sin cambiar el precio ni el agotado de cada una. El almacenamiento local quedó encendido y el bucket privado `product-photos` existe.

La medición ya se guarda. En local, una venta de Principal mostró **Hasta el QR** en 3 s y **Correcciones del total** en 0. Cancelar el carrito antes de cobrar dejó el total en $0.00 y no creó un cobro.

El 9 de diciembre de 2026 se recorrió una venta real hasta el pago. Ventas la dejó en **Pagado**: origen Caja, sucursal Principal, referencia `CV-650DBE19`, referencia numérica `9343955`, concepto «Venta en caja» y método CoDi. El carrito fue Capuchino clásico (1 × $55.00) y Latte helado de caramelo (1 × $75.00). El total del carrito y el importe solicitado quedaron en $130.00. El importe recibido fue $0.01. Hasta el QR tardó 8 s y las correcciones del total fueron 0. El cobro es de las 23:47 y el pago y el registro, de las 23:48.

| Qué | Cómo se comprobó | Qué falta probar |
| --- | --- | --- |
| CA-01 · Mismo producto en dos sucursales | Prueba de base de datos, recorrido en el navegador y la foto compartida cargada en la ficha de Principal y Norte. | |
| CA-02 · Total del carrito y pago de $0.01 | Prueba de base de datos y la venta `CV-650DBE19`: carrito e importe solicitado de $130.00, importe recibido de $0.01, dos renglones y sucursal Principal. | |
| CA-12 y CA-13 · Cancelar antes de cobrar | Prueba del carrito y recorrido en el navegador: cancelar deja el total en $0.00. Luego el cobro abre el QR. | |
| Medición | Ventas muestra el tiempo hasta el QR y las correcciones del total. En local, 3 s y 0 correcciones. En la venta `CV-650DBE19`, 8 s y 0 correcciones. | |
| CA-03 a CA-11 · Reserva, segundo pago y vencimiento | Pruebas de base de datos, con reloj y consultas a Pey simuladas. | Repetir esos casos con un cobro real o con el almacenamiento y el banco del piloto, no solo con la base local. |
| Pago en revisión | El segundo pago y el pago tardío quedan registrados para revisión y no mueven el inventario otra vez. | No hay un segundo departamento que surta o devuelva. El pago permanece en el historial. |

## Referencias

- Flujo corto para capturar renglones y total. [Notas de Venta](https://notasdeventa.app/faq).
- Oferta digital y existencias por ubicación. [Creación de productos en Vendty](https://vendty.freshdesk.com/support/solutions/articles/204000042272-crear-nuevos-productos-en-el-pos) y [gestión de tiendas en Loyverse](https://help.loyverse.com/es/help/how-create-and-manage-multiple).
- Base aprobada de pagos, historial y conciliación. [PRD v1.0 de CobraVoz](https://chatgpt.com/library?file_id=libfile_6ce645589b348191ac70b04b2798a6c0&account_id=personal).
