# Prompt individual — G09 Administración
Actúa como subagente frontend dueño del grupo G09, coordinado por el agente principal. No redefinas producto.
- Superficies: S25–29; rutas: /negocios; /negocios/nuevo; /sucursales; /sucursales/nuevo; /configuracion.
- Dependencias: G01; contrato de contexto compartido.
- Especificación: 06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_SPEC.md.
- Pistas históricas: No auditado en primera implementación; localizar guardas, acciones y módulos reales. Verificar checkout.
- Hallazgos obligatorios: No auditado previamente; baseline actual requerido.. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_ADAPTATIVO.png — Desktop negocios y tablet configuración; sucursales derivan patrón. (SHA-256 b814fb83edc412bec765ba9c68c30aaffcd8ba7667c1f3e5dbd00b270ff31345)
- 06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_FORMULARIOS_CONFIG.png — Mobile: alta negocio, alta sucursal y configuración. (SHA-256 1ce61736a6ec1f8992b6603a0b62d658cd77c42e7d0e70782c23b7a6bdf46d44)
- 06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_LISTADOS.png — Mobile: negocios y sucursales. (SHA-256 3db67baa76e813d5cac6a52413b5ff1a36a27dc125639cc273a3cb9402d92e6d)
## Recuperación específica
Listas/altas enfocadas, En uso distinto Habilitado, última habilitada protegida, cuenta de lectura, switch anuncios y logout.

## Verificación específica
Varias/única entidad, validar alta/duplicado, editar/usar/deshabilitar/reactivar, última entidad, contexto y tareas abiertas, preference persistida/error, cierre sesión; no inventar roles.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
