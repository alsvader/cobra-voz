# F09 — Avance del Developer Handoff v2.0

**Corte: 21 diciembre 2026.** El paquete normativo congelado permanece en
`docs/redesign/hadoff-v2/` y no se edita. Esta carpeta registra la ejecución
en el repositorio, no modifica las referencias aprobadas.
El cierre técnico de G01 es `b8e1c1b`; el primer SHA integrado y publicado
en `main`/`origin/main` es `102a868`. El checkpoint visual fue aprobado
por el PO.

| Grupo | Avance de implementación v2 | Checkpoint / siguiente paso |
| --- | --- | --- |
| G01 Inicio y base compartida | Implementado en `redesign/f09-g01-pilot` e integrado a `main`; composición móvil, tablet y desktop aprobada visualmente por el PO. | Smoke posintegración a 390/1024/1440 PASS; QA funcional detallada y F10 aún pendientes. |
| G02 Cobros | Implementado en `redesign/f09-g02-cobros` (código evaluado `66684f8`) e integrado a `main` local por avance rápido (`f56babe`), sin push; las 7 pantallas con lámina, los estados sin lámina y tablet/desktop fueron revisados y aprobados visualmente por el PO. | 15 criterios `READY_FOR_REVIEW` y `FUNC-G02-03` `BLOCKED`; AUD-001 y validación independiente pendientes. Ver `G02_REPORTE.md`. |
| G03 Mostrador | Implementado en `redesign/f09-g03-mostrador` (mobile `5132f2d`, tablet `f4eaa14`, desktop `ec328de`) e integrado a `main` local por avance rápido (`5605d63`), publicado en `origin/main`; composición móvil, tablet y desktop aprobada visualmente por el PO. | 8 criterios `READY_FOR_REVIEW`, `HR-04` y `F02` `BLOCKED`; smoke posintegración 390/1024/1440 PASS; validación independiente, QA funcional y F10 pendientes. Ver `G03_REPORTE.md`. |
| G04 Caja | No iniciado en F09. | Depende de G02/G05. |
| G05 Productos | No iniciado en F09. | Próxima ola según plan maestro. |
| G06 Menú público | No iniciado en F09. | Depende de G02/G05. |
| G07 Comandas | No iniciado en F09. | Depende de G06. |
| G08 Enlace de pago | No iniciado en F09. | Depende de G02 y pruebas cruzadas. |
| G09 Negocios y sucursales | Implementado en `redesign/f09-g09-administracion` (código evaluado `bb7451c`; 15 commits por superficie y versión) e integrado a `main` local por avance rápido (`5847d3a`), publicado en `origin/main`; composición móvil, tablet y desktop de `/negocios`, `/negocios/nuevo`, `/sucursales`, `/sucursales/nuevo` y `/configuracion` revisada y aprobada visualmente por el PO. | 9 criterios propios `READY_FOR_REVIEW`; `HR-07`, `F06` y `F07` `BLOCKED`; smoke posintegración 390/1024/1440 PASS (15/15); AUD-001 abierto; QA funcional independiente y F10 pendientes. Ver `G09_REPORTE.md`. |
| G10 Offline | No iniciado en F09. | Depende de G02/G09. |

## G09: alcance aceptado y límites

- Rama `redesign/f09-g09-administracion` desde `0b96a66` (G03 integrado);
  commits `bfe52fd`, `658160d`, `138069e` (S25 Negocios mobile/tablet/desktop);
  `a821365`, `42cb95f`, `aba7a50` (S27 Sucursales);
  `c78dc36`, `64f0dec`, `7fd63b5` (S26 Alta de negocio);
  `cfb6974`, `6523709`, `b8971f7` (S28 Alta de sucursal); y
  `7a5bac9`, `841c810`, `bb7451c` (S29 Configuración) y `5847d3a`
  (evidencia); integrada a `main` local por avance rápido (`5847d3a`) y
  publicada en `origin/main`; sin despliegue. Las tres versiones de cada
  superficie fueron revisadas y aprobadas visualmente por el PO el 21
  diciembre 2026. Smoke posintegración 390/1024/1440 (5 rutas × 3 viewports)
  15/15 PASS, sin desborde y con navegación activa correcta.
- Decisiones del PO sobre la SPEC/láminas: base G01 workspace con rail/sidebar
  y header con selectores de negocio/sucursal desde tablet; barra inferior en
  mobile en los formularios de alta; logo único (fuera de la card desde
  `md`); acciones de texto también en desktop; chips en negrita, barra
  vertical, `Usar` alineado y menú con triángulo; CTA de alta deshabilitado
  con nombre vacío, label 16/700 y CTA 18/700; subtítulo de negocio padre
  omitido en Sucursales por no duplicar contexto; Configuración sin badges
  duplicados y con flecha Volver a Inicio junto al logo en mobile; edición de
  nombre con Guardar/Cancelar en el flujo. Detalle en `G09_REPORTE.md`.
- Ningún criterio se firmó como `PASS`. Los 9 criterios propios de G09
  (VIS-040 a VIS-046, FUNC-G09-01 y FUNC-G09-02) quedan
  `READY_FOR_REVIEW`; `HR-07`, `F06` y `F07` quedan `BLOCKED` porque dependen
  de G08, G04/G05/G07/G08 y G10, respectivamente. AUD-001 sigue abierto y no
  se cambió ningún monto ni contrato.
- Evidencia antes y después en `evidence/G09/bb7451c/`, por superficie y
  versión (`s25-*` a `s29-*`), con baseline, after, paneles comparativos e
  `integrated/` (269 archivos). Fixture local: demo intacto y tenants sintéticos `g09-multi`,
  `g09-single` y `g09-alta` (este último con «G09 Alta Nueva» y «Sucursal G09
  Nueva» creados en las pruebas reales); los datos sintéticos permanecen en
  la base local.
- Verificaciones: manifiesto PASS, build PASS, `check:bundle` PASS, typecheck
  PASS, 505 pruebas (57 archivos) PASS, lint dirigido y formato PASS; el lint
  global sigue fallando en `components/landing/reveal.tsx:29`. Runtime
  Playwright por versión: listados, altas, configuración, contexto con
  `desde`, última entidad protegida, preferencia con rollback, logout y
  bloqueo de rutas privadas; sin desborde horizontal. Worktrees temporales
  eliminados.
- Integración a `main` y publicación en `origin/main` realizadas; QA funcional
  independiente, validación visual independiente y F10 siguen pendientes de
  orden explícita.

## G03: alcance aceptado y límites

- Rama `redesign/f09-g03-mostrador` desde `74aa343` (G02 integrado);
  commits `5132f2d` (mobile), `f4eaa14` (tablet), `ec328de` (desktop) y
  `5605d63` (evidencia); integrada a `main` local por avance rápido
  (`5605d63`) y publicada en `origin/main` tras la aprobación del PO; sin
  despliegue. Smoke posintegración a 390/1024/1440 PASS (QR 240/320/352,
  lista, sonido y sin desborde). Las tres versiones con lámina fueron
  revisadas y aprobadas visualmente por el PO el 17 diciembre 2026. Contiene
  estados de carga, vacío, actualización interrumpida,
  sucursal cambiada, QR pendiente/incierto, sonido bloqueado/activado,
  impresión y botón local de simulación.
- Decisiones del PO sobre la SPEC/láminas: tarjeta de último pago
  financiera `#214D4B` también en mobile; QR protagonista (240/232 mobile,
  320/352 tablet, 352 desktop); pasos y Pagos recientes unificados con el
  diseño mobile en todas las vistas; barra teal «Mostrador» conservada en
  tablet; contexto desktop sin marcos (G01); tokens disabled
  `#E2E8E5/#456067`; aviso de fixture «QR de prueba · no sirve para pagar»;
  nav contextual Cobrar/Mostrador y no Inicio; «Ver todas» y simulación
  local conservados. Detalle en `G03_REPORTE.md`.
- Ningún criterio se firmó como `PASS`. Los 8 criterios propios de G03
  quedan `READY_FOR_REVIEW`; `HR-04` y `F02` quedan `BLOCKED` porque
  dependen de G04 Caja y G08 Ventas y de validación integrada. AUD-001 sigue
  abierto y no se cambió ningún monto.
- Evidencia antes y después en `evidence/G03/ec328de/` (21 PNG baseline, 42
  PNG after, 6 paneles comparativos y 3 PNG del smoke integrado), con el
  mismo fixture local: sucursal
  Principal con 7 pagos sintéticos (máximo 5 visibles) y Norte con QR
  simulado y 0 pagos. Sin pagos reales; los datos sintéticos permanecen en
  la base local.
- Verificaciones: manifiesto, build, typecheck, 463 pruebas, lint dirigido,
  formato y `check:bundle` pasan; el lint global sigue fallando en
  `components/landing/reveal.tsx:29`. Runtime Playwright: mobile 23/23,
  tablet 16/16 y desktop 17/17 PASS. El worktree temporal de baseline fue
  eliminado.
- Integración a `main` y publicación en `origin/main` realizadas; QA
  independiente, validación funcional detallada y F10 siguen pendientes.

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
