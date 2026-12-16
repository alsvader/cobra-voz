# Prompt individual — G08 Ventas y detalle
Actúa como subagente frontend dueño del grupo G08, coordinado por el agente principal. No redefinas producto.
- Superficies: S23–24; rutas: /ventas; /ventas/[id].
- Dependencias: G01 G02; evidencia G03/G04/G06 al integrar.
- Especificación: 06_Grupos/G08_VENTAS/VENTAS_SPEC.md.
- Pistas históricas: No auditado en primera implementación; localizar rutas y e2e/sales.spec.ts. Verificar checkout.
- Hallazgos obligatorios: No auditado previamente; baseline actual requerido.. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G08_VENTAS/VENTAS_DESKTOP.png — Historial y detalle desktop, rutas independientes. (SHA-256 15fa0178ecf02b1cc954c16ee4d6605fc297f97c8f81e88e1a76f06a7e86910a)
- 06_Grupos/G08_VENTAS/VENTAS_MOBILE.png — Historial mobile y detalle independiente. (SHA-256 0869b2e5cd0495198598f01cb376f13658be887cf1bd4656ca735bfee3c3495a)
- 06_Grupos/G08_VENTAS/VENTAS_TABLET.png — Historial y detalle tablet, adaptados al ancho. (SHA-256 5e95641db6b5010c9bcad922d0c47e177e7049b80d8d993d34c8b5b698220744)
## Recuperación específica
Resumen recibido con ámbito correcto, movimientos/filtros reales, canal y origen separados; importe y detalle de solo lectura; sin Ver ventas en Ventas.

## Verificación específica
Filtro periodo/estado/ámbito, paginación si existe, regreso, faltantes, cero verdadero, conciliación tardía, historial con distintos canales e importes, no falsos ceros/confirmaciones.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
