# G06 — checkpoint móvil, revisión visual

Comparación de las láminas normativas con la aplicación en Chromium, DPR 1,
es-MX, 320×800 y 390×844. `baseline/` procede de `cae867f`; `after/`
contiene la aplicación y `panels/` compara cada referencia con ella. El
fixture es sintético y local; las credenciales y tokens están en `/tmp`.
Las fotografías de productos para este fixture son recortes de la lámina
sintética aprobada, usadas solo como datos visuales de la base local.

## Diferencias deliberadas o impuestas por datos y SPEC

- El marco exterior de las láminas es ilustrativo: se mantiene el canvas y
  el contexto sin marco aprobados en el sistema. La SPEC fija `#F6F8F5`.
- Se muestra «Menú» o «Catálogo» según la configuración real. La cantidad
  disponible procede de la oferta real y se muestra cuando existe.
- El orden de categorías y productos viene de la consulta existente; no se
  reordenan datos reales para reproducir el ejemplo de la lámina.
- Los blancos de los controles son 44×44 px aunque el borde visible es más
  pequeño. En 320 px la miniatura del carrito se reduce para dar al nombre
  suficiente espacio; la estructura sigue la fila de la venta de Caja.
- El carrito muestra explícitamente el precio unitario y el subtotal se
  identifica también para lectores de pantalla. El importe de prueba solo
  aparece si el contrato del entorno lo indica; el fixture usa el adaptador
  local sin piloto, por eso no aparece el aviso ilustrativo de $0.01. El CTA
  no lleva QR porque el pago usa enlace.
- La sucursal de seguimiento se muestra como texto, nunca selector; el total
  aparece una sola vez. El importe recibido proviene de la conciliación del
  fixture ($155), no del ejemplo de la lámina ($0.01).
- El servicio de seguimiento actual entrega instantáneas de nombre, cantidad
  y precio pero no una referencia pública a la imagen del producto; por ello
  sus renglones no muestran las fotos de la lámina. No se modifica el backend
  ni se inventan imágenes para pedidos históricos.
- La vista previa conserva el contexto de administración, añade un único
  aviso de preview y utiliza el mismo catálogo; no permite emitir pedidos.

## Comprobaciones

`runtime-funcional.jsonl` registra foco inicial visible, botón de 44×44,
confirmación de cambio de sucursal, teléfono inválido sin POST y vista previa
sin CTA ni solicitud de pedido. Capturas y runtime no registran desborde
horizontal ni errores de página en los recorridos ejecutados. Las imágenes
son evidencia visual, no aprobación del PO ni veredicto funcional completo.
