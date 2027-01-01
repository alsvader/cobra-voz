# CobraVoz — Developer Handoff v2.0 (G01–G10)

> Actualización de ejecución: [G07 Comandas cerrado](06_Grupos/G07_COMANDAS/CIERRE.md). El contenido original de este handoff se conserva como referencia histórica.

**F08 · 16 diciembre 2026 · Paquete integral para repositorio · F09 pendiente de ejecución**
Sustituye operativamente handoff parcial G01–G07, que queda histórico sin eliminar. 29 PNG congelados, 31 superficies más landing preservada, documentos, auditoría anterior y recuperación. 7/7 implementaciones previas no conformes, 43 diferencias (38 P1, 5 P2), 9/33 regiones sin verificar. G08–G10 no auditadas anteriormente. No se modificó la app ni ejecutaron pruebas de implementación de esta versión.
## Instalar
Extraer ZIP y copiar **todos los contenidos de CobraVoz_Developer_Handoff_v2.0** a docs/redesign/handoff-v2/. Conservar handoff-g01-g07, implementacion y auditoria-implementacion-g01-g07. En la raíz del paquete ejecutar shasum -a 256 -c MANIFEST_SHA256.txt o equivalente. No instalar imágenes como UI.
Punto de entrada único: **10_Prompts/PROMPT_MASTER.md**. PO instruye al agente principal a iniciar F09. Lee README y documentos requeridos; no confundir diseño congelado con implementación aprobada. Antes de cambios dependientes, G01/base pasan revisión independiente y checkpoint visual del PO.
## Orden de lectura
1. 00_Guia/DEVELOPER_HANDOFF.md, DECISIONES_DE_CORTE.md, PROCEDENCIA.md, REFERENCIAS_Y_COBERTURA.md, SCREEN_REDESIGN_TRACKER.md.
2. 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md + IMPLEMENTATION_ORDER.md + REPO_ROUTE_COMPONENT_MAP.md.
3. 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, informe, matriz y PLAN_RECUPERACION_Y_GATES.md; comparativas, originales y estados faltantes.
4. 05_Sistema_Diseno, 06_Grupos (SPEC y PNG), 07_Revision_Integral; 01–04 y 12_PRD contexto y requisitos; reconciliar fuentes principales del repo (SOURCE_OF_TRUTH).
5. 11_QA (protocolo, matriz de 131 criterios iniciales y plantillas), 10_Prompts (Lead y grupos, QA, integración y validación).
## Regla central
High-fidelity es objetivo visual de composición, no inspiración ni imagen embebida. Reglas reales, decisiones PO y SPEC/sistema mandan sobre errores de raster; no autorizan simplificar. Cada grupo requiere capturas reales comparables, pruebas, revisión independiente, trazabilidad y recaptura posintegración. Sin browser/visión/datos seguros o evidencia: BLOCKED. No autoaprobar, desplegar, push ni pagos reales.
## Árbol
00 guía; 01 contexto; 02 investigación; 03 auditoría UX F02; 04 estrategia; 05 sistema; 06 grupos (solo referencias vigentes); 07 revisión integral F07; 08 auditoría implementación (247 archivos originales + dictamen/prompt); 09 ejecución; 10 prompts; 11 QA; 12 PRD; 13 histórico NO NORMATIVO (no usar como fuente activa).
La auditoría conserva links históricos al repositorio y referencias internas. Los paths de código/capturas allí descritos son procedencia histórica, no nuevas rutas del paquete. Originales oficiales de marca y requerimientos técnicos que no están en este entorno deben leerse del repo real. El ZIP no certifica funcionamiento.

## Actualización de producto: catálogo e inventario
El [PRD de unificación de productos e inventario](12_PRD/CobraVoz_PRD_04_Unificacion_Productos_Inventario.md) prevalece sobre indicaciones anteriores que separen ambos listados. Para ejecutarlo, usa el [prompt de implementación](10_Prompts/PROMPT_UNIFICACION_PRODUCTOS_INVENTARIO.md). Las referencias visuales anteriores siguen siendo útiles para el sistema de diseño, pero no determinan la estructura funcional sustituida por el PRD.

## Actualización de producto: alta adaptable y precio por sucursal
El [PRD de alta de producto y precio por sucursal](12_PRD/CobraVoz_PRD_05_Alta_Producto_Precio_Sucursal.md) especifica la mejora del formulario y complementa el PRD de unificación. Usa el [prompt de implementación](10_Prompts/PROMPT_ALTA_PRODUCTO_PRECIO_SUCURSAL.md) para ejecutarlo.

## Actualización de producto: precio de compra y margen
El [PRD de costo y margen](12_PRD/CobraVoz_PRD_06_Costo_y_Margen.md) agrega el precio de compra por producto y el margen por sucursal, y congela el costo en cada venta. **Implementado**: no requiere prompt de ejecución. En la interfaz el costo se llama «Precio de compra» y el precio base «Precio de venta»; en código y base siguen siendo `cost_cents` y `base_price_cents`.
