# G06 móvil — correcciones del PO

Capturas Chromium a 320×800 y 390×844, DPR 1 y es-MX. Los paneles
`catalogos-*` comparan G05 Catálogo amplio y G06 Café Central con los datos de
cada fixture; `baseline/` registra la revisión anterior y `after/` la actual.

Por indicación del PO, esta versión reutiliza directamente `CatalogSearch`,
`CategoryChips`, `useShowMore` y `ShowMoreFooter` de Caja/Productos. Los
chips usan los mismos iconos, forma y comportamiento de desplazamiento; el
catálogo muestra 30 productos y permite agregar tandas de 30. La búsqueda
filtra el conjunto completo, no solamente la tanda visible.

La barra inferior usa la composición, color `#214D4B` y medidas de la barra
de Caja; permanece visible también con cero unidades. Al abrir un pedido
vacío el CTA de pago está deshabilitado. En S18 la barra queda por encima de
la navegación de administración y la vista previa no emite pedidos. El
nombre del producto y el precio tienen mayor jerarquía y el precio usa el verde
primario. Se retira el texto visible «Menú» de la cabecera.

Estas indicaciones del PO prevalecen sobre las diferencias de la
lámina G06 en chips, búsqueda, barra inferior y tamaño de miniatura. El
catálogo conserva fotos y datos realmente publicados para cada sucursal.

`runtime-ajustes.jsonl` registra a ambos anchos la barra en cero, el carrito
vacío, la validación de búsqueda sin resultados, ausencia de POST y de errores;
G05 pasa de 30 a 60 productos y enfoca la primera fila nueva. `runtime-preview`
comprueba que el aviso de preview sigue visible al abrir el carrito y que no
se emiten pedidos. Las capturas son evidencia para revisión, no aprobación del
PO ni validación funcional independiente.
