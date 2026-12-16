# Prompt individual — G01 Inicio y AppShell
Actúa como subagente frontend dueño del grupo G01, coordinado por el agente principal. No redefinas producto.
- Superficies: S04–05; rutas: /inicio.
- Dependencias: Base.
- Especificación: 06_Grupos/G01_HOME/INICIO_SPEC.md.
- Pistas históricas: 6aafd86; components/shell/app-nav.tsx; components/ui/app-shell.tsx; inicio/page.tsx. Verificar checkout.
- Hallazgos obligatorios: G01-001, G01-002, G01-003, G01-004, G01-005, G01-006, G01-007, G01-008. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G01_HOME/INICIO_DESKTOP.png — Inicio desktop: sidebar y dos paneles. (SHA-256 70593b9260899eb8bc173629f2586a92f877bd1caf16f0438cbdbbebf1ff1ad3)
- 06_Grupos/G01_HOME/INICIO_MOBILE.png — Inicio mobile vigente: resumen primero, voz y operación; actividad y nav. (SHA-256 a308904a378bf4f174fb3eaf993445c9af31bb5608bcc3afd917c20f9841d222)
- 06_Grupos/G01_HOME/INICIO_TABLET.png — Inicio tablet horizontal: rail y dos paneles. (SHA-256 6e4c7b1b5924c05d5b42d7d2ba35fa8271d63e2fb10d343b2f2f9f6c736f2eff)
## Recuperación específica
Rail 1024, paneles blancos, resumen primero mobile y cabecera común; voz, elección Cobrar, contexto sin truncar.
Implementa base común de tokens/variantes (alias actuales), AppShell y navegación aprobada, con propiedad explícita del lead. Mobile resumen financiero primero, voz/manual, atajos, actividad, nav inferior Inicio/Cobrar/Caja/Ventas/Más; tablet rail, desktop sidebar por grupos. Cobrar abre elección voz/manual/Mostrador, no emite. Mantén rutas reales y selector negocio/sucursal persistente, contexto de datos y logo oficial. Voz con estados, corrección y fallback; resumen de recibido conciliado, carga/error/vacío correcto, actividad orden descendente. El retorno y layout enfocado pertenecen a G02. No tocar landing/auth ni rediseñar módulos vecinos. Entrega contrato de AppShell/contexto/navegación/tokens para demás grupos. No usar la versión mobile histórica.
## Verificación específica
Inicio poblado y vacío; voz permiso/escucha/error/fallback; nav activa y contexto negocio/sucursal; resumen recibido y fecha descendente; 320/390/768/1024/1440.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
