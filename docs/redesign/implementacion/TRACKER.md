# Tracker de implementación G01–G07

Estados: NOT_STARTED / IN_PROGRESS / BLOCKED / READY_FOR_REVIEW / CHANGES_REQUESTED / APPROVED_FOR_INTEGRATION / INTEGRATED_VERIFIED.

| Grupo | Owner | Estado | Rama | Gate visual | Gate funcional | Bloqueos |
|---|---|---|---|---|---|---|
| G01 | Lead | READY_FOR_REVIEW | `redesign/g01-g07` (sin commit) | Capturas en `docs/redesign/implementacion/evidencia/g01/` a 320, 390, 768, 1024, 1440 y hoja Cobrar. Cero real, sin movimientos. | `tsc --noEmit` ok. Vitest de shell, voz e historial ok. E2E de Playwright no reejecutado. | El badge de `next dev` tapa la etiqueta Inicio en local. No hay fila con pago conciliado en la evidencia. |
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
