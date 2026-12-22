# G05 - Implementación F09 de Productos, categorías, inventario, menú y vista previa

**Estado (22 diciembre 2026): READY_FOR_REVIEW con S18 BLOCKED, sin cierre de
QA.** Las superficies S12 a S17 fueron revisadas y aprobadas visualmente por
el PO en la app real, en móvil, tablet y desktop, como revisor distinto del
autor. La aprobación cubre la composición visual de cada versión; no
certifica QA funcional independiente, integración a `main`, publicación ni
F10. S18 (`/productos/menu/vista`) queda en espera por indicación del PO:
su vista previa debe retomar el diseño de G06 antes de aprobarse. El
resumen del programa está en `F09_ESTADO.md`.

Autor: agente principal (con trabajo delegado en sesiones posteriores).
Rama `redesign/f09-g05-productos`, base `483e866` (G09 integrado en `main`).
Integrada a `main` local por avance rápido hasta `cebb67a` (22 diciembre
2026) y publicada en `origin/main` (`74b1b59`); sin despliegue. Smoke posintegración a 390/1024/1440 px:
21/21 rutas/viewports PASS, sin desborde horizontal; evidencia en
`evidence/G05/integrated/`.

Referencias canónicas (paquete congelado `docs/redesign/hadoff-v2/`):

- `06_Grupos/G05_PRODUCTOS/PRODUCTOS_LISTADOS.png`
  (`69cfc62d0d798e0291d93e291c5d3fa6721f3c7530b3c341d228dd572ea84933`)
- `06_Grupos/G05_PRODUCTOS/PRODUCTOS_MOBILE.png`
  (`4b283cfd66d93ef9a73295488ef165280614b5d2240d148e092122e0ea0798dc`)
- `06_Grupos/G05_PRODUCTOS/PRODUCTOS_FICHA.png`
  (`4d2dfff36dbae5a5f0097d0d947e168873bfb03b19ee8b597f20966a2ce1974b`)
- `06_Grupos/G05_PRODUCTOS/PRODUCTOS_MENU.png`
  (`d3970d23d0612b155a5de7f6fba1a9a877733510b243782dff4a6d288c9c1cb3`)

El paquete congelado no se editó.

## Versiones y commits

| Superficie | Ruta | Versión | Referencia | Commit | Aprobación PO |
| --- | --- | --- | --- | --- | --- |
| S12 Productos | `/productos` | Mobile | `PRODUCTOS_MOBILE.png` (productos) | `027cd7f` | Visual manual |
| S12 Productos | `/productos` | Tablet | `PRODUCTOS_LISTADOS.png` (tabla) | `b856aea` | Visual manual |
| S12 Productos | `/productos` | Desktop | `PRODUCTOS_LISTADOS.png` + patrón G09 | `c20a8fe` | Visual manual |
| S16 Inventario | `/productos?vista=inventario` | Mobile | `PRODUCTOS_LISTADOS.png` (existencias) | `a62949f` | Visual manual |
| S16 Inventario | `/productos?vista=inventario` | Tablet | Patrón S12 tablet | `274f3b6` | Visual manual |
| S16 Inventario | `/productos?vista=inventario` | Desktop | Patrón S12 desktop | heredado | Visual manual |
| S13 Categorías | `/productos/categorias` | Mobile | `PRODUCTOS_MOBILE.png` (categorías) | `b30901f` | Visual manual |
| S13 Categorías | `/productos/categorias` | Tablet | Patrón lista + correcciones PO | `86f376b` | Visual manual |
| S13 Categorías | `/productos/categorias` | Desktop | Dos columnas desde `xl` | `6ab0e57` | Visual manual |
| S14 Alta de producto | `/productos/nuevo` | Mobile | `PRODUCTOS_MOBILE.png` (alta) | `036ee99` + corrección `4c46d2a` | Visual manual |
| S14 Alta de producto | `/productos/nuevo` | Tablet | Patrón S14 + correcciones PO | `4c46d2a` | Visual manual |
| S14 Alta de producto | `/productos/nuevo` | Desktop | Tarjeta centrada + navegación completa | `4c46d2a` | Visual manual |
| S15 Ficha de producto | `/productos/[id]` | Mobile | `PRODUCTOS_FICHA.png` | `bee9b9d` | Visual manual |
| S15 Ficha de producto | `/productos/[id]` | Tablet | Una columna a 768, dos áreas a 1024 | `bee9b9d` | Visual manual |
| S15 Ficha de producto | `/productos/[id]` | Desktop | Dos áreas, foto y controles lado a lado | `bee9b9d` | Visual manual |
| S17 Menú público | `/productos/menu` | Mobile | `PRODUCTOS_MENU.png` | `230dd82` | Visual manual |
| S17 Menú público | `/productos/menu` | Tablet | Enlace y configuración lado a lado a 1024 | `230dd82` | Visual manual |
| S17 Menú público | `/productos/menu` | Desktop | Dos bloques superiores + selector lateral | `230dd82` | Visual manual |
| S18 Vista previa | `/productos/menu/vista` | Mobile | `PRODUCTOS_MENU.png` (vista previa) | `431b998` | **Sin aprobación; en espera de G06** |

Commits de soporte: `abe337e` y `f52fdc1` (documentación y matriz),
`32a47e0` y `c651890` (evidencia de productos y categorías), `c6ce864`
(pruebas de errores de almacenamiento de foto).

## Ficha de intención previa

| Criterio ID | SPEC + ref hash/región | Ruta / componente | Estado / fixture / viewport | Composición y tokens esperados | Excepción PO |
| --- | --- | --- | --- | --- | --- |
| VIS-023 / G05-025 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_MOBILE.png` (lista mobile) | `app/(aplicacion)/productos/page.tsx`; `components/catalog/product-catalog.tsx`, `category-chips.tsx`, `show-more.tsx`, `catalog-frame.tsx`, `catalog-parts.tsx` | 320×800, 390×844; poblado, vacío, sin coincidencias, filtro, 150 productos | Título, CTA «Agregar producto», accesos, búsqueda, chips con icono, lista y «Mostrar más» | Icono por categoría en chips y borde `#D7E3DE`; accesos como tarjeta; pestañas solo desde tablet |
| VIS-019 / G05-024 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_LISTADOS.png` (listado amplio) | `productos/page.tsx`; `inventory-list.tsx` para inventario | 768×1024, 1024×768, 1280×800, 1440×900; poblado, vacío, filtro, volumen | Panel con tabla Producto/Categoría/Precio base/Sucursales, franja de herramientas con búsqueda, chips y CTA en desktop | Pestañas de gestión visibles también en desktop; chips con scroll y desvanecido; columna Sucursales numérica |
| VIS-020 / G05-026 / G05-027 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_LISTADOS.png` (filas de existencias) | `productos/page.tsx` con `?vista=inventario`; `inventory-list.tsx` | 320/390/768/1024/1280/1440; Principal, Norte, vacío, filtro, 130 ofertas | Contexto de sucursal, búsqueda, chips por sucursal, filas con nombre completo, existencias y Ajustar/Configurar a la ficha | Chips de categoría agregados por indicación del PO (la lámina solo traía búsqueda); «Mostrar más» de 30 |
| VIS-024 / G05-028 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_MOBILE.png` (categorías) | `app/(aplicacion)/productos/categorias/page.tsx`; `category-desk.tsx`, `category-icon.ts` | 320–1440; poblado, vacío, error, borrador `?nombre=`, edición en línea | Alta primero, búsqueda «Buscar categoría», icono por categoría con genérico, conteo real, edición en línea, «Mostrar más» | Buscador dentro del panel del listado desde tablet; dos columnas desde `xl`; botón a todo el ancho en mobile/desktop; habilitado solo con nombre no vacío |
| VIS-025 / G05-029 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_MOBILE.png` (alta) | `app/(aplicacion)/productos/nuevo/page.tsx`; `product-form.tsx`; `text-field.tsx` (`suffix`) | 320–1440; vacío, error, borrador | Formulario en tarjeta, nombre, categoría editable/creable (datalist), descripción multilínea 280, precio con MXN fijo, tipo Artículo/Paquete, «Crear producto» | CTA deshabilitado hasta nombre+categoría+precio válidos; flecha de regreso en cabecera; tarjeta con etiquetas negrita |
| VIS-018 / G05-030 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_FICHA.png` | `app/(aplicacion)/productos/[id]/page.tsx`; `branch-detail.tsx`, `offer-price-fields.tsx`, `product-photo-form.tsx`, `unsaved-product-guard.tsx` | 320–1440; dos sucursales, anclas `#oferta-`/`#existencias-`, guardados, borradores, fotos | Datos generales con foto, tarjeta única con selector de sucursal + oferta, inventario e historial por selección; guardados regresan a la misma sucursal | «Usar el precio base» deshabilita el precio particular; guardia de cambios sin guardar; anclas ahora desplazan (antes no, preexistente en `483e866`) |
| VIS-021 / G05-031 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_MENU.png` (gestión) | `app/(aplicacion)/productos/menu/page.tsx`; `menu-branch-selector.tsx`, `menu-link-qr.tsx`; `catalog-shell.tsx` | 320–1440; dos sucursales, una publicada, borradores al alternar | Enlace y QR únicos del negocio, configuración general, tarjeta de sucursales con selector, estados reales y guardados independientes | Copia del enlace informa éxito/error; publicación y pausa probadas en comercio temporal eliminado |
| VIS-022 / G05-032 / FUNC-G05-01 | SPEC G05; `PRODUCTOS_MENU.png` (vista previa) | `app/(aplicacion)/productos/menu/vista/page.tsx`; `components/menu/public-menu.tsx` | 320/390 comprobados; **1024 pendiente** | Aviso de vista previa sin pedidos, contexto, filtros, productos, total simulado, regreso a la sucursal | **Prototipo sin aprobación: debe retomar el diseño de G06** |

## Implementación por superficie

### Base compartida

- `CatalogFrame` (extraído de `productos/page.tsx`) da el marco G01 a
  Productos, Categorías, Alta y Ficha: logo, selectores de negocio y
  sucursal, «Volver a productos» en mobile, `CatalogTabs` desde `md` y
  `CatalogShortcuts` en mobile.
- `CatalogShell` (menú y vista previa) gana `current="menu"` para la
  navegación activa y `mobileHeader` para la cabecera de contexto en
  mobile.
- `NavCurrent`/`isMoreCurrent` incluyen `categorias` y `menu`; el sidebar
  marca Categorías y Menú público y el rail/barra marcan **Más**.
- `category-chips.tsx` comparte la fila de chips con icono por categoría
  (`category-icon.ts`, genérico de etiqueta), scroll horizontal y
  desvanecido de borde entre Productos e Inventario.
- `show-more.tsx` implementa «Mostrar más» en tandas de 30 con foco en la
  primera fila nueva; `catalog-parts.tsx` comparte miniatura y búsqueda.
- `TextField` admite `suffix` («MXN» fijo en precio) y `ProductForm` usa
  `textarea` de descripción de 3 filas con `maxlength=280`.

### S12 `/productos`

- Listado con CTA «Agregar producto», búsqueda local, chips por categoría,
  tabla desktop (Producto, Categoría, Precio base, Sucursales, editar) y
  filas mobile con miniatura, nombre, categoría, precio y «N sucursales».
- En desktop la CTA sale de la fila del título y queda en la franja de
  herramientas; una sola CTA visible. Chips con desvanecido cuando no
  caben. «Mostrar más» de 30. Estados: vacío, sin coincidencias con
  «Limpiar búsqueda», error con reintento, borrador `?nombre=`.

### S16 `/productos?vista=inventario`

- Misma ruta y marco; título «Inventario» con subtítulo de sucursal.
  Chips solo con categorías presentes en la sucursal activa (en Norte no
  aparece «Pan dulce»); filtran junto con la búsqueda, que también
  encuentra por nombre de categoría.
- Filas mobile con nombre completo (antes recortado), «N unidades» o «Sin
  control de unidades» (distinto de 0), «Agotado» solo cuando la oferta lo
  marca (corregido también para ofertas sin conteo), y «Ajustar»/«Configurar»
  de 44 px con el nombre del producto para lectores de pantalla; a 320 px
  el botón baja debajo del texto. Enlaces a `#existencias-<branch>` y
  `#oferta-<branch>` de la ficha.
- Tabla desktop con cabecera verde muy claro; sin CTA, como la lámina.

### S13 `/productos/categorias`

- Filas compactas con icono por categoría (mismo mapeo de los chips;
  genérico de etiqueta para el resto), nombre en negrita y conteo real
  («2 productos», «Sin productos», «1 producto»).
- Alta primero en su propia tarjeta: «Nueva categoría» + «Agregar
  categoría» a todo el ancho en mobile y desktop (ancho de contenido en
  tablet), icono +, 18 px bold, deshabilitado con el campo vacío o solo
  espacios; el borrador `?nombre=` lo habilita.
- Edición en línea con foco, «Guardar nombre» y «Cancelar». Buscador
  «Buscar categoría» (desde tablet dentro del panel del listado) y
  «Mostrar más» de 30. Layout a dos columnas desde `xl` (alta 320 px a la
  izquierda, listado a la derecha). Sin eliminar ni fusionar, como pide la
  SPEC.

### S14 `/productos/nuevo`

- Formulario en tarjeta blanca (`max-w-xl` centrado en tablet/desktop):
  nombre, categoría editable/creable con datalist (se crea al guardar),
  descripción multilínea opcional (3 filas, 280 caracteres), precio base
  con sufijo «MXN» fijo (sin selector de moneda) y tipo Artículo/Paquete.
  «Crear producto» de 56 px, habilitado solo con nombre (2–80), categoría
  (1–40) y precio válidos (`parseAmountToCents`); la descripción sigue
  opcional. Aviso de error y borrador `?nombre=` conservados.
- La primera versión mobile no coincidió con la lámina; tras la revisión
  del PO quedó la tarjeta con etiquetas en negrita y la flecha de regreso
  en la cabecera (como en Categorías), aprobada en las tres versiones.

### S15 `/productos/[id]`

- Datos generales en tarjeta (nombre, categoría, tipo, descripción,
  precio base) con foto; secciones por sucursal con selector único que
  reúne oferta elegida, inventario e historial. Los borradores se
  conservan al alternar sucursales y los guardados regresan a la sucursal
  correspondiente.
- «Usar el precio base» deshabilita el precio particular. Guardias de
  cambios sin guardar al seguir enlaces, Atrás, recarga u otra sección.
  Fotos: el cliente valida tamaño (≤4 MB), firma y decodificación en
  navegador antes de habilitar el guardado; el servidor comprueba tamaño
  y firma por contenido (`sniffImageType`), nunca por `file.type`.
- Las anclas `#oferta-<branchId>`/`#existencias-<branchId>` ahora desplazan
  el área de contenido de la ficha; antes no lo hacían (preexistente en
  `483e866`, detectado en S16).
- `ProductForm` es compartido con el alta: la descripción multilínea y el
  sufijo MXN aplican también en la ficha.

### S17 `/productos/menu`

- Enlace público y QR únicos del negocio, configuración general y una
  tarjeta de sucursales con selector lateral (desktop) que conserva
  borradores al alternar y guarda estados de publicación independientes;
  el guardado regresa a la sucursal correspondiente. La copia del enlace
  informa éxito o error.
- Publicación y pausa probadas en un comercio temporal eliminado al
  terminar; el fixture visual no se modificó.

### S18 `/productos/menu/vista` (prototipo, sin aprobación)

- Vista previa con aviso «sin pedidos», contexto de negocio y sucursal,
  filtros, productos y total simulado; regreso a la sucursal elegida en
  S17. No muestra pago ni enlace al último pedido. Verificado a 320 y 390
  px sin desborde ni solicitudes de pedido; prueba del estado sin artículos.
- **En espera por indicación del PO:** la vista deberá retomar el diseño
  de G06. El prototipo permanece en el árbol sin aprobación visual; las
  capturas no son evidencia de aceptación.

## Decisiones del PO y desviaciones de la referencia

1. **Pestañas de gestión en desktop.** La lámina no las dibuja; el PO pidió
   conservarlas (Productos, Categorías, Inventario, Menú público) en
   tablet y desktop.
2. **Icono por categoría.** Excepción a la SPEC (que pedía icono genérico):
   el PO aprobó el mapeo de los chips (taza, croissant, caja…) y pidió
   aplicarlo también en las filas de Categorías, con genérico de etiqueta
   para las que no coincidan.
3. **Buscador dentro del panel desde tablet.** En Productos, Inventario y
   Categorías el campo vive dentro de la tarjeta del listado a partir de
   `md`; en mobile queda suelto sobre la tarjeta.
4. **Chips en Inventario.** La lámina solo traía búsqueda; el PO pidió los
   mismos chips, limitados a las categorías con existencias en la sucursal
   activa.
5. **Secciones divididas y densidad desktop.** En Categorías el alta y el
   listado son tarjetas separadas; desde `xl` van a dos columnas para no
   dejar espacio muerto. El botón de alta ocupa todo el ancho de su
   contenedor en mobile y desktop.
6. **CTA de alta condicionado.** «Crear producto»/«Agregar categoría» se
   habilitan solo con los campos válidos/no vacíos, por indicación del PO.
7. **Formulario de alta en tarjeta.** La primera versión no coincidió con
   la lámina; el PO pidió la tarjeta blanca con etiquetas en negrita y la
   flecha de regreso en la cabecera.
8. **Ficha con selector único.** Una tarjeta reúne el selector de
   sucursales y la oferta elegida; inventario e historial corresponden a la
   selección y los borradores sobreviven al alternar. «Usar el precio base»
   deshabilita el precio particular.
9. **Menú con tarjetas compactas.** El PO compactó los botones, recuperó el
   ancho disponible e igualó la altura de las tarjetas superiores en
   desktop.
10. **S18 congelada.** La vista previa se implementó como prototipo pero no
    se aprueba hasta retomar el diseño de G06; queda `BLOCKED` en la matriz.
11. **Logo oficial y datos reales.** No se recreó el wordmark ni se
    inventaron comercios, precios o existencias; todo sale del fixture y
    de los contratos existentes.

## Cambios en código compartido

- `components/catalog/catalog-frame.tsx`: marco G01 reutilizable
  (extraído de `productos/page.tsx`).
- `components/catalog/catalog-shell.tsx`: `current` y `mobileHeader` para
  menú y vista previa.
- `components/shell/app-nav.tsx`: `NavCurrent` suma `categorias` y `menu`;
  `isMoreCurrent` los cubre.
- `components/catalog/catalog-parts.tsx`, `category-chips.tsx`,
  `show-more.tsx`, `category-icon.ts`, `category-desk.tsx`,
  `branch-detail.tsx`, `offer-price-fields.tsx`, `unsaved-product-guard.tsx`:
  piezas nuevas del grupo.
- `components/ui/text-field.tsx`: prop `suffix`.
- `components/catalog/product-form.tsx`: descripción multilínea, validación
  de habilitación del CTA (`parseAmountToCents`) y `data-unsaved-product`
  para la guardia; compartido entre alta y ficha.
- `components/catalog/product-photo-form.tsx`,
  `adapters/storage/product-photos.ts`, `modules/catalog/photo.ts`:
  validación de foto por contenido y límite compartido `PRODUCT_PHOTO_MAX_BYTES`.
- `components/menu/menu-branch-selector.tsx`, `menu-link-qr.tsx`,
  `public-menu.tsx`: selector de sucursales del menú, QR/enlace y vista
  previa.
- Sin cambios de backend, endpoints, reglas de negocio ni autenticación;
  las acciones existentes (`createProductAction`, `uploadPhotoAction`,
  `assignBranchAction`, acciones de menú) conservan sus contratos.

## Evidencia y fixture

Evidencia en `evidence/G05/` organizada por superficie y versión
(`review-s12-*`, `review-s13-*`, `review-s14-*`, `review-s15-*`,
`review-s16-*`, `review-s17-*`, `review-s18-mobile/`, `qa-actual/`), cada
una con `baseline/`, `after/` y `panels/` comparativos, más
`runtime-*.jsonl` con medidas. Capturas con Chromium (Playwright), DPR 1,
locale es-MX, viewports 320×800, 390×844, 768×1024, 1024×768, 1280×800 y
1440×900. Los baseline se capturaron en el worktree `/tmp/cv-g05-baseline`
(conservado hasta cerrar G05); el indicador de desarrollo de Next se ocultó
en las capturas sin alterar la UI. Desborde horizontal: 0 en todos los
estados comprobados.

Fixture local (script `g05-local-fixtures.ts`):

- «G05 Catálogo»: 5 productos, 3 categorías, dos sucursales (Principal y
  Norte) con existencias distintas.
- «G05 Catálogo amplio»: 150 productos, 10 categorías (prueba de volumen y
  desvanecido de chips).
- Vacío con «G09 Único» (`g09-single-0b078c@cobravoz.local`).

Los datos sintéticos permanecen en la base local; no eliminarlos sin
confirmación. Las pruebas de guardados reales (precios por sucursal,
ajuste de stock, publicación/pausa, alta de comercio temporal con foto)
usan comercios temporales que se eliminaron al terminar. No se usaron
pagos reales ni proveedores.

## Verificaciones del autor (corte `c6ce864`)

| Verificación | Resultado |
| --- | --- |
| `npm run typecheck` | PASS |
| `npm test` | PASS, 68 archivos / 548 pruebas |
| ESLint de archivos tocados | PASS |
| `prettier --check` de archivos tocados | PASS |
| `npm run build` | PASS |
| `npm run check:bundle` | PASS |
| `npm run lint` global | FAIL conocido en `components/landing/reveal.tsx:29` (preexistente, igual que `main`) |
| Integración local con rollback | PASS, 7 pruebas en `modules/catalog/catalog.db.test.ts` y `modules/menu/menu.db.test.ts` |
| Runtime Playwright por versión | PASS en las vistas comprobadas; sin desborde horizontal a 320/390/768/1024/1280/1440 |
| Smoke posintegración 390/1024/1440 (7 rutas) | PASS 21/21, overflowX 0; `evidence/G05/integrated/` |

Pruebas nuevas del grupo: `category-desk.test.tsx` (8),
`inventory-list` (6), `product-form.test.tsx` (textarea, sufijo MXN y CTA
condicionado), `product-photo-form.test.tsx`, `product-photos.test.ts`
(firma, límite y errores de almacenamiento), `branch-detail.test.tsx`,
`offer-price-fields.test.tsx`, `unsaved-product-guard.test.tsx`,
`menu-branch-selector.test.tsx`, `menu-link-qr.test.tsx` y
`public-menu.test.tsx`.

Sin pruebas E2E con limpieza de tenants, sin pagos reales y sin proveedor.
La ejecución de las pruebas es del autor; no sustituye el veredicto
independiente.

## Matriz de aceptación

`ACCEPTANCE_TEST_MATRIX.csv`: 15 criterios de G05 quedan
`READY_FOR_REVIEW` (VIS-018 a VIS-021, VIS-023 a VIS-025, G05-024 a
G05-031). `VIS-022`, `G05-032` y `FUNC-G05-01` quedan `BLOCKED` porque
dependen total o parcialmente de S18, en espera del diseño de G06.
Ningún criterio se firma como `PASS`: falta el veredicto independiente.
AUD-001 sigue abierto como deuda transversal; no se cambió ningún monto ni
adaptador.

## Bloqueos y pendientes

1. **S18 / VIS-022 / G05-032 (BLOCKED)**: la vista previa debe retomar el
   diseño de G06 antes de aprobación; incluye la verificación a 1024 px
   sin solapes. El prototipo ya está en `main` por la integración por
   avance rápido, pero no tiene aprobación visual.
2. **FUNC-G05-01 (BLOCKED)**: cubre S12–S18; la parte de S18 espera G06.
   La QA parcial de ficha, fotos, publicación/pausa y guardados está en
   `evidence/G05/qa-actual/RESULTADOS.md`.
3. **Validación independiente**: falta revisión visual/QA independiente
   distinta del autor y del PO.
4. **Casos funcionales restantes**: los cubiertos están en la evidencia;
   quedan los de S18 y la revisión independiente.
5. **Publicación**: integración a `main` local y push a `origin/main`
   (`74b1b59`) realizados el 22 de diciembre de 2026; sin despliegue.
6. **F10** (cierre transversal) sigue pendiente de todo el programa.
7. **AUD-001** abierto; sin cambios de montos ni adaptadores.
8. `docs/integraciones/` no forma parte de este cambio.
