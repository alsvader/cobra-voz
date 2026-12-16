# Prompt individual — G03 Mostrador / Modo Fila
Actúa como subagente frontend dueño del grupo G03, coordinado por el agente principal. No redefinas producto.
- Superficies: S10; rutas: /mostrador.
- Dependencias: G01; contrato financiero G02.
- Especificación: 06_Grupos/G03_MOSTRADOR/MOSTRADOR_SPEC.md.
- Pistas históricas: d434a5c; components/counter/counter-screen.tsx. Verificar checkout.
- Hallazgos obligatorios: G03-014, G03-015, G03-016, G03-017. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G03_MOSTRADOR/MOSTRADOR_DESKTOP.png — Mostrador amplio: QR/impresión y actividad. (SHA-256 043ef04cfeca101207f0cc81cb6c3f8d1e6bc0299cd6d3bbeaa60a564051b9d7)
- 06_Grupos/G03_MOSTRADOR/MOSTRADOR_MOBILE.png — Mostrador compacto; QR y pasos, pago, sonido, recientes. (SHA-256 3290363773538c0cd5cfa4a3073d414443166121db23aa693ffde1412fe79141)
- 06_Grupos/G03_MOSTRADOR/MOSTRADOR_TABLET.png — Mostrador tablet horizontal: QR y pagos/sonido. (SHA-256 1a755aacdceeaca25951c0a4813b27e804fdc523f7e8ac51cb2622f8e33b2fb2)
## Recuperación específica
QR abierto + instrucciones compactas, franja de contexto, último pago, recientes, impresión; gesto de sonido separado de preferencia.
Implementa QR abierto válido de sucursal, instrucciones, impresión existente, último importe recibido verificado, control sonido y pagos recientes. Mobile QR primero y monto/sonido/lista, tablet/desktop dos zonas, nav contextual Cobrar/Mostrador. No forzar monto piloto fijo en QR abierto; comprador captura monto. El QR permanece escaneable tras pago, quiet zone, estados carga/error/vacío y cambio de sucursal sin fuga. Activar sonido desbloquea y pasa a Sonido activado deshabilitado; cola sin duplicados o superposición, respeta preferencia. No inventar volumen, audio de prueba, conciliación, total diario ni disponibilidad bancaria.
## Verificación específica
QR válido simulado, monto abierto no fijo, pagos iguales con identificadores distintos, sonido desbloqueado, preferencia desactivada, recarga, vacío/error y sucursal.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
