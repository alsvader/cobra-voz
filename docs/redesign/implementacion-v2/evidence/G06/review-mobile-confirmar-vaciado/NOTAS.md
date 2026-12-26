# G06 móvil — confirmar el vaciado

Al elegir «Eliminar todos» se abre el diálogo compartido con «Eliminar todos»
y «Cancelar». Cancelar mantiene el pedido; confirmar lo vacía y regresa al
menú. El foco inicial se sitúa en «Cancelar» y Escape cancela el diálogo.

`runtime.jsonl` registra ambos caminos para G05 y G06 a 320×800 y 390×844,
Chromium DPR 1 y es-MX. Cancelar conserva la selección incluso tras recargar;
confirmar la elimina también tras recargar. Los recorridos no emitieron
pedidos ni registraron desbordamiento o errores de página.
