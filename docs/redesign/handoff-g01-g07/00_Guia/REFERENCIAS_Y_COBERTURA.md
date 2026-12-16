# Referencias visuales normativas y matriz de cobertura

Las 20 láminas high-fidelity aprobadas son los PNG en 06_Grupos. Cada archivo puede mostrar múltiples superficies y/o dispositivos. Para estados sin mockup, aplicar el SPEC y sistema, preservar UI funcional. Los screenshots de 03_Auditoria_UX son baseline, no objetivo. En 04_Estrategia/TRES_DIRECCIONES_VISUALES.png, solo columna C como exploración estética; nunca sustituye G01. El PNG histórico de Inicio está excluido de referencia activa.

## G01 — Inicio y AppShell
- Superficies: S04–05 /inicio; voz integrada, navegación y contexto compartidos
- Directorio: `06_Grupos/G01_HOME/`
- SPEC y concepto: INICIO_SPEC.md; IA_HOME_CONCEPT.md
- Láminas: INICIO_MOBILE.png (vigente, resumen primero); INICIO_TABLET.png; INICIO_DESKTOP.png
- Baseline: SCREENSHOTS/inicio/
- Dependencias: base común

## G02 — Cobros y retornos
- Superficies: S06–09 /cobro/confirmar, /cobro/[id]; S30–31 /enlace/pago-completado, /enlace/pago-cancelado
- Directorio: `06_Grupos/G02_COBROS/`
- SPEC y concepto: COBROS_SPEC.md; COBROS_CONCEPT.md
- Láminas: COBROS_FLUJO_PRINCIPAL.png; COBROS_ESTADOS.png
- Baseline: SCREENSHOTS/cobro/ y pagos/
- Dependencias: G01

## G03 — Mostrador / Modo Fila
- Superficies: S10 /mostrador
- Directorio: `06_Grupos/G03_MOSTRADOR/`
- SPEC y concepto: MOSTRADOR_SPEC.md; MOSTRADOR_CONCEPT.md
- Láminas: MOSTRADOR_MOBILE.png; MOSTRADOR_TABLET.png; MOSTRADOR_DESKTOP.png
- Baseline: SCREENSHOTS/mostrador/
- Dependencias: G01

## G04 — Caja POS
- Superficies: S11 /caja
- Directorio: `06_Grupos/G04_CAJA/`
- SPEC y concepto: CAJA_SPEC.md; CAJA_CONCEPT.md
- Láminas: CAJA_MOBILE.png; CAJA_TABLET.png; CAJA_DESKTOP.png
- Baseline: SCREENSHOTS/caja/
- Dependencias: G01, G02, G05 (contratos)

## G05 — Productos, categorías, inventario y menú
- Superficies: S12–18 /productos, /productos/categorias, /productos/nuevo, /productos/[id], /productos/menu, /productos/menu/vista
- Directorio: `06_Grupos/G05_PRODUCTOS/`
- SPEC y concepto: PRODUCTOS_SPEC.md; PRODUCTOS_CONCEPT.md
- Láminas: PRODUCTOS_LISTADOS.png; PRODUCTOS_MOBILE.png; PRODUCTOS_FICHA.png; PRODUCTOS_MENU.png
- Baseline: SCREENSHOTS/productos/
- Dependencias: G01

## G06 — Menú público, carrito y seguimiento
- Superficies: S19–21 /m/[codigo], /pedido/[token]
- Directorio: `06_Grupos/G06_MENU_PUBLICO/`
- SPEC y concepto: MENU_PUBLICO_SPEC.md; MENU_PUBLICO_CONCEPT.md
- Láminas: MENU_PUBLICO_MOBILE.png; MENU_PUBLICO_AMPLIO.png; MENU_PUBLICO_SEGUIMIENTO.png (solo dos pantallas derechas normativas para seguimiento)
- Baseline: SCREENSHOTS/menu-publico/
- Dependencias: G02, G05

## G07 — Comandas
- Superficies: S22 /comandas
- Directorio: `06_Grupos/G07_COMANDAS/`
- SPEC y concepto: COMANDAS_SPEC.md; COMANDAS_CONCEPT.md
- Láminas: COMANDAS_DESKTOP.png; COMANDAS_ADAPTATIVO.png
- Baseline: SCREENSHOTS/comandas/
- Dependencias: G01, G06 (contratos)

