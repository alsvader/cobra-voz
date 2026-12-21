# G09 - Implementación F09 de Negocios y sucursales

**Estado (21 diciembre 2026): READY_FOR_REVIEW, sin cierre de QA.** Cada
versión fue revisada y aprobada por el PO en la app real, en móvil, tablet y
desktop, como revisor distinto del autor. La aprobación cubre la composición
visual de cada versión; no certifica pagos reales, QA funcional con
proveedor, integración a `main`, publicación ni F10. El resumen del programa
está en `F09_ESTADO.md`.

Autor: agente principal. Rama `redesign/f09-g09-administracion`, base
`0b96a66` (G03 integrado en `main`). Código evaluado: `bb7451c`; evidencia y
documentación en `5847d3a`. Integrada a `main` local por avance rápido hasta
`5847d3a` (21 diciembre 2026) y publicada en `origin/main`; sin despliegue.
Smoke posintegración a 390/1024/1440 px: 15/15 rutas/viewports PASS, sin
desborde y con navegación activa correcta; evidencia en
`evidence/G09/bb7451c/integrated/`.

Referencias canónicas (paquete congelado `docs/redesign/hadoff-v2/`):

- `06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_LISTADOS.png`
  (`3db67baa76e813d5cac6a52413b5ff1a36a27dc125639cc273a3cb9402d92e6d`)
- `06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_FORMULARIOS_CONFIG.png`
  (`1ce61736a6ec1f8992b6603a0b62d658cd77c42e7d0e70782c23b7a6bdf46d44`)
- `06_Grupos/G09_ADMINISTRACION/ADMINISTRACION_ADAPTATIVO.png`
  (`b814fb83edc412bec765ba9c68c30aaffcd8ba7667c1f3e5dbd00b270ff31345`)

Manifiesto `MANIFEST_SHA256.txt`: verificado con `shasum -a 256 -c`, 0
archivos con fallo. El paquete congelado no se editó.

## Versiones y commits

| Superficie | Ruta | Versión | Referencia | Commit | Aprobación PO |
| --- | --- | --- | --- | --- | --- |
| S25 Negocios | `/negocios` | Mobile | `ADMINISTRACION_LISTADOS.png` (izquierda) | `bfe52fd` | Visual manual, 21 dic 2026 |
| S25 Negocios | `/negocios` | Tablet | `ADMINISTRACION_ADAPTATIVO.png` (patrón) | `658160d` | Visual manual, 21 dic 2026 |
| S25 Negocios | `/negocios` | Desktop | `ADMINISTRACION_ADAPTATIVO.png` (desktop) | `138069e` | Visual manual, 21 dic 2026 |
| S27 Sucursales | `/sucursales` | Mobile | `ADMINISTRACION_LISTADOS.png` (derecha) | `a821365` | Visual manual, 21 dic 2026 |
| S27 Sucursales | `/sucursales` | Tablet | Patrón S25 tablet | `42cb95f` | Visual manual, 21 dic 2026 |
| S27 Sucursales | `/sucursales` | Desktop | Patrón S25 desktop | `aba7a50` | Visual manual, 21 dic 2026 |
| S26 Alta de negocio | `/negocios/nuevo` | Mobile | `ADMINISTRACION_FORMULARIOS_CONFIG.png` (izquierda) | `c78dc36` | Visual manual, 21 dic 2026 |
| S26 Alta de negocio | `/negocios/nuevo` | Tablet | Patrón S26/S28 + G02/G03 | `64f0dec` | Visual manual, 21 dic 2026 |
| S26 Alta de negocio | `/negocios/nuevo` | Desktop | Patrón S26/S28 + G01/G02 | `7fd63b5` | Visual manual, 21 dic 2026 |
| S28 Alta de sucursal | `/sucursales/nuevo` | Mobile | `ADMINISTRACION_FORMULARIOS_CONFIG.png` (centro) | `cfb6974` | Visual manual, 21 dic 2026 |
| S28 Alta de sucursal | `/sucursales/nuevo` | Tablet | Patrón S26 tablet | `6523709` | Visual manual, 21 dic 2026 |
| S28 Alta de sucursal | `/sucursales/nuevo` | Desktop | Patrón S26 desktop | `b8971f7` | Visual manual, 21 dic 2026 |
| S29 Configuración | `/configuracion` | Mobile | `ADMINISTRACION_FORMULARIOS_CONFIG.png` (derecha) | `7a5bac9` | Visual manual, 21 dic 2026 |
| S29 Configuración | `/configuracion` | Tablet | `ADMINISTRACION_ADAPTATIVO.png` (inferior) | `841c810` | Visual manual, 21 dic 2026 |
| S29 Configuración | `/configuracion` | Desktop | `ADMINISTRACION_ADAPTATIVO.png` (inferior) | `bb7451c` | Visual manual, 21 dic 2026 |

Tablet y desktop de S25/S27/S26/S28 usan el patrón G01/G02/G03 porque el
paquete no trae lámina propia para esas combinaciones; S29 usa el panel
adaptativo inferior de `ADMINISTRACION_ADAPTATIVO.png`.

## Ficha de intención previa

| Criterio ID | SPEC + ref hash/región | Ruta / componente | Estado / fixture / viewport | Composición y tokens esperados | Excepción PO |
| --- | --- | --- | --- | --- | --- |
| VIS-045 / FUNC-G09-01 | SPEC G09; `ADMINISTRACION_LISTADOS.png` (negocios mobile) | `app/(aplicacion)/negocios/page.tsx`; `components/merchant/managed-entity-row.tsx`, `admin-context-header.tsx`; `components/ui/status-badge.tsx`; `components/shell/app-nav.tsx` | 320×800, 390×844; demo y multi (3 estados), única entidad, menús, edición, confirmación, foco, nombre largo, última habilitada | Workspace G01, cabecera con logo + selectores, título + CTA, cards con icono, badges `Habilitado`/`En uso`/`Deshabilitado`, acciones de texto, Más activo | Acciones de texto centradas, barra vertical, `Usar` alineado, menú con triángulo y chips en negrita; ver G09_REPORTE.md |
| VIS-046 / FUNC-G09-01 | SPEC G09; `ADMINISTRACION_LISTADOS.png` (sucursales mobile) | `app/(aplicacion)/sucursales/page.tsx`; mismas piezas | 320×800, 390×844; multi (Principal/Norte/Sur), única, menús, edición, confirmación, última sucursal | Mismo patrón que Negocios con etiquetas femeninas y negocio padre en contexto | Subtítulo de negocio padre omitido porque la cabecera ya lo muestra (SPEC: no duplicar contexto) |
| VIS-040 / VIS-045 | SPEC G09; `ADMINISTRACION_ADAPTATIVO.png` (desktop negocios) | `negocios/page.tsx`; `managed-entity-row.tsx` | 1280×800, 1440×900; multi, demo, única, edición, confirmación, foco, reactivar, nombre largo | Sidebar G01 con Negocios activo, título + contexto + CTA, tabla Nombre/Estado/Acciones, acciones visibles | Contexto compacto G01 sin marcos; Deshabilitar texto `#991B1B`; acciones con estilo de texto mobile/tablet; sin ellipsis |
| VIS-042 / FUNC-G09-01 | SPEC G09; `ADMINISTRACION_FORMULARIOS_CONFIG.png` (alta negocio mobile) | `app/(aplicacion)/negocios/nuevo/page.tsx`; `components/merchant/focused-form-frame.tsx`, `new-merchant-form.tsx` | 320×800, 390×844; vacío, escrito, validación, duplicado, alta real | Tarea enfocada, una columna, retorno contextual, solo Nombre del negocio, CTA #107B75 | Label 16/700, CTA 18/700, CTA deshabilitado con vacío, barra inferior en mobile; rail/sidebar + header con selectores y card 520 sin logo duplicado en tablet/desktop |
| VIS-043 / FUNC-G09-01 | SPEC G09; `ADMINISTRACION_FORMULARIOS_CONFIG.png` (alta sucursal mobile) | `app/(aplicacion)/sucursales/nuevo/page.tsx`; `focused-form-frame.tsx`, `new-branch-form.tsx`, `branch-form-messages.ts` | 320×800, 390×844; vacío, escrito, validación, duplicado, alta real | Mismo patrón S26 con negocio padre de solo lectura, Nombre de la sucursal y CTA Crear sucursal | Mismo marco G01 y estilos que S26; mensaje de sucursal corregido (`BRANCH_NAME_MESSAGE`) |
| VIS-044 / FUNC-G09-01 | SPEC G09; `ADMINISTRACION_FORMULARIOS_CONFIG.png` (configuración mobile) | `app/(aplicacion)/configuracion/page.tsx`; `components/settings/merchant-name-field.tsx`, `voice-announcements-switch.tsx` | 320×800, 390×844; demo, edición, validación, renombrado, preferencia off/error, logout | Secciones Tu comercio, Cuenta, Preferencias, Administración y Cerrar sesión; cuenta de solo lectura; switch #107B75; logout #991B1B | Cabecera workspace G01 con selectores y sin badges; flecha Volver a Inicio junto al logo en mobile; edición con Guardar/Cancelar en flujo; scroll interno a 390 |
| VIS-041 / FUNC-G09-01 | SPEC G09; `ADMINISTRACION_ADAPTATIVO.png` (tablet configuración) | `configuracion/page.tsx` | 768×1024, 1024×768; demo, edición, validación, error de preferencia | Dos paneles: izquierda Tu comercio/Cuenta/Preferencias/Cerrar sesión; derecha Administración; rail + header | Rail G01 + AdminContextHeader con selectores (patrón aprobado); columnas 300/300 y 422/422; sin scroll |
| VIS-040 / VIS-041 | SPEC G09; `ADMINISTRACION_ADAPTATIVO.png` (desktop negocios y configuración) | `configuracion/page.tsx`; `negocios/page.tsx` | 1280×800, 1440×900; demo y estados | Sidebar G01, header título + contexto, dos paneles en Configuración | Contexto compacto; en Configuración columnas 476/476 y 556/556; en Negocios tabla y acciones de texto |
| FUNC-G09-02 | SPEC G09; contratos existentes | `modules/identity`, `modules/merchant`, `modules/branches`, `modules/preferences`, `app/api/merchant`, `app/api/preferences` | Flujos reales locales | No inventar roles, campos, rutas ni métricas | Sin cambios de backend, endpoints, reglas ni autenticación |

## Implementación por superficie

### Base compartida

- `AppShell` workspace con `AppSidebar`, `AppRail` y `AppBar`; `NavCurrent`
  suma `negocios`, `sucursales` y `configuracion`. La barra y el rail marcan
  **Más** en esas rutas; el sidebar marca el enlace correspondiente y nunca
  Inicio. `AdminContextHeader` reutiliza logo oficial y `ContextSwitches`
  (sucursal con chevron). Añade `backHref`/`backLabel` opcionales para la
  flecha junto al logo en mobile.
- Tokens nuevos en `app/globals.css`: `status-enabled` `#14532D` /
  `status-enabled-soft` `#DCFCE7`, `status-neutral` `#475569` /
  `status-neutral-soft` `#E2E8F0`, `danger-ink` `#991B1B`. `StatusBadge`
  admite `icon` opcional; los usos existentes no cambian.
- `TextField` admite `labelClassName` opcional; `FocusedFormFrame` y
  `FocusedFormSkeleton` concentran el alta enfocada (mobile con barra
  inferior; tablet/desktop con rail/sidebar, header de contexto, card 520 y
  sin logo duplicado).

### S25 `/negocios` y S27 `/sucursales`

- Listados con contexto real, CTA «Agregar negocio/sucursal», estados
  explícitos y acciones de texto. `ManagedEntityRow` usa cards en mobile,
  panel con filas divididas en tablet y tabla Nombre/Estado/Acciones en
  desktop; en desktop todas las acciones quedan visibles sin ellipsis.
- `En uso` es un estado aparte de `Habilitado`; se muestra con badge e icono
  propios. La última entidad habilitada queda protegida en servidor y UI.
- `Usar`/`Usar esta sucursal` conserva `desde` y regresa al destino; al
  deshabilitar la entidad activa, el servidor elige la alternativa habilitada
  más antigua y la UI navega a `/inicio`.
- Edición inline con validación, error del servidor, confirmación de
  deshabilitado, foco de retorno, menú con teclado/Escape y cierre por clic
  fuera. En S27 se omitió el subtítulo de negocio padre porque la cabecera ya
  lo muestra y la SPEC prohíbe duplicar contexto.

### S26 `/negocios/nuevo` y S28 `/sucursales/nuevo`

- Tarea enfocada de una columna con retorno contextual y sin campos extra.
  S28 muestra el negocio padre de solo lectura en una tarjeta con icono de
  tienda; no es editable.
- Validación cliente con `merchantNameSchema`, mensajes de comercio o
  sucursal, foco al campo con error, Notice de error del servidor, nombre
  conservado y `desde` preservado en el reintento.
- CTA deshabilitado mientras el nombre esté vacío o solo contenga espacios;
  `useFormStatus` deshabilita y marca `aria-busy` durante el envío.
- Se conserva `createMerchantAction`/`createBranchAction` y el destino de
  éxito `/inicio`; no se simuló creación. La prueba real creó «G09 Alta
  Nueva» y «Sucursal G09 Nueva» en el tenant sintético.
- En tablet/desktop el marco muestra rail/sidebar, header con logo y
  selectores y card de 520 px sin repetir el logo; en desktop el título y la
  flecha pasan al header de página y la card queda solo con el formulario.
- `branchErrorMessage` se separó a `branch-form-messages.ts` (server-safe) y
  `invalid_name` usa `BRANCH_NAME_MESSAGE`; antes usaba por error el mensaje
  de comercio.

### S29 `/configuracion`

- Secciones **Tu comercio**, **Cuenta que recibe los pagos**, **Preferencias**,
  **Administración** y **Cerrar sesión** separado. Sin badges duplicados.
- Tu comercio conserva `MerchantNameField`: en reposo label «Nombre», valor
  sin truncar y botón outline teal **Editar** con lápiz; al editar, el input
  ocupa el ancho y **Guardar**/**Cancelar** van en una fila dentro del
  formulario (apilados a 320). Conserva `PATCH /api/merchant` y refresh.
- Cuenta de solo lectura con icono de tarjeta y la ayuda exacta «La cuenta la
  configura CobraVoz y no se puede cambiar desde aquí.».
- `VoiceAnnouncementsSwitch` con icono de megáfono y ayuda exacta «El aviso
  visual siempre aparece.»; conserva `PATCH /api/preferences`, persistencia y
  rollback con Notice.
- Administración con filas icono + chevron y rutas reales: Agregar negocio y
  Agregar sucursal conservan `desde=/configuracion`; Productos y Categorías
  van a sus rutas. Cerrar sesión usa botón outline `#991B1B` y conserva
  `logoutAction`.
- Mobile: una columna, Más activo, flecha Volver a Inicio junto al logo y
  scroll interno. Tablet/desktop: dos paneles (izquierda Tu comercio, Cuenta,
  Preferencias y Cerrar sesión; derecha Administración) con rail o sidebar.

## Decisiones del PO y desviaciones de la referencia

1. **G01 como base de todas las superficies.** El PO pidió mostrar rail y
   sidebar desde tablet, el header con los selectores de negocio/sucursal y
   la barra inferior en mobile en los formularios de alta; se aplicó el
   patrón G01 en lugar de ocultar la navegación.
2. **Logo único.** El logo dentro de la card se oculta desde `md`; en tablet
   queda en el header y en desktop en el sidebar. En mobile se conserva
   porque no hay otro logo visible.
3. **Listados con acciones de texto.** El PO pidió conservar en desktop el
   mismo estilo de texto de mobile/tablet para Editar, Deshabilitar, Usar y
   Reactivar; no se usaron botones outline/primarios en la tabla. En la fila
   activa se mantiene la barra vertical; en desktop no hay ellipsis.
4. **Ajustes de detalle de listados.** Chips en negrita, `Usar` alineado con
   el nombre, separador vertical real, menú con triángulo apuntando a los
   tres puntos, botones de edición centrados y Guardar/Cancelar alineados con
   el input.
5. **Alta enfocada con CTA condicionado.** El CTA se deshabilita con el
   nombre vacío; label 16/700 y CTA 18/700; placeholder ilustrativo; sin
   campos extra. En tablet/desktop el título y la flecha pasan al header y la
   card queda solo con el formulario.
6. **Sucursales sin subtítulo duplicado.** La lámina dibuja el negocio padre
   bajo «Sucursales»; la cabecera ya lo muestra y la SPEC pide no duplicar
   contexto, por lo que se omitió.
7. **Configuración sin badges duplicados.** La lámina mobile dibuja una
   tarjeta de contexto con badges «En uso/Habilitado»; la app usa la cabecera
   G01 con selectores y sin badges. La flecha Volver a Inicio queda junto al
   logo en mobile; en tablet/desktop no hay flecha.
8. **Cuenta y preferencias con ayudas exactas.** «La cuenta la configura
   CobraVoz y no se puede cambiar desde aquí.» y «El aviso visual siempre
   aparece.». El switch conserva `#107B75`.
9. **Edición de nombre en flujo.** Guardar y Cancelar quedan dentro del
   formulario, debajo del input, alineados con él; no hay enlace suelto.
10. **Densidad y scroll.** Se usan alturas táctiles y tokens del sistema; a
    390×844 Configuración requiere scroll interno y se capturó también en
    alto completo (390×1120/320×1220). Los listados no desbordan.
11. **Logo oficial y datos reales.** No se recreó el wordmark ni se usaron
    «Café Central», «Cuenta demo» o importes inventados.

## Cambios en código compartido

- `app/globals.css`: tokens `status-enabled`, `status-enabled-soft`,
  `status-neutral`, `status-neutral-soft` y `danger-ink`.
- `components/shell/app-nav.tsx`: valores `negocios`, `sucursales`,
  `configuracion` en `NavCurrent`; Más activo en barra/rail y enlace activo
  en sidebar.
- `components/ui/status-badge.tsx`: icono opcional.
- `components/ui/text-field.tsx`: `labelClassName` opcional.
- `components/merchant/admin-context-header.tsx`: `backHref`/`backLabel`
  opcionales.
- `components/merchant/focused-form-frame.tsx`: marco y skeleton para altas.
- `components/merchant/branch-form-messages.ts`: mapeo de errores
  server-safe de sucursal.

## Evidencia y fixture

Evidencia en `evidence/G09/bb7451c/`, organizada por superficie y versión
(`s25-mobile`, `s25-tablet`, `s25-desktop`, `s26-*`, `s27-*`, `s28-*`,
`s29-*`), cada una con `baseline/`, `after/` y `panels/`, más `integrated/`
con 15 PNG del smoke posintegración. Total: 269 archivos (23 MB). Capturas con Chromium (Playwright), DPR 1, zoom 100 %, locale es-MX,
viewports 320×800, 390×844, 768×1024, 1024×768, 1280×800 y 1440×900. El
indicador de desarrollo de Next se ocultó en las capturas; no se alteró la
UI. Los baseline se capturaron en worktrees temporales de la versión
anterior aprobada (puertos 3102 a 3116) y se eliminaron al terminar; el
worktree base `0b96a66` en 3102 también se eliminó al cierre. Después se usó
Next dev del código evaluado en el puerto 3101.

Fixture local: usuario demo `demo@cobravoz.local` con «Comercio de prueba»
activo (sucursal Principal activa, Norte habilitada) y «Negocio QA»
deshabilitado; sin modificar el demo. Tenants sintéticos locales:

- `g09-multi-0b078c@cobravoz.local`: G09 Alfa activo con sucursales
  Principal (activa), Norte (habilitada) y Sur (deshabilitada); G09 Beta
  habilitado no activo; G09 Gamma deshabilitado.
- `g09-single-0b078c@cobravoz.local`: G09 Único con una sucursal Principal.
- `g09-alta-3e7212@cobravoz.local`: G09 Alta Base y G09 Alta Nueva (activo);
  este último con sucursales Principal y Sucursal G09 Nueva.

Los datos sintéticos permanecen en la base local; no eliminarlos sin
confirmación. No se usaron pagos reales, proveedores ni webhooks.

Estados no capturados: el vacío de `/negocios` no es alcanzable con sesión
válida; carga y error de listados están implementados con `Skeleton` y
`Notice` + reintento, pero no se capturaron con fallo de BD; el error de
preferencia se simuló abortando `PATCH /api/preferences`; el nombre y la
preferencia se restauraron tras cada prueba.

## Verificaciones del autor (corte `bb7451c`)

| Verificación | Resultado |
| --- | --- |
| `shasum -a 256 -c MANIFEST_SHA256.txt` (paquete congelado) | PASS, 0 fallos |
| `npm run typecheck` | PASS |
| `npm test` | PASS, 57 archivos / 505 pruebas |
| ESLint de archivos tocados | PASS |
| `prettier --check` de archivos tocados | PASS |
| `npm run build` | PASS |
| `npm run check:bundle` | PASS |
| `npm run lint` global | FAIL conocido en `components/landing/reveal.tsx:29` (preexistente, igual que `main`) |

Runtime Playwright por versión (mobile, tablet, desktop): listados con multi,
demo y única entidad; menús, edición, confirmación, foco, nombre largo,
reactivación y deshabilitado; cambio de contexto con `desde=/mostrador` y
retorno; deshabilitar la activa con elección de alternativa en servidor;
última entidad protegida; altas con validación, duplicado y alta real;
Configuración con edición/validación/renombrado, preferencia con persistencia
y rollback, Volver a Inicio, logout y bloqueo de rutas privadas; sin overflow
horizontal en 320/390/768/1024/1280/1440. Regresiones mobile/tablet de
versiones aprobadas comprobadas por diferencia de píxeles (0 bytes) tras
cambios de otras versiones.

Sin pruebas E2E con limpieza de tenants, sin pagos reales y sin proveedor.

## Matriz de aceptación

`ACCEPTANCE_TEST_MATRIX.csv`: los 9 criterios propios de G09 (VIS-040 a
VIS-046, FUNC-G09-01 y FUNC-G09-02) pasan de `NOT_STARTED` a
`READY_FOR_REVIEW`. Ninguno se firma como `PASS`: falta el veredicto
independiente. `HR-07`, `F06` y `F07` quedan `BLOCKED` con motivo (dependen
de G08, G04/G05/G07/G08 y G10, respectivamente). La columna
`evidencia_integrada` referencia el smoke posintegración en
`evidence/G09/bb7451c/integrated/`.

## Bloqueos y pendientes

1. **Validación independiente**: falta revisión visual/QA independiente
   distinta del autor y del PO que aprobó la composición.
2. **HR-07 (BLOCKED)**: la parte G09 (habilitado distinto de en uso, ámbito y
   contexto) está cubierta; falta G08 Ventas para el flujo integrado.
3. **F06 (BLOCKED)**: G09 y G01 cubren contexto/permiso, último habilitado y
   cuenta de solo lectura; faltan G04, G05, G07 y G08.
4. **F07 (BLOCKED)**: G10 Offline no iniciado; G09 conserva logout,
   preferencias y bloqueo de rutas privadas verificado en local.
5. **AUD-001** sigue abierto como deuda transversal; no se cambió ningún
   monto ni adaptador.
6. Integración a `main` y publicación en `origin/main` realizadas; QA
   funcional detallada y F10 siguen pendientes.
7. El paquete congelado no se editó; `docs/integraciones/` no forma parte de
   este cambio.
