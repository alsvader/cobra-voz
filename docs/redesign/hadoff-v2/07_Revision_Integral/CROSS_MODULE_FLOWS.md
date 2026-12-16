# CobraVoz — Mapas de flujos transversales
**Fase 07 · v1.0 · Aprobado y congelado por Product Owner · 16 diciembre 2026**

Fuente: SCREEN_INVENTORY, diez SPEC v1.0 de F06, DESIGN_SYSTEM_EVOLUTION v1.0. Mapas lógicos, no rutas nuevas ni prototipos ejecutables. Toda mutación, permiso, persistencia y recuperación está sujeta al contrato real. La especificación del grupo conserva normatividad.

## F01 — Cobro por voz o manual
G01 Inicio → voz (permiso, escucha, procesamiento; manual alternativo) o manual → G02 captura/confirmación → emisión según radio QR / Notificación / Enlace. Notificación requiere teléfono; referencia opcional 1–7 dígitos. QR válido y regreso externo no equivalen a pago. G02 espera → consulta/conciliación real → resultado verificado → G08 detalle y G01 resumen. Si generación incierta, consulta interrumpida, expiración o cierre local, preservar estado y acciones reales; no repetir cobro sin reconciliar. G10 acompaña desconexión.

## F02 — Mostrador / Modo Fila
G01 → G03 Mostrador → QR abierto por negocio/sucursal y reglas vigentes → cliente introduce importe en banco → evento nuevo conciliado → monto recibido y registro → anuncio en cola si activado/desbloqueado → G08 y G01. No atribuir importe comercial fijo ni anunciar eventos repetidos. Preferencia general G09 no equivale a habilitación de audio del navegador en G03. Mantener recuperación, impresión y vigencia según contrato.

## F03 — Caja
G05 catálogo y oferta de sucursal → G04 Caja → selección/edición cantidades → venta actual → Cobrar directo por QR (DEC-G04-01) → G02 espera/resultado → G08 y G01; nueva venta en Caja solo según estado y reglas de limpieza. Cancelar antes de emitir afecta carrito, no pago bancario. Si cambia disponibilidad o contexto, reconciliar o confirmar descarte conforme contrato. Inventario se actualiza por lógica existente, no por diseño. No método selector ni segunda revisión.

## F04 — Menú público
G05 ficha/ofertas/gestión → vista previa no transaccional reutiliza G06 → enlace público por negocio → comprador elige sucursal publicada → oferta y carrito → WhatsApp válido → Pagar con CoDi (enlace existente) → pedido/token y proveedor → G02 retorno informativo → G06 seguimiento por token. Verificación del servidor determina el estado. Recuperación por token y último pedido, no por folio especulativo. Sin QR nuevo, sin login comprador, sin avisos automáticos inventados. Si cambia sucursal con carrito, proteger selección y no mezclar ofertas. Si envío incierto, distinguir pedido creado de no creado.

## F05 — Pedido confirmado y preparación
G06 seguimiento de pedido → pago conciliado y estado operativo permitido → G07 Comandas en ámbito correcto → Confirmadas → En preparación → Listas para entregar → Entregadas (atajo Listo solo si permitido). Cada transición necesita confirmación del servicio; el estado financiero es independiente. G06 presenta progreso únicamente donde modalidad/estado lo permiten. G07 puede conservar acción manual WhatsApp existente. No prometer actualización en tiempo real tras pago: verificar mecanismos y refresco actuales; no añadir aceptación de revisión tardía sin interfaz/contrato validado.

## F06 — Contexto y finanzas
G09 negocio/sucursal activa → G01 AppShell y contexto → G03/G04/G05/G07/G08 según permisos; selección en uso no equivale a negocio/sucursal habilitados. Respetar protecciones de última entidad habilitada. G08 lista → detalle independiente de solo lectura → regresar con filtros si factible. G01 resumen y G08 resumen usan importes recibidos conciliados y ámbito explícito, no asumen que filtros de historial o sucursal alteran el agregado. Detalle refleja contexto histórico registrado, nunca selector editable o datos inferidos del contexto actual.

## F07 — Identidad, sesión y conectividad
S01 landing preservada → G10 acceso/registro por separado → sesión autorizada → destino permitido G01; G09 cerrar sesión → acceso. Sin nuevos campos/proveedores o cambios de permisos. Si se pierde conexión antes de emitir, bloquear emisión; si ya se emitió, preservar última información legítima y aviso de verificación no disponible → reconectar y consultar estado existente → G02/G08 resultado real. Fallback PWA sin datos sensibles; no caché privada nueva ni cola financiera offline.

## Criterios compartidos
- Identidad y contexto inequívocos, navegación de regreso, sin callejón visual sin salida; acciones existentes condicionadas por permisos/estado.
- Comercial, solicitado y recibido no son intercambiables; verde y audio de pago solo ante evidencia válida. Datos de piloto por configuración, no cifras de PNG.
- Mostrar incertidumbre sin simular fallo o éxito; conservar idempotencia, referencia y correlación.
- Cada ruta se comprueba en tamaño adecuado al dispositivo; navegación por teclado/foco y reflow sin alterar estado.
- Pruebas descritas son escenarios de aceptación para F08/F09; no se ejecutaron en la aplicación en F07.
