# Tracker de implementación G01–G07

Estados: NOT_STARTED / IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / CHANGES_REQUESTED / APPROVED_FOR_INTEGRATION / INTEGRATED_VERIFIED.

SHA de trabajo: `b9ab813` en `redesign/g01-g07`, más el arreglo de la barra de Ventas aún sin commit. No está en `main`.

| Grupo | Owner | Estado | Rama | Gate visual | Gate funcional | Bloqueos |
|---|---|---|---|---|---|---|
| G01 | Lead | READY_FOR_REVIEW | `6aafd86` | `evidencia/gate/b9ab813/*-inicio*`. Sin P0/P1. | Vitest de shell. E2E de Inicio en la suite. | Badge de `next dev` solo en local. |
| G02 | Lead | READY_FOR_REVIEW | `0313797` | `*-cobro-confirmar`. Sin espera ni pago capturados. | Vitest de cobro. E2E de importe. | No se emitió cobro en la evidencia. |
| G03 | Lead | READY_FOR_REVIEW | `d434a5c` | `*-mostrador`. | Vitest de mostrador. | QR de prueba del simulador. |
| G04 | Lead | READY_FOR_REVIEW | `8e1c4bc` | `*-caja`. | `register-cart.test`. | |
| G05 | Lead | READY_FOR_REVIEW | `fc0159f` | `*-productos`, `*-inventario`, `*-ficha`, `*-categorias`, `*-menu`, `*-vista`. | Prueba de inventario. | Sin fotos en el fixture. |
| G06 | Lead | READY_FOR_REVIEW | `b9ab813` | `*-menu-publico*`. Seguimiento sin pedido. | `public-menu.test` 5 pruebas. | |
| G07 | Lead | READY_FOR_REVIEW | `346407d` | `*-comandas` vacías. | `tsc` en el build. | Sin comandas de ejemplo. |

## Validación integrada

- SHA de partida: `55444a3edf240f27dd47616651f346dfff7c1263`
- Informe visual: `docs/redesign/implementacion/GATE_VISUAL.md`
- Build de producción: `npm run build` correcto el 16 de diciembre de 2026
- Playwright `chromium-mobile`: 120 passed en 31.9 s, el 16 de diciembre de 2026, contra el build de `b9ab813`. La primera pasada tuvo 119 y 1 fallo: el enlace «Ver ventas» también coincidía con «Ventas». El spec ahora pide el nombre exacto.
- Fuera de alcance: G08–G11, landing, marca, merge a `main`

## P2 aceptados en esta tanda

Fotos ausentes, una sola sucursal, «Quedan N» cuando hay conteo, botones deshabilitados con el color primario atenuado, comandas vacías sin cuerpo de columna, y estados de cobro o seguimiento sin pedido. Detalle en el informe visual.
