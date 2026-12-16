# Matriz funcional y de evidencia

Base transversal: permisos y contexto, carga/error/vacío, foco/teclado/zoom, 320/390/768/1024/1440, no regresiones en rutas existentes, importes y estado verificados. Cada caso debe tener prueba reproducible y resultado PASS/FAIL/BLOCKED/NOT_APPLICABLE con justificación.

## G01 — Inicio y AppShell
- Superficies: S04–05 /inicio; voz integrada, navegación y contexto compartidos
- Casos: Capturas mobile/tablet/desktop, cambio de contexto, 320px, voz sin permiso, carga/error/vacío, selector Cobrar, accesos existentes, resumen real y nav contextual.
- Evidencias: INICIO_MOBILE.png (vigente, resumen primero); INICIO_TABLET.png; INICIO_DESKTOP.png. Registrar captura real correspondiente a cada región pertinente.

## G02 — Cobros y retornos
- Superficies: S06–09 /cobro/confirmar, /cobro/[id]; S30–31 /enlace/pago-completado, /enlace/pago-cancelado
- Casos: Capturas confirmación QR/notificación/enlace, esperando, confirmado, expirado, error/consulta, cierre y ambos retornos; pago con $ comercial distinto de solicitado/recibido, datos ausentes, radio teclado/campo teléfono, doble envío, confirmación tardía y flujo sin conexión.
- Evidencias: COBROS_FLUJO_PRINCIPAL.png; COBROS_ESTADOS.png. Registrar captura real correspondiente a cada región pertinente.

## G03 — Mostrador / Modo Fila
- Superficies: S10 /mostrador
- Casos: Capturas tres formatos, QR quiet zone, último pago y lista, vacío/error, impresión, sonido bloqueado/activado, dos pagos iguales seguidos con identificadores distintos, recarga y contexto.
- Evidencias: MOSTRADOR_MOBILE.png; MOSTRADOR_TABLET.png; MOSTRADOR_DESKTOP.png. Registrar captura real correspondiente a cada región pertinente.

## G04 — Caja POS
- Superficies: S11 /caja
- Casos: Capturas catálogo/venta mobile, tablet/desktop, vacío/cancelación, búsqueda sin perder carrito, cantidad/stock, QR directo, resultado/retorno y no doble emisión.
- Evidencias: CAJA_MOBILE.png; CAJA_TABLET.png; CAJA_DESKTOP.png. Registrar captura real correspondiente a cada región pertinente.

## G05 — Productos, categorías, inventario y menú
- Superficies: S12–18 /productos, /productos/categorias, /productos/nuevo, /productos/[id], /productos/menu, /productos/menu/vista
- Casos: Capturas lista mobile/tablet/desktop, categorías, alta, ficha, stock, gestión menú/vista previa; pruebas crear/editar/validar, guardados independientes, contexto/sucursal/asignación, casos sin foto, precio particular/base, stock activo/inactivo, disponibilidad y publicación.
- Evidencias: PRODUCTOS_LISTADOS.png; PRODUCTOS_MOBILE.png; PRODUCTOS_FICHA.png; PRODUCTOS_MENU.png. Registrar captura real correspondiente a cada región pertinente.

## G06 — Menú público, carrito y seguimiento
- Superficies: S19–21 /m/[codigo], /pedido/[token]
- Casos: Capturas menú/carrito mobile, tablet/desktop, seguimiento espera/confirmado, sucursal, menú inválido/pausado/vacío, error WhatsApp, pago, recuperación de token, cantidades coherentes, datos privados y avance G07.
- Evidencias: MENU_PUBLICO_MOBILE.png; MENU_PUBLICO_AMPLIO.png; MENU_PUBLICO_SEGUIMIENTO.png (solo dos pantallas derechas normativas para seguimiento). Registrar captura real correspondiente a cada región pertinente.

## G07 — Comandas
- Superficies: S22 /comandas
- Casos: Capturas desktop y tablet/mobile, cuatro etapas y múltiples tickets, selector/scroll/foco, cambio etapa y atajo si soportado, error/reintento, vacío, contexto, seguimiento G06 actualizado, sin mezcla de pago y preparación.
- Evidencias: COMANDAS_DESKTOP.png; COMANDAS_ADAPTATIVO.png. Registrar captura real correspondiente a cada región pertinente.

