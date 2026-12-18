# G03 - Implementación F09 de Mostrador

**Estado (17 diciembre 2026): READY_FOR_REVIEW, sin cierre de QA.** Cada
versión fue revisada y aprobada por el PO en la app real, en móvil, tablet y
desktop, como revisor distinto del autor. La aprobación cubre la composición
visual de cada versión; no certifica pagos reales, QR bancario real, QA
funcional con proveedor ni F10. El resumen del programa está en
`F09_ESTADO.md`.

Autor: agente principal. Rama `redesign/f09-g03-mostrador`, base `74aa343`
(G02 integrado). Código evaluado: `ec328de`. Commits: `5132f2d` (mobile),
`f4eaa14` (tablet), `ec328de` (desktop), `5605d63` (evidencia). Integrada a
`main` local por avance rápido hasta `5605d63` (17 diciembre 2026) y
publicada en `origin/main`; sin despliegue y sin cambios de pagos,
adaptadores ni endpoints. Smoke posintegración a 390/1024/1440 px: QR
240/320/352, lista, sonido y sin desborde PASS; evidencia en
`evidence/G03/ec328de/integrated/`.

Referencias canónicas (paquete congelado `docs/redesign/hadoff-v2/`):
- `06_Grupos/G03_MOSTRADOR/MOSTRADOR_MOBILE.png`
  (`3290363773538c0cd5cfa4a3073d414443166121db23aa693ffde1412fe79141`)
- `06_Grupos/G03_MOSTRADOR/MOSTRADOR_TABLET.png`
  (`1a755aacdceeaca25951c0a4813b27e804fdc523f7e8ac51cb2622f8e33b2fb2`)
- `06_Grupos/G03_MOSTRADOR/MOSTRADOR_DESKTOP.png`
  (`043ef04cfeca101207f0cc81cb6c3f8d1e6bc0299cd6d3bbeaa60a564051b9d7`)

Manifiesto `MANIFEST_SHA256.txt`: verificado, 0 archivos con fallo.

## Versiones y commits

| Versión | Ruta | Referencia | Commit | Aprobación PO |
| --- | --- | --- | --- | --- |
| Mobile | `/mostrador` | `MOSTRADOR_MOBILE.png` | `5132f2d` | Visual manual, 17 dic 2026 |
| Tablet | `/mostrador` | `MOSTRADOR_TABLET.png` | `f4eaa14` | Visual manual, 17 dic 2026 |
| Desktop | `/mostrador` | `MOSTRADOR_DESKTOP.png` | `ec328de` | Visual manual, 17 dic 2026 |

Tablet incluye además el ajuste aprobado por el PO de aplicar el fondo
financiero de «Último pago recibido» también en mobile.

## Ficha de intención previa

| Criterio ID | SPEC + ref hash/región | Ruta / componente | Estado / fixture / viewport | Composición y tokens esperados | Excepción PO |
| --- | --- | --- | --- | --- | --- |
| VIS-012 / G03-014 / G03-015 | SPEC G03; `MOSTRADOR_MOBILE.png` (cabecera, QR/pasos, último pago, sonido, recientes) | `app/(aplicacion)/mostrador/page.tsx`; `components/counter/counter-screen.tsx`, `counter-payment-row.tsx`, `pay-steps.tsx`, `payment-toast.tsx`; `components/charge/codi-qr-card.tsx` | 320×800, 390×844; poblado, vacío, carga, error, QR pendiente/incierto, sucursal, sonido, print | Columna: cabecera G01 con logo/contexto y chevron, barra teal «Mostrador» no interactiva, tarjeta QR con QR real + pasos + imprimir, último pago, sonido, pagos recientes y nav G01 | QR 240 px (232 en 320) y tarjeta financiera `#214D4B` en mobile; pasos unificados; botón local de simulación visible |
| VIS-013 / G03-016 | SPEC G03; `MOSTRADOR_TABLET.png` (rail, dos zonas, QR/pasos, pago/sonido/recientes) | mismas piezas; `components/shell/app-nav.tsx` | 768×1024, 1024×768; mismos estados | Rail G01 con Cobrar contextual; a 1024 dos columnas (QR izquierda; último pago, sonido y recientes derecha); a 768 una columna; tarjeta financiera en tablet | Barra teal «Mostrador» conservada; lista de pagos recientes con diseño mobile; QR 320/352; pasos unificados |
| VIS-011 / G03-017 | SPEC G03; `MOSTRADOR_DESKTOP.png` (sidebar, cabecera, dos columnas, panel QR) | mismas piezas; `page.tsx` | 1280×800, 1440×900; mismos estados | Sidebar G01 con Mostrador activo; título «Mostrador» y contexto con chevron; dos columnas 5/6; tarjeta «Cobra en mostrador» con QR grande; pagos recientes | Contexto sin marcos (G01); QR 352; pasos y lista mobile; «Ver todas» y simulación local |
| FUNC-G03-01 | SPEC G03; contrato G02 | `components/counter/*`, `adapters/speech/announce.ts`, `components/charge/speech-unlock.tsx` | Local, demo, 320–1440 | QR real simulado de sucursal, monto abierto sin importe fijo, pagos iguales con ids distintos, audio desbloqueado/activado/preferencia, recarga, vacío/error, sucursal | Simulador local de Pey; sin pagos reales |

## Contrato entregado

- **Cabecera y contexto**: cabecera G01 con logo oficial y
  `ContextSwitches` compact con chevron en la sucursal; la sucursal enlaza a
  `/sucursales?desde=/mostrador`. En desktop, título de página «Mostrador» y
  contexto a la derecha. En tablet se conserva la barra teal «Mostrador» de
  mobile; en desktop se oculta y el título de página ocupa su lugar.
- **Navegación**: `AppBar` y `AppRail` marcan **Cobrar** como destino
  contextual en `current="mostrador"`; `AppSidebar` marca **Mostrador**.
  Nunca se marca Inicio.
- **QR**: QR real de la sucursal vía `ensureCounterQr`, de monto abierto (sin
  importe fijo ni `$0.01`), con quiet zone y `CoDiQrCard` (`framed` por
  defecto, `showSimulatedBadge={false}` para mostrar el aviso de fixture como
  caption centrada). Tamaños: 240 px a 390 y 232 px a 320; 320 px a 1024 y
  352 px a 768; 352 px a 1440/1280. El cartel reutiliza el mismo QR, con un
  SVG de 94 mm que incluye la zona de silencio.
- **Instrucciones**: tres pasos breves con iconos teal sin fondo, texto
  16 px semibold, unificados en todas las vistas:
  «Escanea desde tu app bancaria», «Introduce el importe», «Confirma el pago».
- **Último pago recibido**: fondo financiero `#214D4B`, texto blanco, importe
  de 40 px en MXN, badge de éxito `#DCFCE7/#14532D` con check y fecha real.
  En vacío muestra «Aún no hay pagos» sin cifra ni estado de éxito; en error
  de actualización conserva el último confirmado fechado. El feedback de pago
  nuevo usa anillo `ring-status-confirmed-soft` y el toast existente.
- **Sonido**: botón primario «Activar sonido»; tras activación pasa a
  «Sonido activado» deshabilitado con tokens `#E2E8E5/#456067`. Al entrar se
  verifica si el audio ya estaba desbloqueado/activado
  (`isPaymentSpeechPrimed()` o marca de sesión) para mostrar el estado
  correcto. El desbloqueo por gesto está separado de la preferencia
  `voiceAnnouncementsEnabled`. La cola de anuncios no duplica ni superpone
  avisos; solo anuncia pagos nuevos verificados. «Simular un pago» es local,
  está antes de «Pagos recientes», reproduce el audio y deshabilita el botón.
- **Pagos recientes**: diseño mobile conservado en todas las vistas: título,
  «Ver todas» y tarjeta blanca con divisores; filas con icono de tienda,
  importe + MXN, «Confirmado» 16 px con check 20 px, fecha, chevron y enlace
  real a `/ventas/[id]?desde=mostrador`. Se muestran hasta 5 pagos y se
  distinguen pagos con el mismo importe por su id/referencia.
- **Estados**: skeleton sin QR ni importe falsos; QR pendiente/incierto con
  aviso y recuperación real; actualización interrumpida («No se pudo
  actualizar»); 409 de sucursal cambiada sin mostrar QR ni pagos de la
  sucursal anterior; vacío; impresión; `prefers-reduced-motion`.
- **Impresión**: «Imprimir QR» abre el diálogo del navegador con el cartel de
  CobraVoz en una hoja vertical, en Carta o A4.

## Cartel de mostrador aprobado el 18 de diciembre de 2026

En `/mostrador`, selecciona el comercio y la sucursal y pulsa **Imprimir QR**.
En el diálogo del navegador, elige **Carta** o **A4**. El cartel contiene el
nombre del comercio activo, el QR CoDi de la sucursal activa, el logo de
CobraVoz y tres pasos para pagar desde la app bancaria. Los QR del simulador
conservan el aviso «QR de prueba · no sirve para pagar».

El pie «¿Tienes un negocio? Prueba CobraVoz» usa el verde financiero
`#214D4B` de «Cobros recibidos hoy». La dirección
[cobra-voz.vercel.app](https://cobra-voz.vercel.app/) queda visible en papel
y se puede abrir desde el PDF.

La [hoja de estilos de impresión](../../../components/counter/counter-print-poster.css)
aplica `@page` con margen cero solo al cartel y reserva el espacio en blanco
dentro de la hoja. Con esta configuración, Chrome deja de añadir la fecha,
el título, la URL local y el número de página en los márgenes predeterminados.

Safari usa los márgenes de su diálogo de impresión. El cartel conserva
un ancho base de 184 mm aunque la ventana sea estrecha. Aplica una altura
base de 228 mm y un ajuste interno del 4 % para que el cartel y los
encabezados y pies del navegador quepan en la misma hoja, con el diálogo
al 100 %. El QR se escala junto con el resto del cartel.

En iPhone y iPad, **Imprimir QR** abre el diálogo del cartel. Pulsa
**Imprimir o guardar PDF** para abrir el menú de iOS y elige **Imprimir**
o **Guardar en Archivos**. **Descargar PDF** también está disponible
si el navegador no admite compartir archivos. El PDF Carta se arma con
el QR guardado de la sucursal activa y se entrega sin caché a la sesión
autorizada. AirPrint recibe una página ya compuesta y permite elegir el
tamaño del papel disponible en la impresora.

### Verificación de impresión

- Chrome con «Encabezados y pies de página» activado. Tanto Carta (8.5 × 11 in)
  como A4 (210 × 297 mm) generaron un PDF de una página, con solo el cartel.
- Se comprobó que el nombre impreso coincidiera con el comercio activo y se
  decodificó en ambos formatos el mismo QR simulado que aparecía en G03.
- Se verificó el vínculo del pie en ambos PDF y se comprobó que un nombre de
  comercio de 80 caracteres cupiera en una hoja Carta.
- En el diálogo de Safari en macOS, la configuración predeterminada
  mostró una sola hoja en Carta y A4 con escala al 100 %, encabezados y pies
  activados y «Imprimir fondos» desactivado.

## Decisiones del PO y desviaciones de la referencia

1. **Tarjeta de último pago financiera también en mobile.** La SPEC pedía
   blanco en mobile; el PO prefirió el verde `#214D4B` de tablet y se aplicó
   a todas las vistas.
2. **QR protagonista.** Por petición del PO el QR creció respecto al raster:
   240 px en mobile (232 en 320), 320/352 en tablet y 352 en desktop, con
   pasos debajo e «Imprimir QR» al final de la tarjeta.
3. **Pasos unificados.** Se eliminaron fondos/tamaños distintos de tablet y
   desktop; los pasos son los mismos de mobile en todas las pantallas.
4. **Pagos recientes unificados.** Se conserva la tarjeta con divisores y
   filas mobile; no se adoptaron las filas enmarcadas individuales de la
   lámina tablet ni la tarjeta con encabezado de la lámina desktop.
5. **Título en tablet.** Se conserva la barra teal «Mostrador» de mobile en
   tablet (la lámina lo dibuja dentro de la tarjeta). En desktop se usa el
   título de página «Mostrador» y la tarjeta lleva «Cobra en mostrador».
6. **Contexto desktop sin marcos.** Se mantiene el patrón compacto aprobado
   en G01 (comercio, divisor, sucursal con chevron), aunque la lámina desktop
   dibuje selectores enmarcados.
7. **Sonido activado deshabilitado.** Se usan los tokens disabled
   `#E2E8E5/#456067` en lugar del outline blanco de la lámina.
8. **Aviso de fixture.** «QR de prueba · no sirve para pagar» (texto del
   componente compartido G02) en lugar de «QR ilustrativo · no válido para
   pagar».
9. **Navegación contextual.** El rail y la barra marcan Cobrar y el sidebar
   Mostrador; no Inicio, como indica la SPEC aunque la lámina tablet marque
   Inicio.
10. **Acciones existentes conservadas.** «Ver todas» y el botón local
    «Simular un pago de $10.00» (oculto fuera de local) se mantienen; no se
    inventaron funciones, totales, conectividad ni disponibilidad bancaria.
11. **Datos de la lámina.** Los importes, fechas, nombres y QR de ejemplo no
    se implementaron; se muestran datos reales del fixture local.

## Cambios en código compartido

- `app/globals.css`: tokens `--color-status-confirmed` (`#14532d`),
  `--color-status-confirmed-soft` (`#dcfce7`), `--color-disabled`
  (`#e2e8e5`) y `--color-disabled-foreground` (`#456067`).
- `components/charge/codi-qr-card.tsx`: prop aditiva `showSimulatedBadge`
  (por defecto `true`; Mostrador muestra su propio aviso bajo el QR).
- `adapters/speech/announce.ts`: `isPaymentSpeechPrimed()`,
  `subscribePaymentSpeechPrimed()` y notificación al desbloquear audio.
- `components/charge/speech-unlock.tsx`: listeners de `click`/`touchend` en
  fase de burbuja para que el botón «Activar sonido» procese su clic antes de
  que el gesto global deshabilite el botón.
- `components/shell/app-nav.tsx`: `current="mostrador"` activa Cobrar en
  barra y rail.
- Pruebas: `counter-screen.test.tsx`, `pay-steps.test.tsx`,
  `app-nav.test.tsx`, `announce.test.ts`.

## Evidencia y fixture

Evidencia en `docs/redesign/implementacion-v2/evidence/G03/ec328de/`:
- `baseline/` (21 PNG, antes, `74aa343`): 320/390/768/1024/1280/1440,
  poblado/vacío/scroll y 1024/1440 activado.
- `after/` (42 PNG, después, `ec328de`): mismos viewports y estados, más
  actualización interrumpida, sucursal cambiada, QR pendiente/incierto,
  carga e impresión en 390/1024/1440 y 768/320 poblado/vacío/activado.
- `panels/` (6 composites lado a lado): referencia vs. real en 390, 1024 y
  1440 (poblado/activado/scroll).
- `integrated/` (3 PNG, smoke posintegración en `main`/`5605d63`):
  390/1024/1440 poblado, con QR 240/320/352, lista y sonido.

Capturas con Chromium (Playwright), DPR 1, zoom 100 %, locale es-MX,
viewports 320×800, 390×844, 768×1024, 1024×768, 1280×800 y 1440×900.
Antes: worktree temporal de `74aa343` en el puerto 3102 (ya eliminado);
después: Next dev de `ec328de` en el puerto 3101. El indicador de desarrollo
de Next se ocultó en las capturas; no se alteró la UI.

Fixture: usuario demo de Supabase local (`demo@cobravoz.local`) con sucursal
activa **Principal** (7 pagos de mostrador sintéticos de $10; la lista
muestra como máximo 5) y **Norte** con QR de mostrador simulado listo y 0
pagos para el estado vacío. No se usaron pagos reales ni webhooks. Los
estados `pending`/`uncertain` del QR se forzaron por SQL sobre Principal y se
restauraron; la actualización interrumpida y el 409 de sucursal se
simularon interceptando la API en Playwright; la carga inicial se capturó
con red lenta vía CDP; la preferencia de audio apagada se simuló
interceptando `/api/preferences`. Los datos sintéticos permanecen en la base
local.

## Verificaciones del autor (corte `ec328de`)

| Verificación | Resultado |
| --- | --- |
| `shasum -a 256 -c MANIFEST_SHA256.txt` | PASS, 0 fallos |
| `npm run typecheck` | PASS |
| `npm test` | PASS, 52 archivos / 463 pruebas |
| ESLint de archivos tocados | PASS |
| `prettier --check` de archivos tocados | PASS |
| `npm run build` | PASS |
| `npm run check:bundle` | PASS |
| `npm run lint` global | FAIL conocido en `components/landing/reveal.tsx:29` (preexistente, igual que `main`) |
| Runtime Playwright mobile | 23/23 PASS |
| Runtime Playwright tablet | 16/16 PASS |
| Runtime Playwright desktop | 17/17 PASS |

El runtime comprueba, entre otros: QR de 240/320/352 px que decodifica con
`jsQR`, ausencia de importe fijo, pagos iguales con ids distintos, fila de
reciente con tienda/check/estado 16 px, tokens de badge y disabled, tarjeta
financiera `#214D4B` con texto blanco, sonido bloqueado/activado/preferencia
apagada/duplicados/recarga, detección de audio ya activado al entrar,
sucursal sin fuga, rail/sidebar G01 y contexto con chevron, dos zonas en
1024 y 1440, una columna en 768, pasos unificados, lista mobile preservada,
sin desborde horizontal en 320/768/1024/1280/1440, foco visible, movimiento
reducido, vacío y impresión.

Sin pruebas E2E con limpieza de tenants, sin pagos reales y sin proveedor.

## Matriz de aceptación

`ACCEPTANCE_TEST_MATRIX.csv`: los 8 criterios propios de G03 (VIS-011 a
VIS-013, G03-014 a G03-017 y FUNC-G03-01) pasan de `NOT_STARTED` a
`READY_FOR_REVIEW`. Ninguno se firma como `PASS`: falta el veredicto
independiente. `HR-04` y `F02` quedan `BLOCKED` con motivo (dependen de G04 y
G08 y de validación integrada). La columna `evidencia_integrada` referencia
el smoke posintegración en `evidence/G03/ec328de/integrated/`.

## Bloqueos y pendientes

1. **Validación independiente**: falta revisión visual/QA independiente
   distinta del autor y del PO que aprobó la composición.
2. **HR-04 (BLOCKED)**: la parte G03 (QR simulado válido y audio de pago
   nuevo verificado) está cubierta en local; faltan Caja QR directo (G04) y
   la validación con QR real/proveedor.
3. **F02 (BLOCKED)**: Mostrador con pagos abiertos y anuncios únicos está
   implementado; falta que Ventas (G08) refleje la evidencia en el flujo
   integrado.
4. **AUD-001** sigue abierto como deuda transversal; no se cambió ningún
   monto ni adaptador.
5. QA funcional detallada y F10 pendientes.
6. Integración a `main` y publicación en `origin/main` realizadas; la
   validación independiente y la QA funcional detallada siguen pendientes.
7. El QR bancario real y los pagos reales no se probaron; el simulador local
   de Pey marca pagado al consultar y el fixture de Norte recibió su QR de
   mostrador simulado al visitarlo.
