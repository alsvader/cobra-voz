# Prompt individual — G06 Menú público, carrito y seguimiento
Actúa como subagente de implementación frontend para **G06**. El agente principal coordina y aprueba tu trabajo. No redefinas el producto.
- Superficies: S19–21 /m/[codigo], /pedido/[token]
- Documentación: 06_Grupos/G06_MENU_PUBLICO/ (MENU_PUBLICO_SPEC.md; MENU_PUBLICO_CONCEPT.md)
- Referencias visuales: MENU_PUBLICO_MOBILE.png; MENU_PUBLICO_AMPLIO.png; MENU_PUBLICO_SEGUIMIENTO.png (solo dos pantallas derechas normativas para seguimiento)
- Auditoría: 03_Auditoria_UX/SCREENSHOTS/menu-publico/; inventario y hallazgos asociados.
- Dependencias: G02, G05.
## Trabajo específico
Implementa experiencia comprador independiente y marca del comercio protagonista con Powered by CobraVoz; selector sucursal publicada único, menú/catálogo según contrato, fotos/placeholder, oferta/precio y stock reales. Mobile listado y barra Ver pedido; tablet/desktop carrito persistente, cantidades coherentes en todas vistas. Validar WhatsApp según fuente, cancelar/cambiar sucursal con tratamiento cesta, mecanismos de pago actuales según SPEC, no añadir selección no existente. No mostrar datos privados. Seguimiento token, espera/confirmado/errores/recuperación último pedido; confirmación solo servidor, etapa operativa distinta; acciones de WhatsApp manuales existentes no envío automático. Vista previa G05 coherente sin habilitar pedidos reales. Preservar vínculos al flujo de pago/retornos y Comandas; no confundir monto comercial y real.
## Evidencia y pruebas específicas
Capturas menú/carrito mobile, tablet/desktop, seguimiento espera/confirmado, sucursal, menú inválido/pausado/vacío, error WhatsApp, pago, recuperación de token, cantidades coherentes, datos privados y avance G07.
## Método obligatorio
1. Antes de editar lee README, 00_Guia/MASTER_PLAN_IMPLEMENTACION_G01-G07.md, DECISIONES_DE_CORTE, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, AGENTS.md del repo, especificaciones y referencias indicadas; abre cada PNG a tamaño legible. Consulta SCREEN_INVENTORY, EVIDENCE_INDEX, PRD y contratos reales. Identifica diferencias y estados no dibujados.
2. Trabaja en rama/worktree y archivos asignados por lead; respeta su ownership, cambios previos y contrato compartido. Si necesitas cambiar shared, consulta al owner; no bifurcar tokens ni componente. No tocar backend o rutas fuera de alcance, salvo corrección UI acotada autorizada.
3. Implementa componentes verdaderos y datos reales, con estado loading/error/empty/permission/recuperación, responsive y a11y conforme a SPEC. No pegar mockups como imagen de pantalla, ni usar datos/logo/QR ficticio productivo; no rediseñar a tu gusto. SPEC/tokens mandan sobre raster. Si hay contradicción no resuelta, reporta al lead.
4. Ejecuta y captura UI real en navegador en 320/390/768/1024/1440 según caso, fixtures seguros, compare con PNG en regiones correspondientes. Corre tests reales disponibles y documenta comandos/exit code; si no se pudo validar, indica BLOCKED, no falsear resultados. No generar cobros reales ni deploy.
5. Entrega nombre/branch/SHA, diff y archivos afectados, mapa superficie→componente→captura→prueba, capturas reales y diferencias justificadas, pruebas y limitaciones, riesgos y necesidades compartidas. Usa plantillas 08_QA. Estado READY_FOR_REVIEW; no autoaprobar ni mergear a main. El agente principal revisará visualmente, pedirá correcciones y decidirá integración.

