# Prompt individual — G10 Acceso, registro y offline
Actúa como subagente frontend dueño del grupo G10, coordinado por el agente principal. No redefinas producto.
- Superficies: S02–03, S32; rutas: /acceso; /registro; transversal PWA /cobro/[id].
- Dependencias: G01 G02 G09; integración G06/G08.
- Especificación: 06_Grupos/G10_ACCESO_OFFLINE/ACCESO_OFFLINE_SPEC.md.
- Pistas históricas: No auditado en primera implementación; localizar auth, session guards y service worker/fallback. Verificar checkout.
- Hallazgos obligatorios: No auditado previamente; baseline actual requerido.. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G10_ACCESO_OFFLINE/ACCESO_REGISTRO_ADAPTATIVO.png — Desktop acceso con error y tablet registro, dos pantallas. (SHA-256 9f79755ce91e95333e5b6be170955f633c690c1ae223905e279fe6ddc606fdf5)
- 06_Grupos/G10_ACCESO_OFFLINE/ACCESO_REGISTRO_MOBILE.png — Acceso y registro como rutas independientes. (SHA-256 a75c2b4e1fd958c47efcae7bee4e6867d600751c826e8c7230ed7f82e4f50566)
- 06_Grupos/G10_ACCESO_OFFLINE/OFFLINE_ESTADOS.png — Cobro pendiente sin conexión y fallback PWA centrado. (SHA-256 df6a2a11f44102e7cc3057e54dc7c8de0f801fd1b0ebe2466574b0fc64a146dc)
## Recuperación específica
Formularios separados, marca real, estados de error, no nuevos proveedores; pérdida de red no implica pago fallido; conservar datos legítimos sin nueva caché privada.

## Verificación específica
Autofill, show/hide, auth inválida y expiración, registro válido/fallo, rutas autorizadas, offline antes/durante cobro, QR válido existente, reconexión, recuperación, logout y fallback sin datos privados.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
