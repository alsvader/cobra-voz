# F09 — Avance del Developer Handoff v2.0

**Corte: 16 diciembre 2026.** El paquete normativo congelado permanece en
`docs/redesign/hadoff-v2/` y no se edita. Esta carpeta registra la ejecución
en el repositorio, no modifica las referencias aprobadas.
El cierre técnico de G01 es `b8e1c1b`; el primer SHA integrado y publicado
en `main`/`origin/main` es `102a868`. El checkpoint visual fue aprobado
por el PO.

| Grupo | Avance de implementación v2 | Checkpoint / siguiente paso |
| --- | --- | --- |
| G01 Inicio y base compartida | Implementado en `redesign/f09-g01-pilot` e integrado a `main`; composición móvil, tablet y desktop aprobada visualmente por el PO. | Smoke posintegración a 390/1024/1440 PASS; QA funcional detallada y F10 aún pendientes. |
| G02 Cobros | Implementado en `redesign/f09-g02-cobros` (código evaluado `66684f8`) e integrado a `main` local por avance rápido (`f56babe`), sin push; las 7 pantallas con lámina, los estados sin lámina y tablet/desktop fueron revisados y aprobados visualmente por el PO. | 15 criterios `READY_FOR_REVIEW` y `FUNC-G02-03` `BLOCKED`; AUD-001 y validación independiente pendientes. Ver `G02_REPORTE.md`. |
| G03 Mostrador | No iniciado en F09. | Seguir orden de implementación y contrato G02. |
| G04 Caja | No iniciado en F09. | Depende de G02/G05. |
| G05 Productos | No iniciado en F09. | Próxima ola según plan maestro. |
| G06 Menú público | No iniciado en F09. | Depende de G02/G05. |
| G07 Comandas | No iniciado en F09. | Depende de G06. |
| G08 Enlace de pago | No iniciado en F09. | Depende de G02 y pruebas cruzadas. |
| G09 Negocios y sucursales | No iniciado en F09. | Usa contrato de contexto G01. |
| G10 Offline | No iniciado en F09. | Depende de G02/G09. |

## G02: alcance aceptado y límites

- Rama `redesign/f09-g02-cobros` desde `f9288f0`, integrada a `main` local
  (avance rápido a `f56babe`) tras la aprobación del PO; sin push ni
  despliegue. Smoke posintegración a 390/1024/1440 PASS. Contiene confirmación, espera, resultado, verificación
  interrumpida, código expirado y los retornos públicos, más cobro cerrado,
  QR incierto, incidencia, generando, diálogo de cierre, avisos de error y
  aviso sin conexión.
- Excepciones aprobadas por el PO a la SPEC/lámina: navegación de la app en
  tablet y desktop, y QR visible en la verificación interrumpida. Detalle en
  `G02_REPORTE.md`.
- Ningún criterio se firmó como `PASS`. `FUNC-G02-03` queda `BLOCKED` porque
  los importes comercial, solicitado y recibido distintos solo existen con el
  cliente real de Pey. AUD-001 sigue abierto y no se cambió ningún monto.
- Evidencia antes y después en `evidence/G02/` (150 PNG, mismos estados y
  viewports). Build, typecheck, 453 pruebas, lint dirigido y formato pasan; el
  lint global sigue fallando en `components/landing/reveal.tsx:29`.

## G01: alcance aceptado y límites

- El PO revisó la UI real y aprobó explícitamente las tres variantes el 16
  diciembre 2026. La revisión fue manual y ajena al autor; se documentaron
  las decisiones que prevalecen sobre detalles ilustrativos del raster
  desktop, como selectores sin marco y el enlace Ventas a la derecha.
- Inicio conserva suma de pagos conciliados, ámbito explícito, etiquetas de
  importe comercial/recibido, navegación y enlaces reales de negocio y
  sucursal. Las otras rutas pueden mostrar shell compartido, pero no se
  implementaron pantallas de G02–G10.
- Se verificó la build de producción en 320, 390, 768, 1024, 1280 y 1440
  CSS px; a 320–1440 el importe protagonista mide 40/48 px. Sin
  desbordamiento horizontal, incluido un total largo simulado en el DOM.
  Build, typecheck, pruebas y formato se registran en `G01_REPORTE.md`.
- La matriz copiada `ACCEPTANCE_TEST_MATRIX.csv` sigue con 15 criterios G01
  `READY_FOR_REVIEW` y uno `BLOCKED` (`FUNC-G01-02`, voz real). No se
  autofirman criterios visuales o funcionales a partir de la aprobación de
  composición; falta evidencia comparable final poblada/vacía y la prueba
  de voz real. AUD-001 es deuda transversal de G02/integración.
- El manifiesto del handoff, build, typecheck, 446 tests, lint dirigido G01
  y formato pasan. El lint global sigue fallando en
  `components/landing/reveal.tsx:29`, igual que en `main` antes de este
  piloto; no se alteró la landing para este merge.
- No hubo pagos reales, despliegue de producción ni cambios de proveedor.
  Las capturas temporales de las últimas rondas no forman parte del commit.

El checkpoint visual del PO habilita preparar la ola siguiente, pero no
dispensa gates funcionales, QA independiente por grupo ni F10. La orden
de esta sesión integró solo G01 a `main` y publicó esa rama; no inició
implementaciones dependientes.
