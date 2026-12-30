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
| G02 Cobros | Implementado en `redesign/f09-g02-cobros` (código evaluado `66684f8`) e integrado a `main` local por avance rápido (`f56babe`) y publicado en `origin/main` con los grupos posteriores; las 7 pantallas con lámina, los estados sin lámina y tablet/desktop fueron revisados y aprobados visualmente por el PO. | 15 criterios `READY_FOR_REVIEW` y `FUNC-G02-03` `BLOCKED`; AUD-001 y validación independiente pendientes. Ver `G02_REPORTE.md`. |
| G03 Mostrador | Implementado en `redesign/f09-g03-mostrador` (mobile `5132f2d`, tablet `f4eaa14`, desktop `ec328de`) e integrado a `main` local por avance rápido (`5605d63`), publicado en `origin/main`; composición móvil, tablet y desktop aprobada visualmente por el PO. | 8 criterios `READY_FOR_REVIEW`, `HR-04` y `F02` `BLOCKED`; smoke posintegración 390/1024/1440 PASS; validación independiente, QA funcional y F10 pendientes. Ver `G03_REPORTE.md`. |
| G04 Caja | `READY_FOR_REVIEW` en `main` (integrado por avance rápido hasta `9e68ce9` desde `redesign/f09-g04-caja` y publicado en `origin/main`; mobile `62fef50`, tablet `b103e9a`, desktop `fadbbf1`); las tres versiones aprobadas visualmente por el PO. **Cierre parcial**: pendiente rediseño de la vista del QR de pago y opción de pago en efectivo. | 11 criterios `READY_FOR_REVIEW`; `HR-04` `BLOCKED`; smoke posintegración 390/1024/1440 PASS; QA independiente, QA funcional y F10 pendientes. Ver `G04_REPORTE.md`. |
| G05 Productos | `READY_FOR_REVIEW` en `redesign/f09-g05-productos` desde `483e866`, integrada a `main` local por avance rápido (`cebb67a`) y publicada en `origin/main` (`74b1b59`), sin despliegue; S12–S17 aprobados visualmente por el PO en mobile, tablet y desktop. S18 en espera por indicación del PO hasta retomar el diseño de G06. | Smoke posintegración 390/1024/1440 (7 rutas) PASS 21/21 sin desborde; completar QA independiente y casos funcionales; retomar S18 con G06; F10 pendiente. Ver `G05_REPORTE.md`. |
| G06 Menú público | **Cierre parcial por indicación del PO** en `redesign/f09-g06-menu`, sobre `618a9fd` con cambios sin commit; el estado técnico del tracker sigue `IN_PROGRESS`. | Diseño actual aceptado; vista previa adaptada y pruebas parciales realizadas. Al retomar: accesibilidad y QA completos, revisión independiente, AUD-001 y demás gates transversales, integración y verificación del SHA integrado. Ver `G06_REPORTE.md`. |
| G07 Comandas | Hay funcionalidad y cambios recientes de comandas, incluido el flujo desde Caja; no hay cierre formal acreditado. | Depende de G06; revisión visual y funcional propia pendiente. Ver `G06_REPORTE.md` para los cambios compartidos. |
| G08 Enlace de pago | No iniciado en F09. | Depende de G02 y pruebas cruzadas. |
| G09 Negocios y sucursales | Implementado en `redesign/f09-g09-administracion` (código evaluado `bb7451c`; 15 commits por superficie y versión) e integrado a `main` local por avance rápido (`5847d3a`), publicado en `origin/main`; composición móvil, tablet y desktop de `/negocios`, `/negocios/nuevo`, `/sucursales`, `/sucursales/nuevo` y `/configuracion` revisada y aprobada visualmente por el PO. | 9 criterios propios `READY_FOR_REVIEW`; `HR-07`, `F06` y `F07` `BLOCKED`; smoke posintegración 390/1024/1440 PASS (15/15); AUD-001 abierto; QA funcional independiente y F10 pendientes. Ver `G09_REPORTE.md`. |
| G10 Offline | No iniciado en F09. | Depende de G02/G09. |

## G04: cierre parcial aprobado por el PO

- S11 `/caja`: catálogo y venta implementados en las tres versiones;
  evidencia before/after en `evidence/G04/review-s11-{mobile,tablet,desktop}/`.
  El fixture es local (`g04-local-fixtures.ts`) y las credenciales
  permanecen fuera del repositorio.
- QR simulado local emitido directamente; aviso de piloto capturado en copia
  temporal con `VERCEL_ENV=production`, sin emitir pago real. Desborde medido
  cero y foco inicial seguro en la confirmación de cancelación.
- Ajuste solicitado por el PO: etiqueta financiera «Total» en mobile, excepción
  explícita a las etiquetas «Total de la venta» / «Total comercial» de la SPEC.
- Mobile 320/390, tablet 768/1024 y desktop 1280/1440 aprobados visualmente
  por el PO el 25 de diciembre de 2026 (commits `62fef50`, `b103e9a`,
  `fadbbf1` y `9e68ce9` de cierre documental). Desktop: sidebar G01, cabecera de contexto, catálogo en cuatro
  columnas y panel de venta persistente de 400–440 px por indicación del PO;
  tarjetas del grid con altura igual por fila.
- **Cierre parcial por indicación del PO**: el grupo no se cierra del todo.
  Pendientes para retomarlo: el rediseño de la vista que se muestra cuando
  se genera el QR de pago y la nueva opción de pago en efectivo (hoy fuera de
  alcance por DEC-G04-01). Anotado en `G04_REPORTE.md` («Bloqueos y
  pendientes») y en el work item de Plane COBRAVOZ-40.
- Los 11 criterios propios de G04 (VIS-014 a VIS-017, G04-018 a G04-023 y
  FUNC-G04-01) quedan `READY_FOR_REVIEW`; ninguno se marca `PASS`.
  `HR-04` sigue `BLOCKED`; `F03`, `HR-05` y `F06` pendientes de grupos no
  iniciados. QA independiente, QA funcional y F10 siguen pendientes.
  AUD-001 abierto.
- Integrado a `main` local por avance rápido hasta `9e68ce9` (25 de
  diciembre de 2026) y publicado en `origin/main`, sin despliegue. Smoke
  posintegración a
  390/1024/1440 px PASS (overflow 0, sin errores) con evidencia en
  `evidence/G04/9e68ce9/integrated/`.

## G05: alcance aceptado y límites

- Rama `redesign/f09-g05-productos` desde `483e866`; commits por superficie
  y versión: `027cd7f`, `b856aea`, `c20a8fe` (S12 Productos), `a62949f`,
  `274f3b6` (S16 Inventario), `b30901f`, `86f376b`, `6ab0e57` (S13
  Categorías), `036ee99` y `4c46d2a` (S14 Alta), `bee9b9d` (S15 Ficha),
  `230dd82` (S17 Menú), `431b998` (S18 prototipo en espera), `c6ce864`
  (pruebas de errores de almacenamiento) y commits de evidencia/documentos;
  integrada a `main` local por avance rápido (`cebb67a`, 22 diciembre
  2026) y publicada en `origin/main` (`74b1b59`); sin despliegue. Smoke posintegración a 390/1024/1440 px: 21/21
  rutas/viewports PASS, sin desborde horizontal; evidencia en
  `evidence/G05/integrated/`. Detalle completo en `G05_REPORTE.md`.
- S12 Productos: listado con CTA, búsqueda, chips de categoría con icono,
  tabla desktop, pestañas de gestión desde tablet y «Mostrar más» de 30;
  aprobado en las tres versiones. S16 Inventario (`?vista=inventario`, sin
  ruta nueva): contexto de sucursal, chips por sucursal, filas con nombre
  completo y tabla desktop; aprobado en las tres versiones. S13 Categorías:
  alta primero, búsqueda, icono por categoría con genérico, conteo real,
  edición en línea, layout a dos columnas en desktop y botón habilitado
  solo con nombre no vacío; aprobado en las tres versiones.
- Decisiones del PO sobre la SPEC/láminas: pestañas de gestión visibles
  también en desktop; chips con icono por categoría y borde `#D7E3DE`;
  icono por categoría también en Categorías con genérico de etiqueta;
  buscador dentro del panel del listado desde tablet; secciones divididas
  y botón de alta a todo el ancho en desktop; botón deshabilitado con
  campo vacío. Detalle en la evidencia `evidence/G05/`.
- Hallazgos corregidos: descripción del producto ahora es textarea de 3
  filas (`maxlength=280`) y el precio muestra sufijo «MXN» fijo; ambos en
  `ProductForm`, compartido con la ficha (S15). Problema preexistente
  las anclas `#oferta-<branchId>`/`#existencias-<branchId>` desplazan ahora
  el área de contenido de la ficha.
- S14 mobile: formulario agrupado en tarjeta blanca, etiquetas
  en negrita y botón de 18 px; por indicación del PO, la flecha de regreso
  queda en la cabecera, como en Categorías. Se conserva la categoría editable
  y el sufijo fijo MXN de la SPEC. Aprobado visualmente por el PO; capturas
  actuales a 320 y 390 px en `evidence/G05/review-s14-mobile/aprobada/`.
  Tablet conserva tarjeta, etiquetas y botón, con ancho centrado legible y
  navegación de gestión; aprobado visualmente por el PO. Las capturas a 768
  y 1024 px en `evidence/G05/review-s14-tablet/` son anteriores al control de
  habilitación del botón. Desktop conserva la tarjeta centrada y navegación
  completa; capturas a 1280 y 1440 px en `evidence/G05/review-s14-desktop/`,
  sin desborde horizontal y aprobado visualmente por el PO.
- S15 mobile: cabecera con contexto y regreso, tarjeta de datos generales,
  foto y secciones de sucursal e inventario en columna. Por indicación del
  PO, una tarjeta reúne el selector de sucursales y la oferta elegida; el
  inventario e historial corresponden a esa selección y se conservan los
  borradores al alternar. Los guardados y la asignación regresan a la misma
  sucursal. «Usar el precio base» deshabilita el precio particular. Verificado
  a 320 y 390 px, incluidas ambas anclas, dos sucursales y el control de
  precio; capturas actuales en `evidence/G05/review-s15-mobile/correccion/`.
  Aprobado visualmente por el PO. Tablet conserva las tarjetas y el selector:
  una columna a 768 px y dos áreas a 1024 px, con cabecera de contexto y
  navegación de gestión; aprobada visualmente por el PO tras ampliar la
  altura de la foto; capturas actualizadas en `evidence/G05/qa-actual/ficha/`.
  Desktop usa dos áreas y coloca foto y controles
  lado a lado; evidencia a 1280 y 1440 px en
  `evidence/G05/review-s15-desktop/`, aprobado visualmente por el PO. Siguen
  pendientes la QA independiente y los casos de error de almacenamiento.
- Por indicación del PO, «Crear producto» se habilita al completar nombre,
  categoría y precio válidos; la descripción sigue siendo opcional. La
  validación del servidor y el guardado de la ficha se conservan.
- S17 mobile: cabecera de contexto, enlace y QR únicos del negocio,
  configuración general y una tarjeta con selector de sucursales, estados
  reales y guardados independientes. El selector conserva los borradores
  al alternar y el guardado regresa a la sucursal correspondiente. La copia
  del enlace informa éxito o error. Verificado a 320 y 390 px con dos
  sucursales, sin desborde; capturas actuales del selector en
  `evidence/G05/review-s17-mobile/selector/`. Aprobado visualmente por el PO.
  Tablet mantiene el selector y muestra enlace y configuración lado a lado
  a 1024 px; aprobado visualmente por el PO, con capturas en
  `evidence/G05/review-s17-tablet/`. Desktop muestra dos bloques superiores
  y la tarjeta de sucursales con selector lateral; comprobado a 1280 y 1440
  px. Por indicación del PO se compactaron los botones, se recuperó el ancho
  disponible y se igualó la altura de las tarjetas superiores; capturas
  actuales en `evidence/G05/review-s17-desktop/compacta/`. Aprobado
  visualmente por el PO. Publicación y pausa se probaron en un comercio
  temporal eliminado al terminar; no se modificó el fixture visual. La QA
  independiente y los casos funcionales restantes siguen pendientes.
- S18 mobile: prototipo con aviso de vista previa sin pedidos, contexto del negocio y
  sucursal, filtros, productos y total simulado, con regreso a la sucursal
  elegida en S17. No muestra pago ni enlace al último pedido. Verificado a
  320 y 390 px sin desborde ni solicitudes de pedido; prueba automatizada del
  estado sin artículos. Capturas en `evidence/G05/review-s18-mobile/`.
  En espera por indicación del PO: la vista deberá retomar el diseño de G06.
  El prototipo permanece en el árbol de trabajo y no tiene aprobación visual.
- Ficha: protección de cambios sin guardar al seguir enlaces, usar Atrás,
  recargar o guardar otra sección; las fotos se comprueban por tamaño, firma
  y decodificación en navegador antes de habilitar el guardado. El servidor
  comprueba tamaño y firma. Pruebas y límites en
  `evidence/G05/qa-actual/RESULTADOS.md`.
- Ningún criterio se firmó como `PASS`. La matriz registra 15
  `READY_FOR_REVIEW` y tres `BLOCKED` (VIS-022, G05-032 y FUNC-G05-01,
  que dependen total o parcialmente de S18). La revisión independiente,
  casos funcionales restantes y evidencia integrada siguen pendientes.
  AUD-001 sigue abierto.
- Evidencia antes y después en `evidence/G05/` por superficie y versión
  (`review-s12-*`, `review-s13-*`, `review-s16-*`, `review-s14-mobile/`),
  con paneles comparativos y `runtime-*.jsonl`. Fixture local: tenant
  «G05 Catálogo» (5 productos/3 categorías), «G05 Catálogo amplio» (150
  productos/10 categorías) y vacío con «G09 Único»; script
  `g05-local-fixtures.ts`. Baseline en worktree `/tmp/cv-g05-baseline`
  (se conserva hasta cerrar G05). Verificaciones por versión: typecheck,
  ESLint dirigido, Prettier, build, `check:bundle` y `npm test` en verde
  (548 pruebas); siete pruebas de integración local con rollback también
  pasan. El lint global conserva el error preexistente de la landing en
  `components/landing/reveal.tsx:29`. Sin desborde horizontal a
  320/390/768/1024/1280/1440 en las vistas comprobadas.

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
  (avance rápido a `f56babe`) tras la aprobación del PO y publicada en
  `origin/main` con los grupos posteriores; sin despliegue. Smoke posintegración a 390/1024/1440 PASS. Contiene confirmación, espera, resultado, verificación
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
