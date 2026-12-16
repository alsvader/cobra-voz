# F09 / G01 - Ficha previa y gate 0

Autor: agente principal. Revisor independiente: pendiente (no autoaprobacion).
Rama: `redesign/f09-g01-pilot`; corte: `59a60bf34aa969a182d2561e20bc78eaad1ae971`.
Paquete: `docs/redesign/hadoff-v2/` (nombre recibido, no mover); manifiesto SHA-256 valido, 29/29 PNG.
Lockfile: `package-lock.json`; Next 16.4.6, React 19.3, Tailwind 4.3.3.

## Propiedad y contratos

G01 posee exclusivamente `app/(aplicacion)/inicio/page.tsx`, `components/home/*`,
`components/shell/app-nav.tsx`, `components/ui/app-shell.tsx`, y ajustes de
tokens existentes en `app/globals.css`. Otros grupos no se implementan ni se
integran hasta revision independiente y aprobacion PO. Otros modulos solo
reciben contratos de shell/nav, no cambios de dominio. Se mantienen
`requireMerchantContext`, sucursal activa y selecciones via rutas reales,
`getDailySummary` (suma `payments.amountCents` conciliados), `listRecentMovements`,
voz existente sin emision automatica y modo `focused` de otras rutas.
AUD-001 sigue abierto para G02/integracion.

## Ficha de intencion visual (antes de editar)

| ID / referencia SHA | Estado y viewport | Estructura prevista y excepcion de SPEC |
|---|---|---|
| VIS-002, G01-006/007; `INICIO_MOBILE.png` a308904a | 320x800, 390x844; vacio y poblado | Header blanco con logo oficial y selectores de negocio/sucursal sin truncado irreversible; resumen financiero primero, CTA Ver ventas a la derecha si cabe, debajo a 320; voz 56, manual 48, operacion 2x2, movimientos, nav fija de cinco destinos. Importes y nombres del PNG no son datos reales. |
| VIS-003, G01-001/003/005; `INICIO_TABLET.png` 6e4c7b1b | 768x1024, 1024x768; vacio y poblado | Header con logo/contexto sobre rail de cinco destinos; columnas Cobros+Operacion / Resumen+Movimientos en paneles blancos. Rail continua en 1024; CTA del resumen debajo y ancho util. |
| VIS-001, G01-002/004/008; `INICIO_DESKTOP.png` 70593b92 | 1440x900; vacio y poblado | Sidebar de 224-248px agrupada y logo oficial, header Inicio y contexto, dos columnas con paneles blancos; resumen financiero alto, cifra dominante y CTA debajo. Caja con icono de registradora consistente. |

Tokens existentes: canvas `#F6F8F5`, surface blanco, primary `#107B75`,
financial `#214D4B`, ink `#172D32`, primary-soft `#E0F2EF`, borde
interactivo `#667F79`, DM Sans, radios 12/16, espacios 16/24/32.
El logo de marca no se recrea; el raster no prescribe medidas CSS literales.
Fixture real de desarrollo: usuario demo de Supabase local, DB `127.0.0.1:54322`,
Auth `127.0.0.1:54321`; servidor aislado `localhost:3101`. Ningun cobro,
webhook ni proveedor real. Baseline capturado con Chromium/DPR 1/zoom 100%
en `evidence/G01/59a60bf/baseline/`. Tiene total recibido cero y cinco
movimientos historicos: NO es un estado vacio de actividad ni uno poblado de
recibidos; el sufijo `empty` solo indica el total cero. Deben capturarse
ambos estados genuinos antes de cerrar QA; no sustituirlos por ilustraciones.

## Gate

Baseline y entorno local de lectura operativos. No correr `db:reset` ni suites
E2E que crean/borran tenants sin inspeccion y autorizacion especifica. QA visual
independiente y fixture poblado/vacio completo: pendientes. Estado G01: IN_PROGRESS.
