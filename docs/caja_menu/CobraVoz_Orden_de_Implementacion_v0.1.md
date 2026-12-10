# CobraVoz · Orden de implementación

**Versión 0.1 · Plan de implementación vigente**

## Estado y siguiente paso

**Modo fila está implementado en main y su PRD quedó aprobado y congelado.** La prueba manual local confirmó dos anuncios completos y la prueba con CoDi real confirmó la recepción de pagos. En esa prueba, el QR estático funcionó con Santander. Con Banamex no funcionó.

**Siguiente paso.** El catálogo y la venta en caja ya están en main. El 9 de diciembre de 2026 un banco liquidó la venta `CV-650DBE19`: carrito de $130.00 e importe recibido de $0.01. Enviar a Pey el total del carrito, en lugar del centavo, queda para después de salir de esta fase de pruebas. Hoy el cobro es real y solo el importe enviado es de un centavo. Lo que sigue por construir es el menú público.

| Documento | Alcance |
| --- | --- |
| CobraVoz_PRD_01_Catalogo_y_Venta_en_Caja_v0.1.md | Catálogo por negocio, existencias por sucursal y cobro CoDi con detalle de productos. |
| CobraVoz_PRD_02_Menu_Publico_Pedidos_y_Comandas_v0.1.md | Un enlace público por negocio, selección de sucursal, pedido y pago móvil, WhatsApp antes de pagar y seguimiento hasta la entrega. |
| CobraVoz_PRD_03_Modo_Fila_v0.1.md | Terminal sonora con QR de importe abierto, atribución y manejo de varios pagos. |

## Secuencia recomendada

| Paso | Estado | Qué entregar | Evidencia para darlo por terminado |
| --- | --- | --- | --- |
| 0 · Verificar la base | Revisión del repositorio hecha. Pago del menú por validar. | Reutilizar negocios, sucursales, cobros, conciliación y Ventas. Probar el enlace de Pey desde el mismo celular, con QR CoDi y notificación directa como alternativas. | El pago de prueba de $0.01 se asocia al pedido correcto y se conserva su total original. Verificar la cuenta receptora y el estado confirmado del pago. |
| 1 · Modo fila | Cerrado para el alcance aprobado | QR estático, aviso visual y cola de voz. | Integrado en main. Pruebas local y real registradas en el PRD 03, incluida la observación de Santander y Banamex. |
| 2 · Catálogo por negocio | En main | Alta y edición de productos, asignación a sucursales, precio efectivo, disponibilidad y conteo opcional. | El mismo producto se muestra en dos sucursales con estados o precios diferentes. Cambiar su disponibilidad en una deja disponible la oferta de la otra. |
| 3 · Venta en caja | Recorrido real verificado | Carrito con cancelación antes del pago, cobro por el importe de prueba, reserva de 10 minutos cuando aplique y desglose en Ventas. | La venta `CV-650DBE19` conservó el total de $130.00 y el pago de $0.01. La reserva de la última unidad y el segundo pago siguen cubiertos por pruebas de base de datos. |
| 4 · Menú público y comandas | Pendiente | Enlace único por negocio, selección de sucursal publicada, número de WhatsApp antes del pago, enlace por pedido y tablero de preparación. Priorizar el enlace de Pey y evaluar QR y notificación CoDi. | El cliente paga, recibe un folio y puede recuperar el estado aunque cierre la página. El pago genera una sola comanda en la sucursal correcta. El operador puede preparar el aviso de WhatsApp cuando el pedido está listo. |

La validación de las opciones de pago del menú puede avanzar en paralelo al catálogo. El paso 4 requiere los productos de sucursal y las reglas de precio, reserva y conciliación verificadas en los pasos 2 y 3. Puede reutilizar el servicio de venta aunque las pantallas públicas y de caja sean distintas.

## Qué cambia respecto de la base v1.0

Los tres PRD proponen incrementos sobre los documentos aprobados. El punto de partida funcional incluye lo reportado por el equipo sobre varios negocios, sucursales, ventas, cobro por voz y QR de mostrador. Conviene cotejarlo con el sistema desplegado antes de estimar o migrar datos.

- La arquitectura v1.0 ya prevé varios pagos por QR para conservar evidencia de movimientos excepcionales. El cambio de modo fila es la **regla de acreditación**. En QR abierto, varias transacciones verificadas son ventas normales. En un cobro asociado a un total fijo, un segundo pago se conserva y revisa.
- Catálogo por negocio y existencias por sucursal agregan contexto de artículos al cobro. El precio y la sucursal se fijan cuando el cliente acepta el total. Las ventas históricas se siguen leyendo con la evidencia que ya tienen.
- En esta fase se cobra $0.01 MXN en Caja y en Menú, y se conserva el total original del carrito o pedido junto con el pago liquidado. La fase es de pruebas por el centavo y medio productiva porque el cobro CoDi sí se realiza. Enviar el total real queda para después de salir de esta fase.
- El pedido público amplía los orígenes del pago. Si se usa el enlace alojado de Pey, su identificador, referencia de pedido y eventos se incorporan a conciliación. El estado de pago sigue separado de la preparación y entrega.
- Las pruebas transversales cubren autorizaciones por negocio y sucursal, reintentos, duplicados, pagos tardíos, desconexión y arqueo por fecha efectiva del pago. La decisión de adoptar estos cambios precede a cualquier actualización de los documentos congelados.

## Alcance para la entrega del hackatón

La fecha oficial de cierre es el **12 de diciembre de 2026 a las 23:59, Hora Oficial del evento**. Las reglas piden una demo funcional y un video de hasta tres minutos que muestre un cobro CoDi completo y la reacción del proyecto. [Reglas del Hackatón México](https://hackatonmexico.com/reglas).

- **Demo principal propuesta.** Mostrar cobro por voz y Modo fila con el QR de mostrador de una sucursal. Para la prueba real de Modo fila, Santander es la opción que funcionó en el ensayo registrado. Mostrar los movimientos en Ventas.
- **Segunda historia si está verificada.** Una taquería, cinco productos, una sucursal y retiro en mostrador. Mostrar menú → pedido → pago CoDi → comanda → entrega.
- **Evidencia antes de presentar.** Confirmación visual, transacción única en Ventas y audio cuando aplique. La simulación de fallas y duplicados es útil para pruebas internas. El cobro presentado al jurado debe funcionar en el entorno exigido por el evento.

## Decisiones de piloto y validaciones pendientes

| Tema | Propuesta del borrador | Qué falta comprobar |
| --- | --- | --- |
| Catálogo | Precio base compartido, precio propio opcional por sucursal, paquete simple y conteo optativo. | Flujo de configuración y facilidad de uso para un comerciante que atiende solo. |
| Pedido público | Menú o catálogo por sucursal, retiro y comanda tras pago verificado. | Validar enlace de Pey primero y evaluar QR y notificación directa. Comprobar que el pago de prueba conserve el total original y verificar cuenta receptora, vigencia y conciliación tardía. |
| Audio y QR de mostrador | PRD 03 congelado y prueba real registrada. | Para la demo, usar una combinación de dispositivo y banco ya probada. |
| Estimación | Priorizar por evidencia y dependencias. | Inventario del código actual y capacidad disponible antes de asignar fechas por fase. |

## Documentos base

- [CobraVoz_PRD_v1.0.md](https://chatgpt.com/library?file_id=libfile_6ce645589b348191ac70b04b2798a6c0&account_id=personal).
- [CobraVoz_UX_Specification_v1.0.md](https://chatgpt.com/library?file_id=libfile_7d1570c91d7481919e75e94ac45e241a&account_id=personal).
- [CobraVoz_Architecture_Specification_v1.0.md](https://chatgpt.com/library?file_id=libfile_e9a536e4087c819197e71c234c092832&account_id=personal).
