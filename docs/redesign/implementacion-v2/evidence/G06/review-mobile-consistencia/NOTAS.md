# G06 móvil — consistencia con el catálogo amplio de G05

Capturas de Chromium, DPR 1, es-MX y viewports 320×800 y 390×844. Cada panel
`catalogos-*` muestra la misma pantalla y tres unidades seleccionadas en G05
Catálogo amplio y G06 Café Central. Los datos, precios y fotografías son los
que suministra cada fixture; no se alteraron para igualar las pantallas.
`baseline/` registra el estado anterior a esta corrección y `after/` el
resultado. Los paneles `G05-antes-despues-*` y `G06-antes-despues-*` comparan
cada fixture antes y después.

La fila reutiliza `ProductThumb`, ya usado en Caja, Productos e Inventario:
48 px a 320 y 56 px desde 360, con icono neutral si falta o falla la foto.
Esta miniatura es menor que la de la lámina G06; se adopta por la indicación
del PO de reutilizar el patrón existente y para dejar espacio legible a nombres
largos en ambos catálogos. La estructura de nombre, precio y cantidades sigue
la referencia pública y los controles mantienen 44×44 px de área táctil.

Diferencias de datos esperadas: G05 tiene una sucursal y no tiene dirección;
G06 tiene dos sucursales publicadas y muestra su dirección real. G05 contiene
más categorías y sus fotos de prueba incluyen recuadros de color; G06 usa
fotos sintéticas. Los nombres largos y las descripciones pueden aumentar la
altura de una fila; se conserva el mismo componente y las mismas reglas.

Los archivos `runtime-*.jsonl` registran cero desborde horizontal y errores
de página, objetivos de 44×44, foco visible, desplazamiento del filtro con
teclado y pie sin obstrucción. No se emitieron pedidos ni se realizaron pagos.
