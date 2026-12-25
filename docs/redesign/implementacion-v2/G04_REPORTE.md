# G04 - Implementación F09 de Caja

**Estado (25 diciembre 2026): CIERRE PARCIAL, READY_FOR_REVIEW del alcance
entregado.** Las tres composiciones (mobile, tablet y desktop) fueron
revisadas y aprobadas por el PO en la app real, como revisor distinto del
autor. La aprobación cubre la composición visual de cada versión; no
certifica pagos reales, QR bancario real, QA funcional con proveedor ni
F10. El resumen del programa está en `F09_ESTADO.md`.

**Alcance pendiente que reabre G04:** por indicación del PO el grupo no se
cierra por completo. Faltan el rediseño de la vista que se muestra cuando
se genera el QR de pago y la nueva opción de pago en efectivo (hoy fuera de
alcance por DEC-G04-01). Ambos pendientes quedan anotados en «Bloqueos y
pendientes» y en el work item de Plane COBRAVOZ-40 para retomarlos.

Autor: agente principal + Devin. Rama `redesign/f09-g04-caja`, base
`2145653` (G05 integrado). Código evaluado: `fadbbf1`; cierre documental
`9e68ce9`. Commits: `62fef50` (mobile), `b103e9a` (tablet), `fadbbf1`
(desktop + evidencia + documentos), `9e68ce9` (reporte, matriz, estado).
Integrada a `main` local por avance rápido hasta `9e68ce9` y publicada en
`origin/main` (25 diciembre 2026), sin despliegue; sin cambios de backend,
pagos, adaptadores ni endpoints. Smoke posintegración a 390/1024/1440 px: PASS (overflow 0,
sin errores), evidencia en `evidence/G04/9e68ce9/integrated/`.

Referencias canónicas (paquete congelado `docs/redesign/hadoff-v2/`):
- `06_Grupos/G04_CAJA/CAJA_MOBILE.png`
  (`cd8f33d774f9330708b0bf23a2966bd0f7841ad204fd8fa9cbcd4e2ca4ba3455`)
- `06_Grupos/G04_CAJA/CAJA_TABLET.png`
  (`a414ba57297b8b9cebb1e7b53130faeff5ba1d8b071006dc5a9fc5c3369adbe2`)
- `06_Grupos/G04_CAJA/CAJA_DESKTOP.png`
  (`a2b0c2370cefb8fff32ee3bc815925f27253eee2ccefa8c442260a2a1b85d057`)
- `06_Grupos/G04_CAJA/CAJA_SPEC.md`
  (`c4b9b07bfa639ac7ca3b932bea3c1b96b488694d2d3d76ab7273afdcf5805396`)

Manifiesto `MANIFEST_SHA256.txt`: verificado, 453 archivos, 0 con fallo.

## Versiones y commits

| Versión | Ruta | Referencia | Commit | Aprobación PO |
| --- | --- | --- | --- | --- |
| Mobile | `/caja` | `CAJA_MOBILE.png` | `62fef50` | Visual manual, 25 dic 2026 |
| Tablet | `/caja` | `CAJA_TABLET.png` | `b103e9a` | Visual manual, 25 dic 2026 |
| Desktop | `/caja` | `CAJA_DESKTOP.png` | `fadbbf1` | Visual manual, 25 dic 2026 |

## Ficha de intención previa

| Criterio ID | SPEC + ref hash/región | Ruta / componente | Estado / fixture / viewport | Composición y tokens esperados | Excepción PO |
| --- | --- | --- | --- | --- | --- |
| VIS-014 / G04-019 / G04-020 / G04-023 | SPEC G04; `CAJA_DESKTOP.png` (grid catálogo, panel venta, cabecera) | `app/(aplicacion)/caja/page.tsx`; `components/register/register-frame.tsx`, `register-cart.tsx` | 1280×800, 1440×900; catálogo, venta poblada/vacía, sin coincidencias, confirmaciones, piloto, sucursal vacía | Sidebar G01 con Caja activa, título y contexto en cabecera, catálogo en cuatro columnas, panel de venta persistente 400–440 px con total financiero y acciones | Cuatro columnas (SPEC pedía 2–3); panel más ancho que los 350–400 px de la lámina; alturas de tarjeta iguales por fila; título secundario oculto en desktop |
| VIS-015 / G04-021 / G04-022 | SPEC G04; `CAJA_MOBILE.png` (lista catálogo, paso a venta, renglones) | mismas piezas; `components/catalog/catalog-parts.tsx`, `category-chips.tsx`, `show-more.tsx` | 320×800, 390×844; mismos estados | Lista compacta con buscador y chips, barra «Ver venta» sobre la nav, vista propia de venta con regreso que conserva el carrito, cantidades editables, total y Cobrar | Etiqueta financiera «Total» en mobile (SPEC pedía «Total de la venta»/«Total comercial») |
| VIS-016 | SPEC G04; `CAJA_MOBILE.png` (venta independiente) | `register-cart.tsx` | 320/390; venta poblada | Vista propia a todo lo alto con volver al catálogo, renglones con −/+ , subtotal por línea, total, «Importe de prueba» del piloto y Cobrar/Cancelar venta | Misma excepción de etiqueta «Total» |
| VIS-017 / G04-018 | SPEC G04; `CAJA_TABLET.png` (rail, grid, panel venta) | mismas piezas; `components/shell/app-nav.tsx` | 768×1024, 1024×768; mismos estados | Rail G01 con Caja activa, patrón mobile en portrait, catálogo en dos columnas con venta persistente en landscape | Barra teal y lista mobile conservadas; detalle en evidencia `review-s11-tablet/` |
| FUNC-G04-01 | SPEC G04 + DEC-G04-01 | `register-cart.tsx`, `app/api/caja/checkout` (existente) | Local, demo y fixture G04, 320–1440 | Fotos/fallback, cantidad/subtotal/total, filtros, cancelar con confirmación, guard de cambio de sucursal y de salida, stock/precio cambiante, QR directo opción A sin segunda confirmación, idempotencia | Sin métodos de pago nuevos; efectivo y terminales quedan fuera (hoy pendiente de retomar) |

## Contrato entregado

- **Marco y navegación**: `RegisterFrame` comparte el shell G01 (`AppShell`
  con `frame="workspace"`). Mobile y tablet usan cabecera con logo y
  `ContextSwitches` compact; desktop (xl+) muestra cabecera propia con
  título «Caja» y contexto, sidebar G01 con Caja activa y rail en tablet.
  La nav inferior marca Caja; nunca Inicio.
- **Catálogo**: buscador (`CatalogSearch`), chips de categoría
  (`CategoryChips`) cuando hay más de una, lista mobile de renglones y grid
  de tarjetas en `lg` (2 columnas) y `xl` (4 columnas) con `ProductThumb`,
  nombre, precio y control de agregar. `ShowMoreFooter`/`useShowMore` para
  «Mostrar más». Estado vacío con `EmptyState` y enlace a productos;
  sin coincidencias con limpieza de búsqueda/filtros.
- **Venta actual**: en mobile la venta es vista propia con flecha de
  regreso (el carrito se conserva al alternar); en tablet landscape y
  desktop el panel es persistente y sticky con alto
  `--register-panel-height`. Renglones con miniatura, nombre, −/+ ,
  cantidad, precio unitario y subtotal. Banda financiera con total y
  unidades, aviso «Importe de prueba» solo con el cliente real de Pey
  (`pilotFixedCent`), `Notice` de avisos y botones Cobrar / Cancelar venta.
- **Cobro**: `Cobrar` valida y emite por el flujo existente
  (`POST /api/caja/checkout` con `idempotencyKey`, `cartStartedAt` y
  `priceCorrections`) y navega a `/cobro/[id]` (G02) sin segunda
  confirmación ni selector de método — DEC-G04-01 opción A. Reintento
  recupera la misma clave; `stale` actualiza precios/stock y limpia lo
  agotado.
- **Guardas de salida**: `beforeunload`, interceptación de clics en
  enlaces, F5/Ctrl+R y `popstate` con entrada temporal de historial;
  `ConfirmDialog` «¿Salir de la venta?» / «¿Cancelar la venta?» con foco
  seguro. Con cobro pendiente (`busy`/`uncertain`) bloquea la salida.
- **Estados**: skeleton de carga, sucursal sin productos, catálogo vacío
  de búsqueda, venta vacía, agotados, stock controlado, precio
  actualizado por cambios del servidor.

## Decisiones del PO y desviaciones de la SPEC/láminas

1. **Etiqueta «Total» en mobile.** Excepción explícita a «Total de la
   venta»/«Total comercial» de la SPEC, aprobada por el PO.
2. **Cuatro columnas en desktop.** La lámina/SPEC pedía grid de 2–3
   columnas; el PO pidió cuatro en `xl` durante la revisión.
3. **Panel de venta más ancho.** La lámina desktop sugiere 350–400 px; el
   PO pidió más ancho al revisar las filas de la venta. Quedó en
   `minmax(360px,420px)` en `lg`, `minmax(400px,440px)` en `xl` y 440 px
   fijo desde 1400 px (antes xl colapsaba a 320 px fijos).
4. **Alturas iguales por fila.** Se retiró `items-start` del grid para que
   las tarjetas de una misma fila estiren a la misma altura; verificado en
   runtime (`runtime-final.jsonl`).
5. **Título «Caja» en cabecera desktop.** El encabezado secundario del
   catálogo queda visualmente oculto en `xl` porque el título ya vive en
   la cabecera del frame.
6. **Venta persistente en tablet landscape.** Patrón mobile en portrait y
   catálogo en dos columnas con panel de venta fijo en landscape.
7. **Cobro directo opción A (DEC-G04-01).** Sin selector de método ni
   segunda confirmación de importe; el resultado usa las pantallas G02.
8. **Datos de la lámina.** Importes, nombres («Café Central», «Sucursal
   Centro») y productos de ejemplo no se implementaron; se muestran datos
   reales del fixture.

## Cambios en código compartido

- `components/catalog/catalog-parts.tsx`: ajustes menores de miniatura
  para el grid de caja (clases `xl` aditivas).
- `components/shell/app-nav.tsx`: `current="caja"` activa Caja en barra,
  rail y sidebar (sin marcar Inicio).
- `components/register/*` y `app/(aplicacion)/caja/*`: componentes nuevos
  del grupo (`register-frame`, `register-cart`, `error.tsx`).
- Pruebas: `register-cart.test.tsx` cubre cantidades, límites de stock,
  totales, cancelación y guarda de salida.

## Evidencia y fixture

Evidencia en `docs/redesign/implementacion-v2/evidence/G04/`:
- `review-s11-mobile/`: 6 PNG baseline, 19 PNG after, 5 paneles y
  `runtime-*.jsonl` (estados a 320/390).
- `review-s11-tablet/`: 6 PNG baseline, 17 PNG after, 3 paneles y
  `runtime-*.jsonl` (768/1024).
- `review-s11-desktop/`: 6 PNG baseline, 23 PNG after, 3 paneles,
  `runtime-baseline.jsonl`, `runtime-after.jsonl` y `runtime-final.jsonl`
  (captura final tras los ajustes de ancho/altura a 1280/1440), más
  `final-1280-venta-poblada.png` y `final-1440-venta-poblada.png`.
- `9e68ce9/integrated/`: smoke posintegración en `main` a 390/1024/1440
  (3 PNG `*-caja-populated-integrated.png` y `runtime-integrated.jsonl`).

Capturas con Chromium (Playwright), DPR 1, locale es-MX; viewports
320×800, 390×844, 768×1024, 1024×768, 1280×800 y 1440×900.

Fixture local: tenant sintético «G04 Caja» (`g04-local-fixtures.ts`,
credenciales en `/tmp/g04-fixture.json`, fuera del repo) con sucursal
Principal poblada (6 productos, ofertas con precio particular, stock
controlado y agotados) y sucursal Norte vacía; más un tenant vacío para el
estado sin productos. Los datos sintéticos permanecen en la base local.

## Verificaciones del autor (corte `fadbbf1`)

| Verificación | Resultado |
| --- | --- |
| `shasum -a 256 -c MANIFEST_SHA256.txt` | PASS, 453 archivos, 0 fallos |
| `npm run typecheck` | PASS |
| `npm test` | PASS, 68 archivos / 550 pruebas |
| ESLint de archivos tocados | PASS |
| `prettier --check` de archivos tocados | PASS |
| `npm run build` | PASS |
| `npm run check:bundle` | PASS |
| `npm run lint` global | FAIL conocido en `components/landing/reveal.tsx:29` (preexistente, igual que `main`) |
| Runtime Playwright desktop final | PASS: overflow horizontal 0 en documento y `main` a 1280×800 y 1440×900, sin errores de página; alturas de tarjeta iguales dentro de cada fila del grid |
| Runtime Playwright mobile/tablet | PASS según `runtime-after.jsonl` de cada versión (capturado en su commit) |
| Smoke posintegración en `main` (`9e68ce9`) | PASS 3/3: 390×844, 1024×768 y 1440×900, catálogo y venta poblada sin desborde ni errores; `evidence/G04/9e68ce9/integrated/` |

Sin pruebas E2E con limpieza de tenants, sin pagos reales y sin proveedor.

## Matriz de aceptación

`ACCEPTANCE_TEST_MATRIX.csv`: los 11 criterios propios de G04 (VIS-014 a
VIS-017, G04-018 a G04-023 y FUNC-G04-01) pasan de `IN_PROGRESS` a
`READY_FOR_REVIEW`. Ninguno se firma como `PASS`: falta el veredicto
independiente y el cierre queda parcial por los pendientes de abajo.
`HR-04` sigue `BLOCKED` (la parte G04 del QR directo está implementada en
local; falta el rediseño de la vista QR y la validación con proveedor).
`F03`, `HR-05` y `F06` quedan como están por depender de grupos no
iniciados o de la validación integrada. La columna `evidencia_integrada`
referencia el smoke posintegración en `evidence/G04/9e68ce9/integrated/`.

## Bloqueos y pendientes

1. **Cierre parcial — vista del QR de pago.** Por indicación del PO falta
   el rediseño de la vista que se muestra al generar el QR de pago
   (`/cobro/[id]` y estados asociados al cobrar desde Caja). Se retoma en
   la continuación de G04.
2. **Cierre parcial — pago en efectivo.** El PO quiere agregar la opción
   de pago en efectivo. DEC-G04-01 la dejó como evolución futura; ahora
   entra al alcance pendiente de G04. Requiere definir cómo se registra la
   venta en efectivo (sin proveedor) y su reflejo en Cobros/Ventas.
3. **Validación independiente**: falta revisión visual/QA independiente
   distinta del autor y del PO.
4. **HR-04 (BLOCKED)**: QR directo de Caja implementado con simulador
   local; falta QR real/proveedor y la vista rediseñada del punto 1.
5. **F03 / HR-05 / F06**: flujos integrados que dependen de G04 junto con
   grupos no iniciados (G06/G08/G10); sin cambios.
6. **AUD-001** sigue abierto como deuda transversal; no se cambió ningún
   monto ni adaptador.
7. **QA funcional detallada y F10** pendientes.
8. Integración a `main` local realizada por avance rápido hasta `9e68ce9`
   (25 diciembre 2026) y publicada en `origin/main`, sin despliegue; la rama
   `redesign/f09-g04-caja` conserva los cuatro commits (`62fef50`,
   `b103e9a`, `fadbbf1`, `9e68ce9`). La continuación está en el work item
   COBRAVOZ-40 (Backlog): vista del QR de pago y pago en efectivo.
9. El QR bancario real y los pagos reales no se probaron; el simulador
   local de Pey marca pagado al consultar.
