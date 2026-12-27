# G06 — escritorio, accesos del header: «Mis compras» y «Tu pedido»

El PO señaló que la píldora «Tu pedido (n)» del header de escritorio abría
la vista del pedido pero no daba ninguna señal de interacción: sin cambio en
hover, sin pulsación y con el cursor de flecha (Tailwind v4 ya no aplica
`cursor: pointer` a los `button`). Después pidió el mismo feedback para
«Mis compras», que entonces era solo un texto con subrayado, y finalmente
pidió conservar jerarquía entre los dos accesos en vez de dos píldoras con
borde idéntico.

## Cambio

`components/menu/public-menu.tsx`, accesos del header de escritorio:

- **«Tu pedido» (acción principal):** píldora con borde `white/40`.
- **«Mis compras» (navegación secundaria):** píldora fantasma, sin borde;
  el mismo contorno aparece solo al interactuar. Lleva el icono
  `ReceiptText` de Lucide para alinearse con «Tu pedido» y con el menú
  móvil.
- Ambos comparten `min-h-11` (44 px), `cursor-pointer`, `rounded-full`,
  transición de `background-color`, `border-color` y `scale` a 150 ms con
  `ease-out-strong` (rango 150–200 ms de `docs/DESIGN.md` §8), hover
  `bg-white/15` y presionado `bg-white/25` + `scale(0.97)`.
- «Tu pedido» suma `hover:border-white/80` y, deshabilitado,
  `pointer-events-none` para no responder ni mostrar cursor de mano con la
  cesta vacía.
- En el menú móvil, «Mis compras» recibe el mismo icono `ReceiptText` que
  ya tenía «Tu pedido».

## Evidencia

Capturas a 1440 px, DPR 2, sobre el fixture sintético local `G06 Café
Central` con un pedido guardado (`CV-0001`, $155.00) para que «Mis compras»
se muestre:

- `header-escritorio.png`: header completo en reposo. «Tu pedido» conserva
  el borde; «Mis compras» es fantasma.
- `estados-boton-mis-compras.png`: la misma franja en reposo, hover sobre
  «Mis compras» y presionado. «Tu pedido» permanece en reposo para comparar.
- `estados-boton-pedido.png`: los tres estados de «Tu pedido».
- `menu-movil.png`: menú móvil con el icono en «Mis compras».

| Estado medido | Mis compras (fondo / borde) | Tu pedido (fondo / borde) |
| --- | --- | --- |
| Reposo | transparente / 0 px | transparente / 1 px `white/40` |
| Hover | `#2b4c4b` / 0 px | — |
| Presionado | `#446260`, `scale(0.97)` / 0 px | — |

`components/menu/public-menu.test.tsx` comprueba que ambos accesos comparten
hover, pulsación y cursor, y que solo «Tu pedido» lleva borde en reposo. La
suite completa queda en 586 pruebas aprobadas. Evidencia visual, no
aprobación del PO.
