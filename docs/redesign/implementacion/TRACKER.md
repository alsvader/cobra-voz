# Tracker de implementación G01–G07

Estados: NOT_STARTED / IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / CHANGES_REQUESTED / APPROVED_FOR_INTEGRATION / INTEGRATED_VERIFIED.

| Grupo | Owner | Estado | Rama | Gate visual | Gate funcional | Bloqueos |
|---|---|---|---|---|---|---|
| G01 | Lead | APPROVED_FOR_INTEGRATION | `6aafd86` en `redesign/g01-g07` | Capturas en `docs/redesign/implementacion/evidencia/g01/`. | Vitest de shell y `tsc` en ese corte. | Aún no está en `main`. Badge de `next dev` solo en local. |
| G02 | Lead | APPROVED_FOR_INTEGRATION | `0313797` | Pendiente de captura del formulario. | Vitest de cobro 73 pruebas y `tsc`. | E2E no reejecutado. |
| G03 | Lead | APPROVED_FOR_INTEGRATION | `d434a5c` | Pendiente de captura. | Vitest de mostrador 6 pruebas. | QR abierto y audio existentes. |
| G05 | Lead | APPROVED_FOR_INTEGRATION | menú `9985df9` | Pendiente de captura. | `public-menu.test` 4 pruebas. | |
| G04 | Lead | APPROVED_FOR_INTEGRATION | `8e1c4bc` | Pendiente de captura. | `register-cart.test` 4 pruebas. | |
| G07 | Lead | APPROVED_FOR_INTEGRATION | `346407d` | Pendiente de captura. | `tsc --noEmit`. | Sin drag ni botón en entregadas. |
| G06 | Lead | APPROVED_FOR_INTEGRATION | `9859a4f` | Pendiente de captura. | `public-menu.test` 4 pruebas. | |
| G02 | Lead asigna | NOT_STARTED | | | | AUD-001 antes de darlo por verificado |
| G03 | Lead asigna | NOT_STARTED | | | | |
| G04 | Lead asigna | NOT_STARTED | | | | Depende de G01, G02 y G05 |
| G05 | Lead asigna | NOT_STARTED | | | | |
| G06 | Lead asigna | NOT_STARTED | | | | Depende de G02 y G05 |
| G07 | Lead asigna | NOT_STARTED | | | | Depende de G01 y G06 |

## Validación integrada

- SHA de partida: `55444a3edf240f27dd47616651f346dfff7c1263`
- Pruebas y capturas cruzadas: pendientes
- Fuera de alcance: G08–G10, landing, marca
