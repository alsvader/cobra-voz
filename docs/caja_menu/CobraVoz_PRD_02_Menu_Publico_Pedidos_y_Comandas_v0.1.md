# CobraVoz · PRD 02 · Menú público, pedidos y comandas

**Versión 0.1 · Borrador para revisión**

## Problema y objetivo

Un cliente puede ver un menú y aun así depender del comerciante para pedir, saber cuánto debe y confirmar si puede recoger. El comercio tiene que volver a capturar pedidos que recibe por chat o teléfono. Este incremento permite pedir y pagar con CoDi desde el celular y que la sucursal reciba una orden accionable con el detalle de lo que debe preparar o surtir.

**Dependencia.** Usa los productos, precios y existencias por sucursal del PRD 01. El negocio comparte un único enlace público. La sucursal elegida determina qué productos se muestran, qué precios y existencias se usan y dónde se recoge el pedido.

## Publicación y pedido

| Paso | Experiencia de la primera versión |
| --- | --- |
| Publicar | Desde Productos, elegir las sucursales que habilitan su menú o catálogo, seleccionar artículos visibles y previsualizar cada oferta. La acción se llama **Publicar menú digital** o **Publicar catálogo digital** según el giro. CobraVoz asigna un único enlace público y un QR que abre ese mismo enlace. |
| Abrir | El cliente abre el enlace del negocio sin cuenta. Si hay una sola sucursal publicada, entra directo a su menú. Con dos o más, elige entre las publicadas con nombre y dirección. Si ninguna está publicada, el enlace informa que el menú está temporalmente indisponible. |
| Elegir | El cliente arma el carrito con el catálogo, precios y disponibilidad de la sucursal elegida. Los agotados se muestran como tales y quedan inhabilitados para pedir. El servidor valida la oferta y reserva los artículos con conteo al iniciar el pago. |
| Contacto | Antes de continuar al pago, el cliente captura su **número de WhatsApp**. Es obligatorio para un pedido del menú público. Se explica su uso con el texto «Lo usaremos para avisarte sobre este pedido». CobraVoz valida el formato, permite corregirlo antes de pagar y guarda el número en el pedido. |
| Pagar | CobraVoz crea un folio y un enlace de seguimiento del pedido antes de abrir el checkout. La primera opción es el enlace de Pey. También se evalúan QR CoDi y notificación CoDi al celular. El servidor confirma el pago. |
| Recoger | El cliente consulta el folio, resumen, estado y dirección en su enlace de seguimiento. Al confirmar el pago puede abrir WhatsApp para compartir el pedido con el negocio. Presenta el folio al recoger. |

El enlace público del negocio es estable. La publicación, el catálogo y la pausa de pedidos se controlan por sucursal. Una sucursal publicada con pedidos pausados mantiene su catálogo visible e informa que por el momento no acepta nuevos pedidos. El personal puede terminar los ya pagados. Si el cliente cambia de sucursal con productos en el carrito, se pide confirmar que se vaciará y se muestran los precios y existencias de la nueva sucursal. Cuando se inicia el pago, el pedido queda ligado a la sucursal elegida.

## Recuperar y compartir un pedido

- **Enlace de seguimiento.** El pedido se guarda antes de abrir el checkout y tiene un enlace que incluye un identificador de acceso impredecible, distinto del folio de mostrador. El regreso del checkout abre ese mismo enlace. La página consulta al servidor y muestra el estado vigente aunque el cliente cierre el checkout o la confirmación llegue más tarde.
- **Reabrir el pedido.** CobraVoz permite copiar el enlace antes y después del pago. Si el cliente vuelve al menú del negocio desde el mismo navegador y sigue disponible el registro local, puede abrir **Ver mi último pedido**. Un enlace guardado en WhatsApp u otro lugar permite abrirlo desde otro dispositivo. Si no queda una copia del enlace, el negocio puede ayudar a localizarlo desde su registro de pedidos.
- **Enviar pedido por WhatsApp.** Una vez verificado el pago, mostrar esta acción para abrir un mensaje preparado con folio, sucursal, resumen, total del pedido, estado del pago y enlace de seguimiento. Si es un cobro de prueba, distinguir el total del pedido del importe liquidado. Usar el número de la sucursal si está configurado, con el número del negocio como respaldo. El cliente pulsa **Enviar** en WhatsApp. **Copiar enlace** sigue disponible cuando no hay WhatsApp configurado o el cliente prefiere otro medio.
- **Avisar que está listo.** Usar el número de WhatsApp capturado antes del pago para los avisos del pedido. Al pasar a **Listo**, el nuevo estado se muestra en el enlace de seguimiento. Comandas o Pedidos permite abrir un aviso de WhatsApp prellenado con el folio y enlace dirigido al número guardado en el pedido. El operador revisa y envía el texto. Si ya hay un chat iniciado por el cliente, puede responder ahí con el aviso. El pedido entra a Comandas cuando se concilia, independientemente de que se use esta acción.
- **Información compartida.** El enlace de seguimiento muestra los datos necesarios para recoger el pedido, como folio, artículos, sucursal y estado. Los datos de contacto y las referencias bancarias internas se mantienen en la vista autorizada del comercio.

## Comandas y pedidos por sucursal

| Estado operativo | Gastronomía | Ferretería, papelería y abarrotes | Transición |
| --- | --- | --- | --- |
| Confirmado | **Confirmadas** | **Recibidos** | Automática para el pedido público al verificar y conciliar el pago CoDi. |
| En preparación | **En preparación** | **En surtido** o **En preparación** | El personal inicia el trabajo. Puede pasar directamente a Listo si el pedido ya se puede entregar. |
| Listo | **Listas para entregar** | **Listos para recoger** | El personal termina de preparar o surtir. |
| Entregado | **Entregadas** | **Entregados** | El personal entrega el pedido y registra la hora. |

- Vista propuesta en columnas para tablet y pestañas para celular. Cada tarjeta muestra folio, artículos, cantidades, hora de ingreso o tiempo de espera, origen e indicador **Pago confirmado**. Usar un botón para avanzar desde la tarjeta y dar prioridad al pendiente más antiguo.
- **Comandas** se muestra en gastronomía y **Pedidos** en comercio general. El estado de pago y el estado de entrega se conservan por separado. Cambiar una etapa de preparación no cambia el pago.
- Una venta de Caja puede entrar a la misma pantalla si el operador indica que requiere preparación. Un pedido de mostrador entregado al cobrar se consulta desde Ventas.
- Un pedido pendiente, vencido sin confirmación o en revisión se puede consultar desde el detalle o una lista de seguimiento. La cola que prepara productos empieza con pedidos conciliados.

## Opciones de pago del menú

| Opción | Prioridad y recorrido |
| --- | --- |
| **Enlace de Pey** | Primera opción del piloto. El cliente abre el enlace del pedido y completa el pago desde su celular. |
| **QR CoDi** | Alternativa a evaluar para un cobro de un pedido específico. Probar el recorrido cuando el QR se muestra en otro dispositivo y verificar si los bancos de la demo admiten pagarlo desde el mismo celular. |
| **Notificación CoDi directa** | Alternativa a evaluar. El cliente indica su número de celular y autoriza la solicitud de cobro desde su app bancaria. |

## Reglas de pago y excepciones

**Importes durante esta fase.** La fase actual es de pruebas a un centavo y, a la vez, medio productiva: el cobro CoDi sí se hace con el banco y queda conciliado. CobraVoz calcula y guarda el total de los productos (por ejemplo, $30.00 MXN), pero envía a Pey $0.01 MXN. El importe liquidado se registra por separado con su referencia bancaria. El servidor confirma el pago cuando la transacción coincide con ese centavo. Enviar a Pey el total del pedido queda para después de salir de esta fase. Al hacerlo se conserva el historial de los cobros y pagos ya registrados.

- Generar el cobro con los renglones y el total aceptados. Para enlaces de Pey, guardar su identificador junto con la referencia interna del pedido. Pey documenta un webhook con estado del enlace, referencia y transacciones. Verificar firma, cuenta o credencial autorizada, método CoDi, referencia e importe enviado a Pey antes de acreditar. El regreso del cliente desde el checkout sirve para mostrar el estado del servidor. [Crear enlace de pago](https://docs.pey.mx/docs/api/create-payment-link/) y [webhook del enlace](https://docs.pey.mx/docs/webhooks/payment-link/status-update/).
- Validar cada opción con la credencial y la cuenta receptora previstas para el piloto. Comprobar la experiencia en el mismo celular para el enlace y la notificación, y el dispositivo de escaneo para el QR. Guardar el folio y el total original del pedido cuando se cambie de método. Solo puede haber un intento vigente por pedido. Antes de reemplazarlo, confirmar su estado y que es seguro iniciar otro. [Solicitud CoDi al celular](https://docs.pey.mx/docs/api/create-push-notification/).
- Un intento vigente se reutiliza cuando el cliente recarga o vuelve a abrir su pedido. Ante un resultado incierto al crear el cobro, se recupera o concilia el intento antes de exponer otro. Una entrega de webhook duplicada no crea otra comanda, venta ni consumo de stock.
- La vigencia de la reserva y las decisiones de liberación o conciliación siguen el PRD 01. El plazo comercial del pedido no implica que el método de pago deje de aceptar pagos. Si el pago se verifica con la reserva todavía activa, se puede confirmar el pedido. Si la reserva ya se liberó, guardar la transacción como **Pago recibido · En revisión**. El pedido entra a cocina solo cuando el operador confirma que se puede surtir y vuelve a asignar las unidades.

## Criterios de aceptación

| ID | Prueba | Resultado esperado |
| --- | --- | --- |
| MP-01 | Abrir el mismo enlace con cero, una y dos sucursales publicadas. | El cliente ve un aviso de indisponibilidad, entra directo al menú cuando solo hay una o elige entre las publicadas cuando hay varias. Solo se muestran artículos habilitados para el público. El carrito toma el precio y el stock de la sucursal elegida. |
| MP-02 | Hacer un pedido de tres renglones por $30.00 y pagar $0.01 con CoDi desde el enlace de Pey. Ejecutar el mismo caso al evaluar QR y notificación. | Una venta conciliada y una sola comanda en la sucursal correcta. El pedido conserva sus renglones y $30.00. La transacción conserva $0.01 y su referencia. |
| MP-03 | Volver del checkout sin pago verificable o enviar una notificación repetida. | El regreso muestra el estado real. El evento repetido no duplica la venta ni la comanda. |
| MP-04 | Avanzar el pedido hasta Entregado. | El comercio dispone de marcas de tiempo y el cliente ve el progreso en su página. El pago conserva su confirmación. |
| MP-05 | Pausar pedidos nuevos con una comanda ya en preparación. | El menú sigue visible e indica la pausa. El personal puede terminar y entregar la comanda existente. |
| MP-06 | Una compra en caja deja sin stock un artículo que sigue en un carrito público. | Al intentar pagar, el cliente recibe un aviso con el artículo afectado antes de que se emita el cobro. |
| MP-07 | Recibir un pago después de vencer el pedido y liberar el stock. | La evidencia bancaria queda registrada y se abre una incidencia. El pedido no entra automáticamente a cocina. |
| MP-08 | Cerrar el checkout antes de regresar a CobraVoz y dejar que se confirme el pago. Después abrir el menú en el mismo navegador o usar el enlace guardado en otro dispositivo. | Se abre el mismo pedido con su estado actualizado. El pago genera una sola comanda aunque el cliente haya cerrado la página. |
| MP-09 | Compartir por WhatsApp un pedido pagado con número de sucursal y repetir el caso con el número general como respaldo. | El chat correcto abre con el texto preparado y el enlace de seguimiento. El cliente decide si lo envía. |
| MP-10 | Marcar una comanda como lista y abrir el aviso de WhatsApp. | El enlace vigente muestra **Listo**. El mensaje se prepara para el número capturado en el checkout y el operador decide si lo envía. |
| MP-11 | Intentar cambiar de sucursal con el carrito lleno y luego con un pago iniciado. | El cambio previo al pago pide confirmar que se vaciará el carrito. Un pedido con cobro iniciado conserva su sucursal. |
| MP-12 | Continuar al pago con el número de WhatsApp vacío o con formato inválido. Después corregirlo y continuar. | Se señala el campo y no se emite un cobro mientras el dato sea inválido. Al continuar, el contacto queda asociado al pedido y es visible para personal autorizado en Comandas o Pedidos. |

**Medición del piloto.** Medir cuántos pedidos con pago verificado aparecen en la sucursal correcta, tiempo entre confirmación y aparición en Comandas, y tiempo entre Listo y Entregado. El recorrido de demo usa una taquería con retiro en mostrador y cinco productos.

**Evolución posible.** Envío a domicilio, mesas identificadas, impresión de cocina, notificaciones automáticas al cliente y elaboración por estaciones.

## Referencias

- Publicación de menú por enlace y QR, pedidos por WhatsApp y seguimiento por etapas como referencias. [Menú digital de OlaClick](https://olaclick.com/es/menu-digital/), [pedidos por WhatsApp](https://olaclick.com/es/sistema-de-pedidos-whatsapp/) y [códigos QR](https://olaclick.com/es/codigo-qrs/).
- Apertura de chat con texto preparado. [Ayuda de WhatsApp](https://faq.whatsapp.com/5913398998672934/).
- Pedido desde menú QR. [Meniu](https://meniuapp.com/es/qr).
- Pedidos de catálogo y estados adaptables. [Kyte · Pedidos en línea](https://docs.kyteapp.com/es/articles/9000723-como-recibir-pedidos-online) y [Kyte · Estados](https://docs.kyteapp.com/es/articles/7861156-activa-el-estado-del-pedido).
- Seguimiento para cliente y comercio. [Pistacho](https://www.pistacho.app/producto/gestion-de-ventas-y-clientes).
- Tiempo, preparación y entrega. [Control de Mi Restaurante](https://controldemirestaurante.com/funciones/pantalla-de-cocina/).
