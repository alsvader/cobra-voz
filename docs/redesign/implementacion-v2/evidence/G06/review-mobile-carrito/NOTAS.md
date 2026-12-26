# G06 móvil — correcciones del carrito

Capturas Chromium es-MX, DPR 1, 320×800 y 390×844, con los fixtures locales
G05 y G06. `panels/` compara ambos catálogos y el estado anterior (`fdac98a`)
con la vista actual. Las capturas con WhatsApp usan un número sintético.

Por indicación del PO, «Ver pedido» permanece visible pero está deshabilitado
sin productos; el título es «Confirmar tu pedido». «Eliminar todos» vacía el
carrito y vuelve al menú. El CTA «Pagar con CoDi» requiere productos y un
WhatsApp válido de diez dígitos. El reintento de un pedido incierto conserva
su acción específica de recuperación con la solicitud original.

La selección se guarda en almacenamiento local por código de negocio y
sucursal, sin incluir el teléfono en el borrador de cesta. Al recargar se
reconcilia con ofertas y existencias vigentes. Se vacía al elegir «Eliminar
todos», cambiar de sucursal o recibir la confirmación de creación del pedido.
Si el navegador bloquea el almacenamiento local, la cesta funciona en memoria
pero no sobrevive a la recarga. No se modifica el backend.

`runtime.jsonl` comprueba estado vacío, conservación al recargar, título,
validación del teléfono, eliminación y una segunda recarga en G05 y G06 a
ambos anchos, sin POST, errores ni desbordamiento. `runtime-sucursal.jsonl`
comprueba la confirmación y el vaciado al cambiar de sucursal en G06. Las
capturas no constituyen aprobación del PO ni validación bancaria.
