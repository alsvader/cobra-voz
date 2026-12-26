# G06 móvil — ajustes de «Tu pedido»

Capturas de G05 amplio y G06 Café Central a 320×800 y 390×844 en Chromium,
DPR 1, es-MX. `baseline/` registra el estado anterior, `after/` el actual y
`panels/` incluye la comparación entre catálogos, antes/después y con la lámina.

Por indicación del PO, «Volver al menú» es verde y más grande; negocio,
sucursal y dirección tienen mayor jerarquía. La tarjeta de total usa el mismo
color y composición que Venta actual en Caja y conserva «productos» para el
conteo. El botón de CoDi incorpora un icono de QR decorativo. Esta indicación
explícita del PO sustituye la instrucción visual anterior de G06 que omitía
el icono: el checkout sigue usando el enlace existente y no genera un QR.
La tarjeta financiera también es una excepción solicitada frente al total
claro de la lámina original.

`runtime-pedido.jsonl` registra carrito vacío, CTA deshabilitado, icono,
foco con teclado, cero desbordamiento y ausencia de POST y errores en ambos
catálogos y tamaños. No se emitieron pedidos ni pagos durante las capturas.
