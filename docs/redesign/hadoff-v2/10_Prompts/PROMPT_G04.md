# Prompt individual — G04 Caja POS
Actúa como subagente frontend dueño del grupo G04, coordinado por el agente principal. No redefinas producto.
- Superficies: S11; rutas: /caja.
- Dependencias: G01 G02 G05.
- Especificación: 06_Grupos/G04_CAJA/CAJA_SPEC.md.
- Pistas históricas: 8e1c4bc; components/register/register-cart.tsx. Verificar checkout.
- Hallazgos obligatorios: G04-018, G04-019, G04-020, G04-021, G04-022, G04-023. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G04_CAJA/CAJA_DESKTOP.png — Desktop sidebar, grid catálogo y panel venta. (SHA-256 a2b0c2370cefb8fff32ee3bc815925f27253eee2ccefa8c442260a2a1b85d057)
- 06_Grupos/G04_CAJA/CAJA_MOBILE.png — Dos vistas: catálogo mobile y venta actual independiente. (SHA-256 cd8f33d774f9330708b0bf23a2966bd0f7841ad204fd8fa9cbcd4e2ca4ba3455)
- 06_Grupos/G04_CAJA/CAJA_TABLET.png — Tablet horizontal con rail, grid catálogo y panel venta. (SHA-256 a414ba57297b8b9cebb1e7b53130faeff5ba1d8b071006dc5a9fc5c3369adbe2)
## Recuperación específica
Grid 2–3 columnas amplio, catálogo mobile lista, barra Ver venta y vista propia con regreso; cantidades editables en venta, total y QR directo opción A.
Implementa catálogo de oferta de sucursal + venta actual: búsqueda/filtros según datos, cantidad/precio/subtotal/total comercial, stock solo si real. Mobile barra venta arriba de nav y vista de venta con retorno preservando carrito; tablet/desktop paneles, panel venta persistente y grid responsive. Cancelar venta confirmada, no cancelar transacción bancaria. Botón Cobrar opción A envía por QR CoDi existente (validar antes, sin pantalla redundante ni selector de forma de pago), G02 espera/resultado; no limpiar venta no resuelta. Reconciliar precio/stock, prevenir duplicados, conservar errores. Piloto rotulado si aplica, no falsa confirmación. No efectivo, terminales o Tap to Pay.
## Verificación específica
Catálogo con fotos sintéticas/fallback, cantidad/subtotal/total, filtros, carrito poblado, cancelar, guard cambio sucursal, stock/precio cambiante, QR directo sin método o segunda confirmación, idempotencia.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
