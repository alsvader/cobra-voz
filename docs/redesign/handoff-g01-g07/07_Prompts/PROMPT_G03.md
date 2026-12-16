# Prompt individual — G03 Mostrador / Modo Fila
Actúa como subagente de implementación frontend para **G03**. El agente principal coordina y aprueba tu trabajo. No redefinas el producto.
- Superficies: S10 /mostrador
- Documentación: 06_Grupos/G03_MOSTRADOR/ (MOSTRADOR_SPEC.md; MOSTRADOR_CONCEPT.md)
- Referencias visuales: MOSTRADOR_MOBILE.png; MOSTRADOR_TABLET.png; MOSTRADOR_DESKTOP.png
- Auditoría: 03_Auditoria_UX/SCREENSHOTS/mostrador/; inventario y hallazgos asociados.
- Dependencias: G01.
## Trabajo específico
Implementa QR abierto válido de sucursal, instrucciones, impresión existente, último importe recibido verificado, control sonido y pagos recientes. Mobile QR primero y monto/sonido/lista, tablet/desktop dos zonas, nav contextual Cobrar/Mostrador. No forzar monto piloto fijo en QR abierto; comprador captura monto. El QR permanece escaneable tras pago, quiet zone, estados carga/error/vacío y cambio de sucursal sin fuga. Activar sonido desbloquea y pasa a Sonido activado deshabilitado; cola sin duplicados o superposición, respeta preferencia. No inventar volumen, audio de prueba, conciliación, total diario ni disponibilidad bancaria.
## Evidencia y pruebas específicas
Capturas tres formatos, QR quiet zone, último pago y lista, vacío/error, impresión, sonido bloqueado/activado, dos pagos iguales seguidos con identificadores distintos, recarga y contexto.
## Método obligatorio
1. Antes de editar lee README, 00_Guia/MASTER_PLAN_IMPLEMENTACION_G01-G07.md, DECISIONES_DE_CORTE, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, AGENTS.md del repo, especificaciones y referencias indicadas; abre cada PNG a tamaño legible. Consulta SCREEN_INVENTORY, EVIDENCE_INDEX, PRD y contratos reales. Identifica diferencias y estados no dibujados.
2. Trabaja en rama/worktree y archivos asignados por lead; respeta su ownership, cambios previos y contrato compartido. Si necesitas cambiar shared, consulta al owner; no bifurcar tokens ni componente. No tocar backend o rutas fuera de alcance, salvo corrección UI acotada autorizada.
3. Implementa componentes verdaderos y datos reales, con estado loading/error/empty/permission/recuperación, responsive y a11y conforme a SPEC. No pegar mockups como imagen de pantalla, ni usar datos/logo/QR ficticio productivo; no rediseñar a tu gusto. SPEC/tokens mandan sobre raster. Si hay contradicción no resuelta, reporta al lead.
4. Ejecuta y captura UI real en navegador en 320/390/768/1024/1440 según caso, fixtures seguros, compare con PNG en regiones correspondientes. Corre tests reales disponibles y documenta comandos/exit code; si no se pudo validar, indica BLOCKED, no falsear resultados. No generar cobros reales ni deploy.
5. Entrega nombre/branch/SHA, diff y archivos afectados, mapa superficie→componente→captura→prueba, capturas reales y diferencias justificadas, pruebas y limitaciones, riesgos y necesidades compartidas. Usa plantillas 08_QA. Estado READY_FOR_REVIEW; no autoaprobar ni mergear a main. El agente principal revisará visualmente, pedirá correcciones y decidirá integración.

