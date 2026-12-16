# Referencias y cobertura — v2.0
29 PNG normativos en 06_Grupos, 31 superficies rediseñadas y S01 landing preservada (32 superficies, 26 rutas de inventario). El CSV REFERENCIAS_SHA256.csv fija identidad, dimensiones y regiones. Cada región debe acreditarse por separado. Láminas con múltiples pantallas no implican nueva ruta ni esto es una captura de app.
| Grupo | Familia | Superficies | Rutas auditadas | Dependencia |
|---|---|---|---|---|
| G01 | Inicio y AppShell | S04–05 | /inicio | Base |
| G02 | Cobros y retornos | S06–09, S30–31 | /cobro/confirmar; /cobro/[id]; /enlace/pago-completado; /enlace/pago-cancelado | G01 |
| G03 | Mostrador / Modo Fila | S10 | /mostrador | G01; contrato financiero G02 |
| G04 | Caja POS | S11 | /caja | G01 G02 G05 |
| G05 | Productos e inventario | S12–18 | /productos; /productos/categorias; /productos/nuevo; /productos/[id]; /productos/menu; /productos/menu/vista | G01; composición preview G06 a integrar |
| G06 | Menú público y seguimiento | S19–21 | /m/[codigo]; /pedido/[token] | G01 G02 G05 |
| G07 | Comandas | S22 | /comandas | G01 G06 |
| G08 | Ventas y detalle | S23–24 | /ventas; /ventas/[id] | G01 G02; evidencia G03/G04/G06 al integrar |
| G09 | Administración | S25–29 | /negocios; /negocios/nuevo; /sucursales; /sucursales/nuevo; /configuracion | G01; contrato de contexto compartido |
| G10 | Acceso, registro y offline | S02–03, S32 | /acceso; /registro; transversal PWA /cobro/[id] | G01 G02 G09; integración G06/G08 |
S01 /: conservar landing. S32 no es ruta añadida. S05 es interacción integrada Inicio. Para estados sin referencia propia se aplica SPEC. Capturas de auditoría, exploración C y PNG históricos no son objetivo.
## Láminas
- G01: [INICIO_DESKTOP.png](../06_Grupos/G01_HOME/INICIO_DESKTOP.png) — Inicio desktop: sidebar y dos paneles.
- G01: [INICIO_MOBILE.png](../06_Grupos/G01_HOME/INICIO_MOBILE.png) — Inicio mobile vigente: resumen primero, voz y operación; actividad y nav.
- G01: [INICIO_TABLET.png](../06_Grupos/G01_HOME/INICIO_TABLET.png) — Inicio tablet horizontal: rail y dos paneles.
- G02: [COBROS_ESTADOS.png](../06_Grupos/G02_COBROS/COBROS_ESTADOS.png) — Cuatro pantallas: verificación interrumpida, expirado, retorno enviado, retorno cancelado.
- G02: [COBROS_FLUJO_PRINCIPAL.png](../06_Grupos/G02_COBROS/COBROS_FLUJO_PRINCIPAL.png) — Tres pantallas: confirmación, espera QR, resultado verificado.
- G03: [MOSTRADOR_DESKTOP.png](../06_Grupos/G03_MOSTRADOR/MOSTRADOR_DESKTOP.png) — Mostrador amplio: QR/impresión y actividad.
- G03: [MOSTRADOR_MOBILE.png](../06_Grupos/G03_MOSTRADOR/MOSTRADOR_MOBILE.png) — Mostrador compacto; QR y pasos, pago, sonido, recientes.
- G03: [MOSTRADOR_TABLET.png](../06_Grupos/G03_MOSTRADOR/MOSTRADOR_TABLET.png) — Mostrador tablet horizontal: QR y pagos/sonido.
- G04: [CAJA_DESKTOP.png](../06_Grupos/G04_CAJA/CAJA_DESKTOP.png) — Desktop sidebar, grid catálogo y panel venta.
- G04: [CAJA_MOBILE.png](../06_Grupos/G04_CAJA/CAJA_MOBILE.png) — Dos vistas: catálogo mobile y venta actual independiente.
- G04: [CAJA_TABLET.png](../06_Grupos/G04_CAJA/CAJA_TABLET.png) — Tablet horizontal con rail, grid catálogo y panel venta.
- G05: [PRODUCTOS_FICHA.png](../06_Grupos/G05_PRODUCTOS/PRODUCTOS_FICHA.png) — Ficha producto, ofertas e inventario por sucursal.
- G05: [PRODUCTOS_LISTADOS.png](../06_Grupos/G05_PRODUCTOS/PRODUCTOS_LISTADOS.png) — Dos regiones: productos e inventario amplio.
- G05: [PRODUCTOS_MENU.png](../06_Grupos/G05_PRODUCTOS/PRODUCTOS_MENU.png) — Gestión de menú y preview (composición G06; no iframe obligatorio).
- G05: [PRODUCTOS_MOBILE.png](../06_Grupos/G05_PRODUCTOS/PRODUCTOS_MOBILE.png) — Tres vistas: productos, categorías y alta.
- G06: [MENU_PUBLICO_AMPLIO.png](../06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_AMPLIO.png) — Layout simultáneo catálogo y pedido.
- G06: [MENU_PUBLICO_MOBILE.png](../06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_MOBILE.png) — Dos vistas: menú y carrito.
- G06: [MENU_PUBLICO_SEGUIMIENTO.png](../06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_SEGUIMIENTO.png) — Solo dos pantallas derechas: pendiente y confirmado; izquierda contexto no normativo.
- G07: [COMANDAS_ADAPTATIVO.png](../06_Grupos/G07_COMANDAS/COMANDAS_ADAPTATIVO.png) — Dos vistas: tablet y mobile.
- G07: [COMANDAS_DESKTOP.png](../06_Grupos/G07_COMANDAS/COMANDAS_DESKTOP.png) — Kanban cuatro etapas desktop.
- G08: [VENTAS_DESKTOP.png](../06_Grupos/G08_VENTAS/VENTAS_DESKTOP.png) — Historial y detalle desktop, rutas independientes.
- G08: [VENTAS_MOBILE.png](../06_Grupos/G08_VENTAS/VENTAS_MOBILE.png) — Historial mobile y detalle independiente.
- G08: [VENTAS_TABLET.png](../06_Grupos/G08_VENTAS/VENTAS_TABLET.png) — Historial y detalle tablet, adaptados al ancho.
- G09: [ADMINISTRACION_ADAPTATIVO.png](../06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_ADAPTATIVO.png) — Desktop negocios y tablet configuración; sucursales derivan patrón.
- G09: [ADMINISTRACION_FORMULARIOS_CONFIG.png](../06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_FORMULARIOS_CONFIG.png) — Mobile: alta negocio, alta sucursal y configuración.
- G09: [ADMINISTRACION_LISTADOS.png](../06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_LISTADOS.png) — Mobile: negocios y sucursales.
- G10: [ACCESO_REGISTRO_ADAPTATIVO.png](../06_Grupos/G10_ACCESO_OFFLINE/ACCESO_REGISTRO_ADAPTATIVO.png) — Desktop acceso con error y tablet registro, dos pantallas.
- G10: [ACCESO_REGISTRO_MOBILE.png](../06_Grupos/G10_ACCESO_OFFLINE/ACCESO_REGISTRO_MOBILE.png) — Acceso y registro como rutas independientes.
- G10: [OFFLINE_ESTADOS.png](../06_Grupos/G10_ACCESO_OFFLINE/OFFLINE_ESTADOS.png) — Cobro pendiente sin conexión y fallback PWA centrado.
