# Prompt individual — G05 Productos e inventario
Actúa como subagente frontend dueño del grupo G05, coordinado por el agente principal. No redefinas producto.
- Superficies: S12–18; rutas: /productos; /productos/categorias; /productos/nuevo; /productos/[id]; /productos/menu; /productos/menu/vista.
- Dependencias: G01; composición preview G06 a integrar.
- Especificación: 06_Grupos/G05_PRODUCTOS/PRODUCTOS_SPEC.md.
- Pistas históricas: a038294, fc0159f, 9985df9; componentes catalog y menu (reconciliar). Verificar checkout.
- Hallazgos obligatorios: G05-024, G05-025, G05-026, G05-027, G05-028, G05-029, G05-030, G05-031, G05-032. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G05_PRODUCTOS/PRODUCTOS_FICHA.png — Ficha producto, ofertas e inventario por sucursal. (SHA-256 4d2dfff36dbae5a5f0097d0d947e168873bfb03b19ee8b597f20966a2ce1974b)
- 06_Grupos/G05_PRODUCTOS/PRODUCTOS_LISTADOS.png — Dos regiones: productos e inventario amplio. (SHA-256 69cfc62d0d798e0291d93e291c5d3fa6721f3c7530b3c341d228dd572ea84933)
- 06_Grupos/G05_PRODUCTOS/PRODUCTOS_MENU.png — Gestión de menú y preview (composición G06; no iframe obligatorio). (SHA-256 d3970d23d0612b155a5de7f6fba1a9a877733510b243782dff4a6d288c9c1cb3)
- 06_Grupos/G05_PRODUCTOS/PRODUCTOS_MOBILE.png — Tres vistas: productos, categorías y alta. (SHA-256 4b283cfd66d93ef9a73295488ef165280614b5d2240d148e092122e0ea0798dc)
## Recuperación específica
Listados y herramientas, categorías compactas, ficha/oferta/stock con secciones, menú y vista previa no transaccional, sin solapes.
Implementa listas, alta y edición, categorías, inventario por oferta/sucursal y administración del menú/vista previa. No crear inventario global/ruta nueva, ni eliminar acciones auditadas no visibles en raster. Precio base global vs efectivo de oferta; categoría editable/creable conforme contrato; MXN fijo, sin selector moneda; foto en ficha después de alta, guardado separado con validación real; oferta y ficha guardadas independientemente, stock/ajustes con fuente y confirmaciones. Preservar asignar/quitar sucursal, archivar si procede, validaciones y protección de cambios. Contexto de negocio y ofertas reales, no inventar categorías, importes/fotos ni conteos. Menú publicación/vigencia/contacto y vista previa fiel a G06, no crear reglas de publicación. Expón contratos de lectura/catálogo/oferta, compartidos bajo owner, para Caja y Menú.
## Verificación específica
Alta/edición/validación, renombrar, asignación, base/particular, stock con/sin control/0/positivo, ajuste, 2 sucursales, publicar/pausar y preview sin pedido.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
