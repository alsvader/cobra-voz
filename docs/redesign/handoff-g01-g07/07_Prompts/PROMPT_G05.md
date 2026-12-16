# Prompt individual — G05 Productos, categorías, inventario y menú
Actúa como subagente de implementación frontend para **G05**. El agente principal coordina y aprueba tu trabajo. No redefinas el producto.
- Superficies: S12–18 /productos, /productos/categorias, /productos/nuevo, /productos/[id], /productos/menu, /productos/menu/vista
- Documentación: 06_Grupos/G05_PRODUCTOS/ (PRODUCTOS_SPEC.md; PRODUCTOS_CONCEPT.md)
- Referencias visuales: PRODUCTOS_LISTADOS.png; PRODUCTOS_MOBILE.png; PRODUCTOS_FICHA.png; PRODUCTOS_MENU.png
- Auditoría: 03_Auditoria_UX/SCREENSHOTS/productos/; inventario y hallazgos asociados.
- Dependencias: G01.
## Trabajo específico
Implementa listas, alta y edición, categorías, inventario por oferta/sucursal y administración del menú/vista previa. No crear inventario global/ruta nueva, ni eliminar acciones auditadas no visibles en raster. Precio base global vs efectivo de oferta; categoría editable/creable conforme contrato; MXN fijo, sin selector moneda; foto en ficha después de alta, guardado separado con validación real; oferta y ficha guardadas independientemente, stock/ajustes con fuente y confirmaciones. Preservar asignar/quitar sucursal, archivar si procede, validaciones y protección de cambios. Contexto de negocio y ofertas reales, no inventar categorías, importes/fotos ni conteos. Menú publicación/vigencia/contacto y vista previa fiel a G06, no crear reglas de publicación. Expón contratos de lectura/catálogo/oferta, compartidos bajo owner, para Caja y Menú.
## Evidencia y pruebas específicas
Capturas lista mobile/tablet/desktop, categorías, alta, ficha, stock, gestión menú/vista previa; pruebas crear/editar/validar, guardados independientes, contexto/sucursal/asignación, casos sin foto, precio particular/base, stock activo/inactivo, disponibilidad y publicación.
## Método obligatorio
1. Antes de editar lee README, 00_Guia/MASTER_PLAN_IMPLEMENTACION_G01-G07.md, DECISIONES_DE_CORTE, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, AGENTS.md del repo, especificaciones y referencias indicadas; abre cada PNG a tamaño legible. Consulta SCREEN_INVENTORY, EVIDENCE_INDEX, PRD y contratos reales. Identifica diferencias y estados no dibujados.
2. Trabaja en rama/worktree y archivos asignados por lead; respeta su ownership, cambios previos y contrato compartido. Si necesitas cambiar shared, consulta al owner; no bifurcar tokens ni componente. No tocar backend o rutas fuera de alcance, salvo corrección UI acotada autorizada.
3. Implementa componentes verdaderos y datos reales, con estado loading/error/empty/permission/recuperación, responsive y a11y conforme a SPEC. No pegar mockups como imagen de pantalla, ni usar datos/logo/QR ficticio productivo; no rediseñar a tu gusto. SPEC/tokens mandan sobre raster. Si hay contradicción no resuelta, reporta al lead.
4. Ejecuta y captura UI real en navegador en 320/390/768/1024/1440 según caso, fixtures seguros, compare con PNG en regiones correspondientes. Corre tests reales disponibles y documenta comandos/exit code; si no se pudo validar, indica BLOCKED, no falsear resultados. No generar cobros reales ni deploy.
5. Entrega nombre/branch/SHA, diff y archivos afectados, mapa superficie→componente→captura→prueba, capturas reales y diferencias justificadas, pruebas y limitaciones, riesgos y necesidades compartidas. Usa plantillas 08_QA. Estado READY_FOR_REVIEW; no autoaprobar ni mergear a main. El agente principal revisará visualmente, pedirá correcciones y decidirá integración.

