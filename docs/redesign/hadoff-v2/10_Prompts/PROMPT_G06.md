# Prompt individual — G06 Menú público y seguimiento
Actúa como subagente frontend dueño del grupo G06, coordinado por el agente principal. No redefinas producto.
- Superficies: S19–21; rutas: /m/[codigo]; /pedido/[token].
- Dependencias: G01 G02 G05.
- Especificación: 06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_SPEC.md.
- Pistas históricas: 9859a4f, 9dc206d, b9ab813; components/menu/public-menu.tsx. Verificar checkout.
- Hallazgos obligatorios: G06-033, G06-034, G06-035, G06-036, G06-037, G06-043. Lee matriz completa 08_Auditoria_Implementacion/MATRIZ_DESVIACIONES.csv y 11_QA/ACCEPTANCE_TEST_MATRIX.csv.
## Referencias canónicas
- 06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_AMPLIO.png — Layout simultáneo catálogo y pedido. (SHA-256 50cb9f66ea66e37d548f619e0fdaa0c5aa268f7e7a203eeb201301159f4c84a8)
- 06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_MOBILE.png — Dos vistas: menú y carrito. (SHA-256 065bcb30d2fa9c5c32d82ac7a0896f9e3892754f1c0f1accaab69089ca85f85e)
- 06_Grupos/G06_MENU_PUBLICO/MENU_PUBLICO_SEGUIMIENTO.png — Solo dos pantallas derechas: pendiente y confirmado; izquierda contexto no normativo. (SHA-256 a1e0c8b1ec1529a1260e470f4168030a48ae36d4d57a8db888eda0255c2cc9f4)
## Recuperación específica
Grid y carrito responsive sin solapes, marca comercio, WhatsApp obligatorio, Powered by CobraVoz, pago por enlace y seguimiento por token.
Implementa experiencia comprador independiente y marca del comercio protagonista con Powered by CobraVoz; selector sucursal publicada único, menú/catálogo según contrato, fotos/placeholder, oferta/precio y stock reales. Mobile listado y barra Ver pedido; tablet/desktop carrito persistente, cantidades coherentes en todas vistas. Validar WhatsApp según fuente, cancelar/cambiar sucursal con tratamiento cesta, mecanismos de pago actuales según SPEC, no añadir selección no existente. No mostrar datos privados. Seguimiento token, espera/confirmado/errores/recuperación último pedido; confirmación solo servidor, etapa operativa distinta; acciones de WhatsApp manuales existentes no envío automático. Vista previa G05 coherente sin habilitar pedidos reales. Preservar vínculos al flujo de pago/retornos y Comandas; no confundir monto comercial y real.
## Verificación específica
Sucursal única/múltiple, cantidades coherentes, carrito vacío/poblado, cambio contexto, datos largos, inválido/pausado/agotado, error de emisión, retorno, token pendiente/confirmado, pago vs etapa.
## Método y entrega obligatorios
1. Lee README, 09_Implementacion/MASTER_PLAN_IMPLEMENTACION.md, 00_Guia/DECISIONES_DE_CORTE.md, 05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md, 08_Auditoria_Implementacion/IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md, 11_QA/PROTOCOLO_QA_VISUAL.md, matriz de aceptación, SPEC completo y conceptos; abre visualmente cada región de cada PNG. Contrasta auditoría, PRD/UX/arquitectura reales y AGENTS.md.
2. Antes de editar, ficha de intención para Lead: referencia/región/hash, viewport, layout, orden, distribución, tamaños CSS de SPEC, paneles, tokens, variantes, estados, excepción PO, criterio, hallazgo, fixture y ruta de código real. Respeta ownership, gate G01 y contrato shared.
3. Recupera UI existente, reutiliza lógica correcta pero no layout genérico alternativo. Componentes reales; no fondos de screenshot, QR de ejemplo, datos falsos ni funciones inventadas. Responsive y a11y; conservar permisos, ámbito, estados, acciones reales. No backend sin autorización PO, pagos reales, deploy, push ni reset.
4. Ejecuta pruebas del repo y app local con fixtures seguros poblados/vacíos. Capturas antes/después 320/390/768 portrait/1024 landscape/1440 según patrón, mismo estado y viewport, scroll, comparativa por región. Reporta computed styles y resultados observables; no score arbitrario. Sin browser/visión/evidencia: BLOCKED.
5. Registra comandos/exit codes, hash referencia, SHA trabajo/servidor, DPR/zoom, fixture, branch/archivos, diferencias y casos. Usa 11_QA/PLANTILLA_REPORTE_GRUPO.md y ACCEPTANCE_TEST_MATRIX.csv. Marca READY_FOR_REVIEW, no autoaprobación ni merge. Revisor independiente/Lead abre paneles, verifica y exige corrección/recaptura. P0/P1, diferencia no autorizada o faltante bloquean. P2 corregir o excepción PO.
