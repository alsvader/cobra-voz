# Prompt individual — G01 Inicio y AppShell
Actúa como subagente de implementación frontend para **G01**. El agente principal coordina y aprueba tu trabajo. No redefinas el producto.
- Superficies: S04–05 /inicio; voz integrada, navegación y contexto compartidos
- Documentación: 06_Grupos/G01_HOME/ (INICIO_SPEC.md; IA_HOME_CONCEPT.md)
- Referencias visuales: INICIO_MOBILE.png (vigente, resumen primero); INICIO_TABLET.png; INICIO_DESKTOP.png
- Auditoría: 03_Auditoria_UX/SCREENSHOTS/inicio/; inventario y hallazgos asociados.
- Dependencias: base común bajo ownership del lead.
## Trabajo específico
Implementa base común de tokens/variantes (alias actuales), AppShell y navegación aprobada, con propiedad explícita del lead. Mobile resumen financiero primero, voz/manual, atajos, actividad, nav inferior Inicio/Cobrar/Caja/Ventas/Más; tablet rail, desktop sidebar por grupos. Cobrar abre elección voz/manual/Mostrador, no emite. Mantén rutas reales y selector negocio/sucursal persistente, contexto de datos y logo oficial. Voz con estados, corrección y fallback; resumen de recibido conciliado, carga/error/vacío correcto, actividad orden descendente. El retorno y layout enfocado pertenecen a G02. No tocar landing/auth ni rediseñar módulos vecinos. Entrega contrato de AppShell/contexto/navegación/tokens para demás grupos. No usar la versión mobile histórica.
## Evidencia y pruebas específicas
Capturas mobile/tablet/desktop, cambio de contexto, 320px, voz sin permiso, carga/error/vacío, selector Cobrar, accesos existentes, resumen real y nav contextual.
## Método obligatorio
1. Antes de editar lee README, 00_Guia/MASTER_PLAN_IMPLEMENTACION_G01-G07.md, DECISIONES_DE_CORTE, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, AGENTS.md del repo, especificaciones y referencias indicadas; abre cada PNG a tamaño legible. Consulta SCREEN_INVENTORY, EVIDENCE_INDEX, PRD y contratos reales. Identifica diferencias y estados no dibujados.
2. Trabaja en rama/worktree y archivos asignados por lead; respeta su ownership, cambios previos y contrato compartido. Si necesitas cambiar shared, consulta al owner; no bifurcar tokens ni componente. No tocar backend o rutas fuera de alcance, salvo corrección UI acotada autorizada.
3. Implementa componentes verdaderos y datos reales, con estado loading/error/empty/permission/recuperación, responsive y a11y conforme a SPEC. No pegar mockups como imagen de pantalla, ni usar datos/logo/QR ficticio productivo; no rediseñar a tu gusto. SPEC/tokens mandan sobre raster. Si hay contradicción no resuelta, reporta al lead.
4. Ejecuta y captura UI real en navegador en 320/390/768/1024/1440 según caso, fixtures seguros, compare con PNG en regiones correspondientes. Corre tests reales disponibles y documenta comandos/exit code; si no se pudo validar, indica BLOCKED, no falsear resultados. No generar cobros reales ni deploy.
5. Entrega nombre/branch/SHA, diff y archivos afectados, mapa superficie→componente→captura→prueba, capturas reales y diferencias justificadas, pruebas y limitaciones, riesgos y necesidades compartidas. Usa plantillas 08_QA. Estado READY_FOR_REVIEW; no autoaprobar ni mergear a main. El agente principal revisará visualmente, pedirá correcciones y decidirá integración.

