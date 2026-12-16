# Prompt individual — G07 Comandas
Actúa como subagente de implementación frontend para **G07**. El agente principal coordina y aprueba tu trabajo. No redefinas el producto.
- Superficies: S22 /comandas
- Documentación: 06_Grupos/G07_COMANDAS/ (COMANDAS_SPEC.md; COMANDAS_CONCEPT.md)
- Referencias visuales: COMANDAS_DESKTOP.png; COMANDAS_ADAPTATIVO.png
- Auditoría: 03_Auditoria_UX/SCREENSHOTS/comandas/; inventario y hallazgos asociados.
- Dependencias: G01, G06 (contratos).
## Trabajo específico
Implementa tablero 4 etapas Confirmadas / En preparación / Listas para entregar / Entregadas. Desktop 4 columnas min 240–280 si caben, scroll horizontal accesible si no; tablet 2–3 visibles o selector portrait, mobile selector 2×2 y lista etapa con estado programático. Folio/tiempo si disponible, productos y cantidades, pago verificado separado de etapa, datos reales. Acciones reales Empezar/Listo/Entregar, atajos solamente soportados, Entregado es estado no botón; carga por tarjeta, errores sin mover antes del resultado, foco lógico, sin reapertura ajena al contrato. Aviso manual WhatsApp si ya existe. No drag, fullscreen, impresión, nuevos sonidos/automatización/tiempo real no documentado. Evita colisiones/compresión, mantiene menú y contexto.
## Evidencia y pruebas específicas
Capturas desktop y tablet/mobile, cuatro etapas y múltiples tickets, selector/scroll/foco, cambio etapa y atajo si soportado, error/reintento, vacío, contexto, seguimiento G06 actualizado, sin mezcla de pago y preparación.
## Método obligatorio
1. Antes de editar lee README, 00_Guia/MASTER_PLAN_IMPLEMENTACION_G01-G07.md, DECISIONES_DE_CORTE, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, AGENTS.md del repo, especificaciones y referencias indicadas; abre cada PNG a tamaño legible. Consulta SCREEN_INVENTORY, EVIDENCE_INDEX, PRD y contratos reales. Identifica diferencias y estados no dibujados.
2. Trabaja en rama/worktree y archivos asignados por lead; respeta su ownership, cambios previos y contrato compartido. Si necesitas cambiar shared, consulta al owner; no bifurcar tokens ni componente. No tocar backend o rutas fuera de alcance, salvo corrección UI acotada autorizada.
3. Implementa componentes verdaderos y datos reales, con estado loading/error/empty/permission/recuperación, responsive y a11y conforme a SPEC. No pegar mockups como imagen de pantalla, ni usar datos/logo/QR ficticio productivo; no rediseñar a tu gusto. SPEC/tokens mandan sobre raster. Si hay contradicción no resuelta, reporta al lead.
4. Ejecuta y captura UI real en navegador en 320/390/768/1024/1440 según caso, fixtures seguros, compare con PNG en regiones correspondientes. Corre tests reales disponibles y documenta comandos/exit code; si no se pudo validar, indica BLOCKED, no falsear resultados. No generar cobros reales ni deploy.
5. Entrega nombre/branch/SHA, diff y archivos afectados, mapa superficie→componente→captura→prueba, capturas reales y diferencias justificadas, pruebas y limitaciones, riesgos y necesidades compartidas. Usa plantillas 08_QA. Estado READY_FOR_REVIEW; no autoaprobar ni mergear a main. El agente principal revisará visualmente, pedirá correcciones y decidirá integración.

