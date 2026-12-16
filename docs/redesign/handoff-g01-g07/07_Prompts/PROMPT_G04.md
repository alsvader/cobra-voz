# Prompt individual — G04 Caja POS
Actúa como subagente de implementación frontend para **G04**. El agente principal coordina y aprueba tu trabajo. No redefinas el producto.
- Superficies: S11 /caja
- Documentación: 06_Grupos/G04_CAJA/ (CAJA_SPEC.md; CAJA_CONCEPT.md)
- Referencias visuales: CAJA_MOBILE.png; CAJA_TABLET.png; CAJA_DESKTOP.png
- Auditoría: 03_Auditoria_UX/SCREENSHOTS/caja/; inventario y hallazgos asociados.
- Dependencias: G01, G02, G05 (contratos).
## Trabajo específico
Implementa catálogo de oferta de sucursal + venta actual: búsqueda/filtros según datos, cantidad/precio/subtotal/total comercial, stock solo si real. Mobile barra venta arriba de nav y vista de venta con retorno preservando carrito; tablet/desktop paneles, panel venta persistente y grid responsive. Cancelar venta confirmada, no cancelar transacción bancaria. Botón Cobrar opción A envía por QR CoDi existente (validar antes, sin pantalla redundante ni selector de forma de pago), G02 espera/resultado; no limpiar venta no resuelta. Reconciliar precio/stock, prevenir duplicados, conservar errores. Piloto rotulado si aplica, no falsa confirmación. No efectivo, terminales o Tap to Pay.
## Evidencia y pruebas específicas
Capturas catálogo/venta mobile, tablet/desktop, vacío/cancelación, búsqueda sin perder carrito, cantidad/stock, QR directo, resultado/retorno y no doble emisión.
## Método obligatorio
1. Antes de editar lee README, 00_Guia/MASTER_PLAN_IMPLEMENTACION_G01-G07.md, DECISIONES_DE_CORTE, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, AGENTS.md del repo, especificaciones y referencias indicadas; abre cada PNG a tamaño legible. Consulta SCREEN_INVENTORY, EVIDENCE_INDEX, PRD y contratos reales. Identifica diferencias y estados no dibujados.
2. Trabaja en rama/worktree y archivos asignados por lead; respeta su ownership, cambios previos y contrato compartido. Si necesitas cambiar shared, consulta al owner; no bifurcar tokens ni componente. No tocar backend o rutas fuera de alcance, salvo corrección UI acotada autorizada.
3. Implementa componentes verdaderos y datos reales, con estado loading/error/empty/permission/recuperación, responsive y a11y conforme a SPEC. No pegar mockups como imagen de pantalla, ni usar datos/logo/QR ficticio productivo; no rediseñar a tu gusto. SPEC/tokens mandan sobre raster. Si hay contradicción no resuelta, reporta al lead.
4. Ejecuta y captura UI real en navegador en 320/390/768/1024/1440 según caso, fixtures seguros, compare con PNG en regiones correspondientes. Corre tests reales disponibles y documenta comandos/exit code; si no se pudo validar, indica BLOCKED, no falsear resultados. No generar cobros reales ni deploy.
5. Entrega nombre/branch/SHA, diff y archivos afectados, mapa superficie→componente→captura→prueba, capturas reales y diferencias justificadas, pruebas y limitaciones, riesgos y necesidades compartidas. Usa plantillas 08_QA. Estado READY_FOR_REVIEW; no autoaprobar ni mergear a main. El agente principal revisará visualmente, pedirá correcciones y decidirá integración.

