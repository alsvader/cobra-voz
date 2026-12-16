# PRECHECK — rediseño G01–G07

Fecha: 15 de diciembre de 2026. Solo lectura del paquete y del checkout, salvo este directorio de evidencia (fuera del handoff, para no alterar `MANIFEST_SHA256.txt`).

## Gate

**P0 abierto para G01.** No hay bloqueo de rutas, hashes ni cambios ajenos. **AUD-001 bloquea liberar G02, el detalle de venta y cualquier mensaje que atribuya al banco el importe comercial.** No bloquea construir Inicio: el resumen de hoy ya suma pagos conciliados.

## Paquete

- Ruta: `docs/redesign/handoff-g01-g07/`
- `shasum -a 256 -c MANIFEST_SHA256.txt`: 177 OK, 0 FAILED.
- Histórico `09_Archivo_Historico/` no es fuente visual. Mobile vigente: `06_Grupos/G01_HOME/INICIO_MOBILE.png`.

## Repositorio

| Campo | Valor |
|---|---|
| Rama de partida | `main` |
| HEAD | `55444a3edf240f27dd47616651f346dfff7c1263` |
| Baseline de auditoría | `dbfb0a227159cff0c3c527b8e384ac4d7eecec23` |
| Deriva | Un commit posterior, solo documentación: categorías y comandas marcadas resueltas. El código de ese padre es el baseline. |
| Cambios previos | Únicamente `docs/redesign/` sin seguimiento. No se hizo reset ni checkout destructivo. |
| Rama de trabajo | `redesign/g01-g07` |
| Scripts | `dev`, `build`, `lint`, `typecheck`, `test` (vitest), `e2e` (Playwright, proyecto `chromium-mobile` / Pixel 7), `check` |
| Entorno | No hay `.env.local` ni `node_modules` en este checkout. La instalación de dependencias es el primer paso de ejecución. Sin simulador no hay captura autenticada ni cobro, ni siquiera simulado. |

## AUD-001 (evidencia en HEAD)

`getDailySummary` suma `payments.amountCents` conciliados del día comercial. El éxito de cobro no: `components/charge/charge-view.tsx` arma «El banco confirmó el pago de {formatMxn(charge.amountCents)}». El detalle de venta separa solicitado y recibido, pero el solicitado sale de `charges.amountCents` (`modules/sales/service.ts`). En piloto real, QR, notificación y enlace piden $0.01 y el cobro guarda el importe comercial. Mostrador es importe abierto. No se cambia el monto enviado al banco.

## Mapa S04–S22 / S30–S31

| Id | Ruta | UI actual | Pruebas cercanas |
|---|---|---|---|
| S04–S05 | `/inicio` | `app/(aplicacion)/inicio/page.tsx`, `AppShell`, `AppNav`, `VoiceCapture`, `DailySummary`, `MovementHistory` | `e2e/charge-amount.spec.ts`, `e2e/sales.spec.ts` |
| S06–S07 | `/cobro/confirmar` | `confirm-amount-screen.tsx`, `amount-input.tsx` | `e2e/charge-amount.spec.ts`, `components/charge/charge.test.tsx` |
| S08–S09 | `/cobro/[id]` | `charge-view.tsx`, `charge-screen.tsx`, `codi-qr-card.tsx` | `e2e/charge-p03.spec.ts`, `charge-screen.test.tsx` |
| S10 | `/mostrador` | `counter-screen.tsx` | `components/counter/counter-screen.test.tsx` |
| S11 | `/caja` | `register-cart.tsx` | `register-cart.test.tsx`, `modules/register` |
| S12–S18 | `/productos` y altas, categorías, menú | `components/catalog/*` | `product-form.test.tsx` |
| S19–S21 | `/m/[codigo]`, `/pedido/[token]` | `public-menu.tsx`, `order-status.tsx` | `public-menu.test.tsx` |
| S22 | `/comandas` | `kitchen-board.tsx` | `modules/menu/menu-order.db.test.ts` |
| S30–S31 | `/enlace/pago-completado`, `/enlace/pago-cancelado` | páginas de retorno; no confirman el pago | e2e de enlace, si existe |

Landing (`app/(landing)`), acceso, registro, ventas, negocios, sucursales y configuración quedan fuera de G01–G07. Siguen en el `AppShell` enfocado de 480 px.

## Tokens y marca

`app/globals.css` ya tiene canvas `#F6F8F5`, surface `#FFFFFF`, primary `#107B75`, ink `#172D32`, borde `#D7E3DE`, DM Sans y `--container-shell: 480px`. Faltan, y se agregan sin borrar los actuales: `primary-soft`, `primary-hover`, `primary-pressed`, `financial`, `on-financial`, `surface-subtle`, `border-interactive`, `ink-500`. Logo oficial: `components/brand/logo.tsx` → `/brand/logos/cobravoz-logo-primary.svg`. El verde del SVG no se recolorea.

## Contratos que se reutilizan

- Sesión y comercio: `requireMerchantContext`, `listMerchantsForUser`.
- Sucursal activa: `findActiveBranchForUser`, `listBranchesForMerchant`. Cambio de contexto: rutas existentes `/negocios` y `/sucursales` (`businessesPath`, `branchesPath`).
- Resumen recibido: `getDailySummary`. Actividad: `listRecentMovements` (orden descendente). El importe de cada fila sigue siendo el del cobro; la fila lo rotula «Importe», no «recibido».
- Voz: `VoiceCapture` (pulsar y mantener, 15 s, no crea el cobro). La barra es solo presentación.
- Stock, audio de mostrador y estados de pago no se tocan en G01.

## Ownership

| Dueño | Archivos | No toca |
|---|---|---|
| G01 (lead) | `app/globals.css` (solo alias nuevos), `components/ui/app-shell.tsx` (`frame`), `components/shell/**`, `components/sales/app-nav.tsx` (reexport), `components/home/**`, `app/(aplicacion)/inicio/page.tsx`, presentación `bar` de `VoiceCapture`, filas `card` del historial reciente, e2e de Inicio que citan el copy viejo | Landing, auth, módulos de pago, montos, migraciones |
| G02 | `components/charge/**` salvo el contrato `appearance` de la voz, `app/(aplicacion)/cobro/**`, `app/enlace/**` | Shell, catálogo, mostrador |
| G03 | `components/counter/**`, `app/(aplicacion)/mostrador/**` | Importes fijos del piloto, shell |
| G04 | `components/register/**`, `app/(aplicacion)/caja/**` | Alta de productos, comandas |
| G05 | `components/catalog/**`, `app/(aplicacion)/productos/**` | Menú público del cliente, caja |
| G06 | `components/menu/public-menu.tsx`, `order-status.tsx`, `order-poll.tsx`, `app/m/**`, `app/pedido/**` | Comandas del comercio, shell |
| G07 | `components/menu/kitchen-board.tsx`, `app/(aplicacion)/comandas/**` | Pago, menú del cliente |

Correcciones a tokens, `AppShell` o navegación vuelven al lead. G02, G03 y G05 pueden ir en paralelo después de integrar el contrato de G01, en archivos disjuntos. G04 espera G01+G02+G05. G06 espera G02+G05. G07 espera el contrato de G06 y el shell.

## Fuera de este corte

G08 ventas, G09 negocios/sucursales/configuración, G10 acceso/registro/offline, G11 landing, rebranding, deploy y pagos reales.
