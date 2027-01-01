# Bugs Encontrados

- [ ] QR de mostrador. Banamex muestra al beneficiario y rechaza al confirmar, tanto con $0.01 como con $1.00. Santander pagó el mismo código y CobraVoz avisó. El QR es `ecd90adc-abec-46f8-bbe1-8a9ecdc4cf57`, `pey_qr_id` `35285bb9bf`, referencia `0` ya cifrada en el payload. Queda como descubrimiento. Primero probar este mismo QR en BBVA, HSBC y otros bancos. Solo después, generar un QR nuevo con una referencia distinta de `0`. Cambiar la constante no altera el código ya emitido. El aviso abre la venta solo si trae la referencia guardada en `counter_qrs`.
- [x] No se puede guardar la imagen del producto.
- [x] El input para subir la imagen del producto no es visible, tuve que adivinar que debo darle click en el texto "seleccionar archivo"
- [x] Después de salir de la pantalla de /caja si se quedó seleccionado algún producto con cantidad y entramos de nuevo a la página, aparecen los mismo datos.
- [ ] Hay que investigar los códigos de los bancos para poder identificar el banco emisor del cliente que realizó el pago.
- [ ] No existen Error Boundaries en toda la app.
- [x] Después de agregar un producto y regresar de nuevo para guardar uno nuevo, el campo de Nombre queda con el valor del último agregado.
- [x] Las categorías deberían de ser un catálogo. Si no encuentras una categoría la agregas tanto en su sección como al crear un nuevo producto.
- [ ] Hay que implementar standar web hooks https://github.com/standard-webhooks/standard-webhooks
- [ ] Una venta de caja que el operador mande a cocina, envío a domicilio, mesas, impresión y avisos automáticos.
- [ ] En productos (inventario) no hay forma de indicar si el producto tiene N cantidades en existencias, en dado caso que sea un producto con un stock.
- [x] En la página de /comandas me aparece una comanda que ya fue entregada ayer.

- [ ] Agregar input para capturar el nombre de la persona en el menú público.
- [ ] Crear modal lateral para mostrar el detalle de un pedido en comandas.
- [ ] Compras/proveedores, costo promedio ponderado, historial de costos, reporte de utilidad por periodo y margen en el listado.
 