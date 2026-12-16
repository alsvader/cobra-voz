# G03 — Mostrador / Modo Fila
**v1.0 · Concepto aprobado y congelado · 15 diciembre 2026**

S10, /mostrador, estrategia C (experiencia especializada). Fuentes: SCREEN_INVENTORY S10, PRODUCT_UX_AUDIT AUD-008 y secciones 6, 8, 10; SCREENSHOTS/mostrador por dispositivo, DESIGN_SYSTEM_EVOLUTION v1.0, G01, G02. Mantener marca y tokens aprobados, sin alterar rutas, integraciones, atribución o reglas de cobro.

## Objetivo
Convertir la pantalla existente de QR fijo por sucursal en una terminal visual y sonora para el comerciante, legible a distancia y capaz de atender sucesivos pagos sin emitir un QR por operación. Modo Fila es el comportamiento del Mostrador, no una nueva ruta ni un segundo producto. El comprador escanea el QR desde su app bancaria, introduce su propio importe y autoriza. QR fijo de importe abierto es la excepción a la regla de un centavo del piloto de cobro puntual.

## Jerarquía
- Encabezado con «Mostrador», negocio/sucursal activos, acción de regreso/navegación según AppShell G01.
- Área de escaneo: QR fijo real, soporte CoDi, espacio blanco y quiet zone, tres instrucciones breves: escanea, introduce importe, confirma. Conservar impresión del QR existente. En fixtures indicar que no es utilizable; nunca mock QR en producción.
- Área de confirmación: «Último pago recibido», monto efectivamente conciliado y verificado como protagonista, hora si disponible y estado textual. En vacío, «Aún no hay pagos» solo si se conoce el estado de la lista; si se interrumpe verificación, informar que no se puede actualizar en lugar de afirmar ausencia de pagos.
- Estado y activación de sonido visibles, respetar desbloqueo por interacción y comportamiento actual «Sonido activado» deshabilitado tras activación. No inventar un test de sonido o control de volumen; audio únicamente para pagos nuevos verificados, sin superposición ni duplicados.
- «Pagos recientes» del QR correspondiente, importe, hora, estado y acceso a detalle ya existente. Diferenciar cada pago aunque tenga el mismo importe. No inventar saldos, métricas ni estado de conexión si no existe fuente; mantener estados de carga, error y actualización disponibles.
- Confirmación nueva mediante fondo de éxito suave, icono y texto destacados en la tarjeta, además del feedback visual/sonoro ya existente. Mantener último confirmado y lista, sin reemplazar el QR, bloquear el siguiente cliente ni sugerir confirmación por escaneo. Sin destellos, respetar movimiento reducido y anuncios accesibles sin repetición innecesaria.

## Composición por dispositivo
- Mobile: contexto; QR e instrucciones primera superficie; tarjeta de último pago y control de sonido inmediatamente próximos; impresión y lista accesibles por scroll. Mantener QR suficientemente grande; feedback nuevo visible sin desplazar al usuario ni ocultar QR.
- Tablet vertical: misma lógica con superficies más amplias; si caben dos zonas sin comprometer QR y legibilidad, usar dos columnas.
- Tablet horizontal y desktop: layout adaptable de dos áreas simultáneas, izquierda QR grande e instrucciones/impresión; derecha último pago, sonido y lista. Mantener contexto y navegación coherentes con G01, sin límite 480px del shell anterior. No agregar modo pantalla completa independiente en este alcance.
- Paleta y semántica: fondo #F6F8F5, superficie #FFFFFF, primario #107B75, tinta #172D32, estados semánticos aprobados; verde éxito únicamente para confirmación real. Contraste y tamaño de controles conforme al sistema.

## Aceptación
Preservar QR fijo y flujo de importe abierto, impresión, detección de nuevos pagos, cola de audio y acceso a detalle. Pruebas futuras con dos pagos consecutivos del mismo monto, historial tras recarga, audio bloqueado, estado sin datos, fallo de verificación, zoom, 320–1440 px, teclado, tablet y visibilidad a distancia. Distinguir fixtures de reales; no se ha hecho prueba física en la auditoría. No prometer compatibilidad con todo banco. Concepto aprobado el 15 diciembre 2026. Generadas referencias mobile, tablet y desktop; especificación y estados en MOSTRADOR_SPEC.md, pendientes de aprobación visual. No implementación.
