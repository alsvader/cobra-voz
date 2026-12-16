# Prompt individual — G02 Cobros y retornos
Actúa como subagente de implementación frontend para **G02**. El agente principal coordina y aprueba tu trabajo. No redefinas el producto.
- Superficies: S06–09 /cobro/confirmar, /cobro/[id]; S30–31 /enlace/pago-completado, /enlace/pago-cancelado
- Documentación: 06_Grupos/G02_COBROS/ (COBROS_SPEC.md; COBROS_CONCEPT.md)
- Referencias visuales: COBROS_FLUJO_PRINCIPAL.png; COBROS_ESTADOS.png
- Auditoría: 03_Auditoria_UX/SCREENSHOTS/cobro/ y pagos/; inventario y hallazgos asociados.
- Dependencias: G01.
## Trabajo específico
Implementa flujo focalizado manual/voz, radio buttons circulares QR/Notificación/Enlace, referencia numérica opcional ≤7 dígitos, concepto opcional, validación real. Notificación muestra teléfono obligatorio inmediatamente bajo selector; no cards ni checkboxes, CTA #107B75. El campo teléfono no tiene lámina aprobada: sigue SPEC textual, no regenerar imágenes. Separa importes comercial/solicitado/recibido según contrato y evidencia (piloto aplica a flujo real cuando corresponda; no simular igual importe; no hardcodear). Resuelve comunicación AUD-001 sin cambiar monto de proveedor. Espera QR válido, notificación/enlace existentes, consulta, estados de carga/error/QR incierto/cierre local/expiración y conciliación tardía; pago solo por verificación servidor, retornos públicos no confirman. Expón contrato visual de cobro para G04 y G06; no introducir medios. Mantén audio verificado, idempotencia y privacidad. No tocar rediseño de Ventas.
## Evidencia y pruebas específicas
Capturas confirmación QR/notificación/enlace, esperando, confirmado, expirado, error/consulta, cierre y ambos retornos; pago con $ comercial distinto de solicitado/recibido, datos ausentes, radio teclado/campo teléfono, doble envío, confirmación tardía y flujo sin conexión.
## Método obligatorio
1. Antes de editar lee README, 00_Guia/MASTER_PLAN_IMPLEMENTACION_G01-G07.md, DECISIONES_DE_CORTE, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, AGENTS.md del repo, especificaciones y referencias indicadas; abre cada PNG a tamaño legible. Consulta SCREEN_INVENTORY, EVIDENCE_INDEX, PRD y contratos reales. Identifica diferencias y estados no dibujados.
2. Trabaja en rama/worktree y archivos asignados por lead; respeta su ownership, cambios previos y contrato compartido. Si necesitas cambiar shared, consulta al owner; no bifurcar tokens ni componente. No tocar backend o rutas fuera de alcance, salvo corrección UI acotada autorizada.
3. Implementa componentes verdaderos y datos reales, con estado loading/error/empty/permission/recuperación, responsive y a11y conforme a SPEC. No pegar mockups como imagen de pantalla, ni usar datos/logo/QR ficticio productivo; no rediseñar a tu gusto. SPEC/tokens mandan sobre raster. Si hay contradicción no resuelta, reporta al lead.
4. Ejecuta y captura UI real en navegador en 320/390/768/1024/1440 según caso, fixtures seguros, compare con PNG en regiones correspondientes. Corre tests reales disponibles y documenta comandos/exit code; si no se pudo validar, indica BLOCKED, no falsear resultados. No generar cobros reales ni deploy.
5. Entrega nombre/branch/SHA, diff y archivos afectados, mapa superficie→componente→captura→prueba, capturas reales y diferencias justificadas, pruebas y limitaciones, riesgos y necesidades compartidas. Usa plantillas 08_QA. Estado READY_FOR_REVIEW; no autoaprobar ni mergear a main. El agente principal revisará visualmente, pedirá correcciones y decidirá integración.

