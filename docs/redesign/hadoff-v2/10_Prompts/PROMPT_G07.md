# Prompt individual — G07 Comandas
Actúa como subagente frontend dueño del grupo G07, coordinado por el agente principal. No redefinas producto.
- Superficies: S22; rutas: /comandas.
- Dependencias: G01 G06.
- Especificación: 06_Grupos/G07_COMANDAS/COMANDAS_SPEC.md.
- Pistas históricas: 346407d; components/menu/kitchen-board.tsx. Verificar checkout.
- Hallazgos obligatorios: G07-038, G07-039, G07-040, G07-041, G07-042. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G07_COMANDAS/COMANDAS_ADAPTATIVO.png — Dos vistas: tablet y mobile. (SHA-256 050ec6ccdaf3d27c25c7653a2a7e3528a4d554360981d0edb25e3c66abc06144)
- 06_Grupos/G07_COMANDAS/COMANDAS_DESKTOP.png — Kanban cuatro etapas desktop. (SHA-256 c6bf79f7d3ab96f4a603a340396138da2cb90d2fdae6757fbce447ee8f517733)
## Recuperación específica
Kanban 4 etapas con superficies; rail 1024, acceso Entregadas, mobile selector/lista, cards con pago separado y acciones reales.
Implementa tablero 4 etapas Confirmadas / En preparación / Listas para entregar / Entregadas. Desktop 4 columnas min 240–280 si caben, scroll horizontal accesible si no; tablet 2–3 visibles o selector portrait, mobile selector 2×2 y lista etapa con estado programático. Folio/tiempo si disponible, productos y cantidades, pago verificado separado de etapa, datos reales. Acciones reales Empezar/Listo/Entregar, atajos solamente soportados, Entregado es estado no botón; carga por tarjeta, errores sin mover antes del resultado, foco lógico, sin reapertura ajena al contrato. Aviso manual WhatsApp si ya existe. No drag, fullscreen, impresión, nuevos sonidos/automatización/tiempo real no documentado. Evita colisiones/compresión, mantiene menú y contexto.
## Verificación específica
Tablero vacío y poblado cuatro etapas, transiciones servidor, atajo si existe, error, teclado/scroll/zoom, WhatsApp manual, cambio sucursal y seguimiento.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
