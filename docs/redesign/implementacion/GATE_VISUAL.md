# Gate visual G01–G07

Fecha: 16 de diciembre de 2026. SHA `b9ab813`. Servidor `next dev` en `http://localhost:3000` (el proceso de producción del 12 de diciembre no se usó). Viewport CSS: 320×800, 390×844, 768×1024, 1024×768, 1440×900. DPR del navegador de Playwright, zoom 100 %. Fixture local «Café Central» / «Centro», cuatro productos, menú publicado. No se emitió un cobro.

Capturas: `docs/redesign/implementacion/evidencia/gate/b9ab813/`. Script: `docs/redesign/implementacion/evidencia/capture-gate.mjs`. Las láminas no se modificaron.

El badge «N» de `next dev` tapa la esquina inferior izquierda. No forma parte de la UI y no aparece en `next start`.

## Comparación

| Grupo | Lámina | Captura de referencia | Resultado |
|---|---|---|---|
| G01 | `INICIO_MOBILE.png`, `INICIO_TABLET.png`, `INICIO_DESKTOP.png` | `390-inicio`, `768-inicio`, `1440-inicio`, `390-inicio-cobrar` | En el teléfono el resumen va primero; en ancho, cobro a la izquierda y resumen a la derecha. Contexto Café Central / Centro. Atajos Caja, Mostrador, Comandas y Productos. |
| G02 | `COBROS_FLUJO_PRINCIPAL.png`, `COBROS_ESTADOS.png` | `390-cobro-confirmar`, `1440-cobro-confirmar` | Confirmar importe en la columna enfocada. Importe comercial, MXN, métodos Código QR / Notificación / Enlace. No se capturó espera ni pago: el fixture no emitió cobro. |
| G03 | `MOSTRADOR_MOBILE.png`, `MOSTRADOR_TABLET.png`, `MOSTRADOR_DESKTOP.png` | `390-mostrador`, `1440-mostrador` | QR real, pasos, imprimir, último pago y pagos recientes. El aviso «QR de prueba» es del simulador local. |
| G04 | `CAJA_MOBILE.png`, `CAJA_TABLET.png`, `CAJA_DESKTOP.png` | `390-caja`, `1440-caja` | Búsqueda, categorías y venta al lado en ancho. Total comercial. Cobrar queda deshabilitado con el carrito vacío. |
| G05 | `PRODUCTOS_LISTADOS.png`, `PRODUCTOS_MOBILE.png`, `PRODUCTOS_FICHA.png`, `PRODUCTOS_MENU.png` | `1440-productos`, `390-productos`, `1440-inventario`, `1440-ficha`, `1440-categorias`, `1440-menu`, `1440-vista` | Tabla y filas con precio base. Inventario de Centro: 48, 12, sin control y 0 Agotado. Ficha en dos columnas. Un enlace, estado Publicado y vista previa que no genera pedidos. |
| G06 | `MENU_PUBLICO_MOBILE.png`, `MENU_PUBLICO_AMPLIO.png`, `MENU_PUBLICO_SEGUIMIENTO.png` | `390-menu-publico`, `390-menu-publico-pedido`, `1440-menu-publico` | Catálogo y pedido juntos en ancho. En el teléfono, Ver pedido abre la revisión con Volver al menú, precio unitario y subtotal. Seguimiento no se capturó: no hubo pedido. |
| G07 | `COMANDAS_DESKTOP.png`, `COMANDAS_ADAPTATIVO.png` | `390-comandas`, `1440-comandas` | Cuatro etapas en cero. El vacío no trae tarjetas. |

## Diferencias

No hay P0. No hay P1 de jerarquía, importe o flujo.

P2, documentados y no corregidos en este corte:

- Sin fotos de producto: el fixture no subió archivos. El recuadro neutro es el fallback de la spec.
- Una sola sucursal, así que la tabla dice «1 sucursal» y no el «2» de la lámina.
- El menú muestra «Quedan N» cuando la oferta cuenta unidades. La lámina no lo dibuja; la spec lo permite si la fuente existe.
- Cobrar y Pagar con CoDi deshabilitados conservan el color primario con opacidad. No disparan la acción.
- Comandas vacías no dibujan el cuerpo de columna de la lámina poblada.
- Confirmación, espera, pago y seguimiento quedan sin captura de estado lleno.

## Aprobación

Listo para revisión del Product Owner. No se declara equivalencia visual ni producción. El badge de desarrollo y los estados sin pedido quedan fuera de esta evidencia.
