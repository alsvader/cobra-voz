# G07 — Comandas / tablero de preparación
**v1.0 · Concepto aprobado y congelado · 15 diciembre 2026**

> Referencia histórica aprobada. Las capacidades verificadas posteriormente en el código se documentan en [Estado actual de G07](ESTADO_ACTUAL.md), sin modificar este concepto.

S22 /comandas, estrategia C. Fuentes SCREEN_INVENTORY, AUD-007 P1, SCREENSHOTS/comandas por dispositivo, FEATURE_INVENTORY CV-COM-01–04; PRODUCT_UX_AUDIT secciones 6, 8 y 11; G01, G06, DESIGN_SYSTEM_EVOLUTION v1.0. El tablero actual tiene cuatro estados y acciones Empezar y Listo en confirmadas; la auditoría local mostró colisión de columnas por shell 480 px. Mantener transición y visibilidad autorizadas según implementación real, no cambiar reglas ni inventar eventos, rutas, roles o datos. No incorporar Caja a preparación, pantalla fullscreen independiente, impresión, sonido nuevo, drag and drop, SLA, mesas, prioridad manual, filtros avanzados o cancelación de pedidos si no existen.

## Concepto operativo
Tablero dedicado a preparación y entrega, para localizar y avanzar pedidos mediante una acción clara. La misma actualización por servidor alimenta seguimiento G06 según contrato; no inventar sincronización realtime. Contexto del negocio y sucursal activos visibles, consultas del ámbito actual, no mezclar tickets al cambiar de sucursal. AppShell G01: sidebar con Comandas activo en desktop; rail en tablet; Más activo/contextual en mobile, acceso directo Inicio. 

## Etapas
- Confirmadas: folio, hora/tiempo transcurrido según fuente, renglones cantidad × producto, estado financiero confirmado o revisión según datos, origen Menú si definido; «Empezar» CTA y «Listo» alternativa cuando transición existente lo permita (preservar salto directo observado).
- En preparación: misma tarjeta, «Listo» como acción cuando permitida por servicio.
- Listas para entregar: «Entregar» según transición existente; aviso manual por WhatsApp solo si el flujo existente lo ofrece y se cuenta con contacto autorizado. Abrir WhatsApp con mensaje/folio según implementación; no afirmar envío automático.
- Entregadas: estado de entrega y resumen de pedido existente, sin botón para reabrir si no permitido. No inventar timestamps de etapas o tiempos de preparación. Modos de negocio con etapas diferentes: respetar capacidades/configuración existentes, no forzar cocina en catálogo ni añadir otras etapas.
- Estados financieros separados del estado de preparación. Solo servidor confirma pago; un pedido tardío/revisión no debe aparentar pagado o avanzar si contrato no permite. Flujo operativo de aceptación tardía no verificado en auditoría; no agregar acción para compensar. No introducir cobro manual desde tarjeta.

## Tarjeta y jerarquía
Folio completo prominente, tiempo transcurrido desde referencia temporal real (si ausente no mostrar), lista legible de productos/cantidades, estado financiero textual, origen si disponible, acción principal de la etapa y secundaria permitida. No ocultar renglones críticos, permitir wrap y scroll de tarjeta/columna; no añadir monto, notas, nombre de cliente o prioridad si no existen en contrato de comanda. El color del encabezado de columna puede usar tintes neutros/teal y texto; verde éxito reservado para pago confirmado o entrega con etiqueta, no usar color solo. Orden de tickets conforme fuente existente, priorización visual por antigüedad solo si se acuerda y no cambia lógica; contadores por etapa del conjunto real cargado, sin aparentar global si paginado. Mostrar tiempo sin umbral de atraso inventado.

## Adaptación
- Desktop: Kanban de cuatro columnas (Confirmadas, En preparación, Listas para entregar, Entregadas), ancho mínimo legible 240–280 px por columna, distribución fluida. Si ancho residual no permite cuatro, scroll horizontal de tablero con indicación y controles/teclado, no comprimir textos ni CTA. Columnas con encabezados visibles y scroll vertical; mantener tarjetas claras, no imponer alto fijo.
- Tablet landscape: Kanban horizontal táctil, 2–3 columnas visibles y acceso lateral a restantes (cuatro únicamente si caben); tablet portrait utiliza etapas/tabs y lista o tablero 2 columnas si ancho suficiente sin perder contexto. Controles táctiles conforme sistema, evitar gesto drag. 
- Mobile: selector de etapas accesible que permita ver las cuatro (p. ej. rejilla 2×2 con contadores y estado seleccionado programático), lista vertical de etapa activa, tarjeta y acciones grandes; evitar etiquetas recortadas/scroll de tabs sin señal. Nav G01 y safes. No agregar cinco etapas ni cambiar semántica entre dispositivos.
- Acciones: loading y bloqueo por tarjeta mientras mutación, no mover irrevocablemente antes de confirmación del servidor, actualizar datos y reubicar al éxito, error visible y recuperar/reintentar si posible. Mantener foco lógico tras movimiento; no aplicar estado a otros pedidos. No confundir entrega con pago.

## Estados y aceptación
Carga, tablero vacío, etapa vacía con texto específico, error/actualización desfasada, sin permisos o sucursal no aplicable según fuente, múltiples pedidos con folios largos, varios renglones, acciones simultáneas, pago en revisión, fallo al mover. No fabricar latencia de preparación, confirmación de WhatsApp, audio. Validar 320/390/768/1024/1440, zoom, teclado, screen reader, contraste, scroll, cambio de sucursal, avance permitido, atajo Listo si permitido, actualización y estado G06 sincronizado por contrato. No implementar ni certificar operación real.

## Referencias propuestas (concepto aprobado por Product Owner el 15 diciembre 2026)
Lámina desktop con cuatro columnas espacio amplio y varias comandas ficticias; lámina mobile + tablet con etapa activa y tablero adaptable. Estados secundarios en texto y adecuación por dispositivo. 
