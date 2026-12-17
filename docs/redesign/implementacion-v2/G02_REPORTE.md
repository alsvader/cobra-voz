# G02 - Implementación F09 de Cobros

**Estado (16 diciembre 2026): READY_FOR_REVIEW, sin cierre de QA.** Cada
pantalla fue revisada y aprobada por el PO en la app real, en móvil, tablet y
desktop, como revisor distinto del autor. La aprobación cubre la composición
visual de cada pantalla; no certifica pagos reales, QA funcional con
proveedor ni F10. El resumen del programa está en `F09_ESTADO.md`.

Autor: agente principal. Rama `redesign/f09-g02-cobros`, base `f9288f0`
(G01 integrado). Código evaluado: `66684f8`. Integrada a `main` local por
avance rápido hasta `f56babe` (16 diciembre 2026); sin push, sin despliegue y
sin cambios de pagos, adaptadores ni endpoints. Smoke posintegración a
390/1024/1440 px: crear cobro, QR y confirmación PASS, sin desborde.

Referencias canónicas (paquete congelado `docs/redesign/hadoff-v2/`):
`06_Grupos/G02_COBROS/COBROS_FLUJO_PRINCIPAL.png` y `COBROS_ESTADOS.png`.

## Pantallas y commits

| Pantalla | Ruta | Referencia | Commit |
| --- | --- | --- | --- |
| S06-07 Confirmación y captura manual | `/cobro/confirmar` | FLUJO_PRINCIPAL 1 | `31fc3ff` |
| S08 Espera (QR, notificación, enlace) | `/cobro/[id]` | FLUJO_PRINCIPAL 2 | `31fc3ff` |
| S09 Resultado confirmado | `/cobro/[id]` | FLUJO_PRINCIPAL 3 | `8478b60` |
| Verificación interrumpida | `/cobro/[id]` | ESTADOS 1 | `b7969e0` |
| Código expirado | `/cobro/[id]` | ESTADOS 2 | `46da1b5` |
| S30 Solicitud enviada | `/enlace/pago-completado` | ESTADOS 3 | `85d98b4` |
| S31 Pago no enviado | `/enlace/pago-cancelado` | ESTADOS 4 | `fc8d715` |
| Tablet y desktop (navegación de la app) | rutas del comerciante | sin lámina | `dc17c7d` |
| Cobro cerrado y QR incierto | `/cobro/[id]` | sin lámina | `10a5cf9` |
| Incidencia y generando | `/cobro/[id]` | sin lámina | `8223da1` |
| Diálogo de cierre y avisos de error | `/cobro/[id]`, `/cobro/confirmar` | sin lámina | `77b7c22` |
| Aviso sin conexión y tiempo agotado | transversal | sin lámina | `66684f8` |

Los estados sin lámina son composición derivada del sistema con la misma
tarjeta de estado (ícono, título, texto, referencia copiable). El PO los
aprobó visualmente.

## Contrato entregado

- `ChargeTaskFrame` y `ChargeTaskHeader` (`components/charge/charge-task-header.tsx`):
  tarjeta enfocada con volver, logo y contexto comercio-sucursal. La sucursal
  lleva chevron y enlaza a `/sucursales` con retorno a la misma pantalla. En un
  cobro emitido muestra la sucursal del cobro (`charges.branch_id`); cambiar la
  activa solo afecta al siguiente cobro.
- Confirmación: el importe comercial se edita en la propia cifra de la card
  (línea inferior, mismas validaciones de `parseAmountToCents`). El panel
  «Importe solicitado al banco» usa `requestedProviderCents` sin cambios:
  muestra el centavo del piloto solo en producción; en local y preview el
  simulador pide el comercial.
- Espera: tabla solicitado/comercial, QR real con zona de silencio (o aviso o
  enlace), referencia y tiempo restante. El QR crece a 320 px desde 768 px.
- Resultado: recibido protagonista y tabla con comercial, solicitado, método
  y referencia. Nunca sustituye el recibido por otro importe.
- Tablet (768-1279 px): rail de G01. Desktop (>=1280 px): sidebar de G01.
  Móvil sin cambios. `NavCurrent` suma `cobro`.
- Retornos públicos: `PaymentReturnFrame` y `PaymentReturnCard`
  (`components/charge/payment-return.tsx`), sin contexto ni controles del
  comerciante.

## Decisiones del PO y desviaciones de la referencia

1. **QR visible en verificación interrumpida.** La lámina solo muestra la
   tarjeta «No pudimos verificar el pago». La implementación conserva debajo
   de los botones la tabla de importes y el instrumento de cobro, porque la
   consulta falla por la red del comerciante y no porque el cobro venciera. El
   PO lo dejó así a propósito para recoger opiniones. Para revertir: no
   renderizar `instrument` en la rama `interrupted` de `charge-view.tsx`.
2. **Navegación de la app en tablet y desktop.** La SPEC pide tarea enfocada de
   440-520 px sin navegación lateral y el paquete no trae láminas de tablet ni
   desktop. El PO eligió mostrar el rail y el sidebar; excepción consciente a
   la SPEC solo para el flujo del comerciante.
3. **Chevron en la sucursal** en todas las pantallas del comerciante (la
   lámina manda sobre la SPEC). Registrado en memoria del proyecto.
4. Verde de «Pago confirmado» con el token `status-success`, más oscuro que el
   de la lámina; el naranja de advertencia también usa el token del sistema.
5. Datos de ejemplo de la lámina (Café Central, CV-000812, importes) no se
   implementan: se muestran los datos reales. La SPEC prohíbe `CV000812` como
   valor de entrada.

## Cambios en código compartido

- `lib/utils.ts`: `twMerge` reconoce `text-amount` y `text-amount-sm` como
  tamaños. Corrige el importe de 16 px por debajo de 360 px.
- `components/ui/text-field.tsx`: opciones `optional`, `counter` y `scale`.
- `components/ui/confirm-dialog.tsx`: opciones `icon` y `scale`; el resto de
  usos no cambia.
- `components/charge/codi-qr-card.tsx`: opción `framed`; su aviso de error usa
  `ChargeAlert`, lo que también afecta a Mostrador (G03).
- `components/shell/app-nav.tsx` (G01): valor `cobro` de `NavCurrent`.
- `components/ui/offline-banner.tsx` y `components/ui/app-shell.tsx` (G01): el
  aviso publica su alto en `--offline-banner-h` y los marcos fijos arrancan
  debajo. Corrige también el recorte del logo en Inicio sin conexión.
- Eliminado `components/charge/amount-input.tsx` (sin uso).

## Evidencia y fixture

Capturas en `evidence/G02/`, Chromium (Playwright), DPR 1, zoom 100 %, es-MX,
viewports 320x800, 390x844, 768x1024, 1024x768 y 1440x900, página completa.
Mismo fixture y mismos estados antes y después:

- Antes: `evidence/G02/f9288f0/baseline/` (75 PNG), servidor Next dev de un
  worktree temporal de `f9288f0` en el puerto 3102 (ya eliminado).
- Después: `evidence/G02/66684f8/after/` (75 PNG), Next dev del código
  evaluado en el puerto 3101.
- 15 estados por viewport: `confirmar-voz`, `confirmar-manual-vacio`,
  `espera-qr`, `espera-notificacion`, `espera-enlace`,
  `verificacion-interrumpida`, `resultado-confirmado`, `codigo-expirado`,
  `cerrar-dialogo`, `cobro-cerrado`, `qr-incierto`, `incidencia`, `generando`,
  `retorno-solicitud-enviada` y `retorno-pago-no-enviado`.
- Fixture: usuario demo del Supabase local (`127.0.0.1:54321/54322`) y
  simulador de Pey. Importes: $150.00 (confirmación), $40.00 (espera), $13.02
  (pagado), $13.01 (incierto) y $58.50 (expirado). Los estados expirado,
  incidencia y generando se forzaron editando el cobro en la base local. Los
  cobros sintéticos creados para QA permanecen en la base local; no
  eliminarlos sin confirmación.
- En tablet y desktop el contenido se desplaza dentro de la tarjeta, por lo
  que la captura muestra el primer viewport. Nada de esto sustituye una
  comparación visual independiente.

## Verificaciones del autor (corte `66684f8`)

| Verificación | Resultado |
| --- | --- |
| `shasum -a 256 -c MANIFEST_SHA256.txt` (paquete congelado) | PASS |
| `npm run typecheck` | PASS |
| `npm test` | PASS, 52 archivos / 453 pruebas |
| ESLint de archivos TS/TSX cambiados desde `f9288f0` | PASS |
| `prettier --check` de archivos cambiados | PASS |
| `npm run build` | PASS |
| `npm run check:bundle` | PASS |
| `npm run lint` global | FAIL conocido en `components/landing/reveal.tsx:29` (preexistente, igual que `main`) |

Sin pruebas E2E con limpieza de tenants, sin pagos reales y sin proveedor.

## Matriz de aceptación

`ACCEPTANCE_TEST_MATRIX.csv`: los 16 criterios propios de G02 (VIS-004 a
VIS-010, G02-009 a G02-013 y FUNC-G02-01 a 04) pasan de `NOT_STARTED` a
`READY_FOR_REVIEW`, salvo `FUNC-G02-03` en `BLOCKED`. Ninguno se firma como
`PASS`: falta el veredicto independiente.

## Bloqueos y pendientes

1. `FUNC-G02-03` (BLOCKED): importes comercial, solicitado y recibido
   distintos solo existen con el cliente real de Pey; el simulador cobra el
   comercial. Cubierto por pruebas de componente (recibido $0.01 frente a
   comercial $150.00), no de extremo a extremo.
2. AUD-001 (P0, transversal con G08): corrección de mensaje y mapeo de importes
   abierta hasta validarla con el cliente real. No se cambió ningún monto.
3. QR de mostrador (G03) en el resultado confirmado y el estado «confirmado
   sin monto conciliado» no se pudieron ejercer: el primero vive en Mostrador;
   el segundo lo impide una restricción de la base (`charges_paid_requires_payment`).
4. Falta la validación visual independiente por una persona distinta del autor
   y la evidencia integrada tras el merge.
5. Voz real (S05) pertenece a G01 y sigue bloqueada allí.
6. QA funcional detallada y F10 pendientes. El push de `main` a `origin/main`
   queda pendiente de orden explícita.
