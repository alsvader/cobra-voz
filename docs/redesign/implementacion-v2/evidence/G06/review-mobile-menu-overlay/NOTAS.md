# G06 — menú móvil como capa superpuesta

El PO señaló dos problemas del menú móvil del menú público: al abrirse
empujaba el catálogo hacia abajo en vez de quedar por encima, y solo se
cerraba con el ícono de la X.

## Cambio

`components/menu/public-menu.tsx`:

- El panel sale del flujo del encabezado: se posiciona `absolute` justo
  debajo de la barra superior, dentro de un contenedor `z-40`. El contenido
  del catálogo no se mueve ni un píxel.
- Ocupa todo el ancho: sin márgenes laterales, con solo un borde superior
  que lo separa de la barra y las esquinas inferiores redondeadas
  (`rounded-b-2xl`, 16 px), de modo que se lee como una extensión del
  encabezado.
- Se añade un velo (`bg-black/40`) que cubre el contenido de debajo mientras
  el panel está abierto, para que se lea como capa y no como parte de la
  página. Queda debajo del panel y no cubre la barra superior, así que la X
  sigue siendo clickeable.
- Cierre por tres vías: la X, un toque fuera del panel y `Escape`. El toque
  fuera se detecta con un `pointerdown` en el documento que ignora el panel
  y el botón que lo abre; `Escape` devuelve el foco al botón.
- El panel se cierra solo al pasar a escritorio (`min-width: 768px`), igual
  que el resto de la navegación móvil.
- Se añaden `cursor-pointer` y transición a los elementos del panel, que
  tampoco los tenían.

`app/globals.css`:

- Se restituye `--color-black` en `@theme`. La paleta por defecto está
  borrada con `--color-*: initial` y solo se redeclaraba `--color-white`, así
  que `bg-black/40` no generaba ningún color: el velo era invisible. El
  mismo defecto afectaba al degradado del banner público
  (`from-black/80`) y a los velos de `ConfirmDialog`
  (`backdrop:bg-black/50`).
- Se añade la animación de entrada del panel (`menu-panel`, 160 ms,
  `ease-out-strong`, desde `translateY(-4px) scale(0.98)`), que respeta
  `prefers-reduced-motion` por la regla global existente.

## Evidencia

Capturas a 390×844, DPR 2, sobre el fixture sintético local `G06 Café
Central`:

- `comparativa.png`: cerrado y abierto, lado a lado. La barra de búsqueda y
  la primera tarjeta quedan en la misma posición vertical en ambos estados
  (desplazamiento medido: 0 px).
- `menu-abierto-390.png`: el panel abierto con el velo sobre el catálogo.

Comprobaciones medidas con Playwright en el navegador:

| Comprobación | Resultado |
| --- | --- |
| El contenido se desplaza al abrir | 0 px (buscador y tarjeta) |
| Ancho del panel | 390 px de 390 (borde a borde, esquinas inferiores de 16 px) |
| El panel se superpone al buscador | Sí (64–290 px sobre un buscador en 278 px) |
| Cierra al tocar fuera | Sí |
| Cierra con la X | Sí |
| Cierra con `Escape` | Sí |
| Un toque dentro del panel lo mantiene abierto | Sí |
| El velo oscurece el fondo | Blanco `#ffffff` → `#989898` |

`components/menu/public-menu.test.tsx` añade una prueba que exige el cierre
por toque fuera, por `Escape` y que el panel esté fuera del flujo. Suite
completa: 587 pruebas aprobadas. Evidencia visual, no aprobación del PO.
