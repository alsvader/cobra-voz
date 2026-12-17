# G01 - Implementación F09 y revisión de Inicio

**Estado vigente (16 diciembre 2026): G01 aprobado visualmente por el PO
en móvil, tablet y desktop.** El PO revisó manualmente la app real a lo largo
de las iteraciones, como revisor distinto del autor, y autorizó el commit,
merge a `main` y push. El cierre técnico de código es `b8e1c1b`. La
aprobación cubre la composición de Inicio, no
certifica pagos reales ni el resto de G02–G10. El resumen del programa está
en `F09_ESTADO.md`.
El primer SHA integrado y publicado en `main` fue `102a868`. Smoke test
del código integrado en 390, 1024 y 1440 CSS px: Inicio carga, resumen de
40 px, navegación visible y selectores sin marcos, sin overflow. No sustituye
la validación funcional posintegración ni F10.

La matriz detallada aún registra 15 criterios G01 `READY_FOR_REVIEW` y
`FUNC-G01-02` `BLOCKED` (interacción real de voz); no se convierte a `PASS`
sin su evidencia. AUD-001 sigue abierto para G02/integración y falta una
comparativa *antes* poblada del mismo fixture. El PO aprobó la pantalla
conociendo estas limitaciones; no se afirma cierre de QA funcional ni F10.
No se incluyen las capturas temporales de las últimas correcciones.
En el corte de integración: manifiesto SHA-256 del handoff PASS, build y
typecheck PASS, 52 archivos / 446 tests PASS, lint de archivos G01 y formato
PASS. `npm run lint` global continúa FAIL por
`components/landing/reveal.tsx:29` (`react-hooks/set-state-in-effect`),
idéntico al estado de `main`; no se cambió la landing.

## Registro histórico de la primera entrega (16 diciembre)

Los estados pendientes de los apartados siguientes reflejan el momento de
cada iteración; prevalece el estado vigente indicado arriba.

**Estado en ese corte: READY_FOR_REVIEW, NO aprobado.** Autor: agente principal. Revisor:
pendiente de asignacion humana independiente. PO: checkpoint pendiente. Rama:
`redesign/f09-g01-pilot`, base `59a60bf34aa969a182d2561e20bc78eaad1ae971`;
worktree sin commit. Servidor Next dev `localhost:3101` con ese worktree.
Chromium headless, DPR 1, zoom 100%, es-MX, 16 diciembre 2026.

## Contrato entregado

- `AppShell` conserva `focused` y extiende `workspace` con `workspaceHeader`
  opcional. Inicio pasa contexto y logo al header transversal mobile/tablet;
  desktop conserva titulo y selectores en el espacio principal.
- Nav inferior hasta 767 CSS px, rail de 768 a 1279, sidebar de 1280 en
  adelante (240 CSS px); un activo visible. Cobrar sigue siendo un dialogo
  de eleccion (voz/manual/Mostrador), sin emitir pagos.
- Inicio ordena mobile como resumen, cobro, operacion, actividad; tablet y
  desktop tienen dos columnas con paneles blancos y resumen financiero
  dominante. Selector de negocio/sucursal mantiene rutas reales sin truncar
  nombres; a 320 se apilan. Icono de Caja compartido con el trazo de Lucide.
- `ReceivedToday` conserva suma conciliada y conteo existentes; la actividad
  rotula el monto comercial por fila, distinto de recibido agregado. Mostrador
  rotula importe recibido. Sin cambiar consultas, cobros, proveedor o landing.

## Evidencia y verificaciones del autor

| Referencia congelada | Capturas de app real y observacion |
|---|---|
| `INICIO_MOBILE.png` a308904a | `evidence/G01/59a60bf/after/{320,390}-inicio-{empty,populated}-after.png` y `-scroll-after.png`; resumen antes de cobro, contexto visible, 320 CTA bajo importe, 390 CTA lateral. |
| `INICIO_TABLET.png` 6e4c7b1b | `evidence/G01/59a60bf/after/{768,1024}-inicio-{empty,populated}-after.png`; rail hasta 1024, header y dos paneles. |
| `INICIO_DESKTOP.png` 70593b92 | `evidence/G01/59a60bf/after/1440-inicio-{empty,populated}-after.png`; sidebar, columnas y CTA debajo del importe. |

Antes con MISMO fixture demo (total recibido cero, actividad historica 5):
`evidence/G01/59a60bf/baseline/{320,390,768,1024,1440}-inicio-empty-before.png`.
Despues comparables:
`evidence/G01/59a60bf/after/{320,390,768,1024,1440}-inicio-zero-received-after.png`.
El sufijo `empty` del baseline no significa actividad vacia. Los estados
verdaderamente vacio y poblado se capturaron despues con tenants sinteticos
locales, mediante `g01-local-fixtures.ts`; **no hay antes poblado del mismo
fixture**. Nombres e importes son exclusivamente sinteticos. No se ha
comparado un PNG historico como si fuera UI implementada.

CSS computado en demo: canvas `rgb(246,248,245)`, resumen
`rgb(33,77,75)`, radio 16px, fuente DM Sans. Resumen en 1024:
`x568 y92 w432 h224`; panel Cobros `x120 y92 w432 h220`. En 1440:
resumen `x852 y84 w556 h224`, Cobros `x272 y84 w556 h220`. A
320/390/768/1024/1440: scrollWidth igual viewport, nav visible
bottom/bottom/rail/rail/sidebar y exactamente un `aria-current=page`
en el nav visible. Dialogo Cobrar ofrece tres enlaces reales y cierra con
Escape. Voz con permiso denegado simulado muestra aviso y deja manual
disponible; grabacion/transcripcion real no se ejecuto.

Comandos: `shasum -a 256 -c MANIFEST_SHA256.txt` PASS;
`npm run typecheck` PASS; `npm run build` PASS; `npm test` PASS
(52 archivos, 444 tests); ESLint dirigido a archivos tocados PASS;
`npm run check` FAIL en `components/landing/reveal.tsx:29`
(`react-hooks/set-state-in-effect`, preexistente, fuera de alcance y landing
intacta); `git diff --check` PASS. No E2E con limpieza de tenants ni
transacciones reales. `ACCEPTANCE_TEST_MATRIX.csv` conserva los criterios
sin marcar PASS: el revisor debe firmarlos.

## Bloqueos de aprobacion

1. Revisor independiente distinto del autor debe abrir las tres referencias
   y capturas reales, reproducir UI/DOM, verificar cada G01-001..008,
   VIS-001..003 y FUNC-G01-01..05, foco, voz y contexto; marcar
   PASS/FAIL/BLOCKED en matriz. El autor no puede autoaprobarse.
2. Comparativa *antes* poblada con fixture equivalente no existe: la matriz
   indica explicitamente su ausencia. No declarar gate completo sin criterio
   independiente o decision del PO sobre evidencia equivalente.
3. AUD-001 (importes comercial/solicitado/recibido) sigue P0 abierto para
   rutas G02/G08 e integracion. No se prueba proveedor real. Locales
   sinteticos creados para QA permanecen en DB/Auth local (incluido uno
   intermedio de intento fallido); **no eliminarlos sin confirmacion**.

No hay VISUAL_QA_PASSED, READY_TO_INTEGRATE ni grupos dependientes iniciados.
No push, merge, despliegue, reset ni cambios de pagos.

## Revisión móvil tras observación del PO (16 diciembre)

Se abrió `INICIO_MOBILE.png` a tamaño completo y se contrastó con la captura
real poblada a 390 CSS px y su estado con scroll. La primera entrega tenía
contexto en dos botones altos, actividad en tarjetas separadas, navegación
rectangular y demasiado espacio vertical antes de los movimientos. Se redujo
el header sin truncar el negocio, se mantuvieron dos enlaces independientes,
se agruparon los movimientos en una superficie con separadores, se dio más
peso a iconos/atajos y se recuperó el contorno/indicador de la barra inferior.
El CTA mobile de ventas ya no lleva la flecha decorativa del desktop.

Capturas nuevas y scrolled de ambos estados, cinco anchuras:
`evidence/G01/59a60bf/mobile-revision/`. A 390, la actividad comienza aún
debajo de la mitad de la pantalla y la lista completa requiere scroll:
el raster ilustrativo muestra tres filas completas, pero el SPEC permite
desplazamiento y los controles no deben perder su altura táctil. Se conserva
la instrucción visible «Mantén pulsado mientras hablas» (comportamiento real),
el logo oficial y los datos/estados del servidor; ninguno aparece así en la
ilustración. Los nombres específicos «Venta en Caja» / «Cobro CoDi» no se
infieren desde el DTO actual de Inicio: dice «Cobro» salvo que la fuente
identifique explícitamente «QR de mostrador». No inventar origen por raster.
Esta revisión NO reemplaza el control independiente pendiente.

## Ajuste puntual de cabecera y resumen (observación posterior del PO)

En mobile el comercio es un enlace independiente en tipografía 18px/700, sin
chevron decorativo que choque con la sucursal; esta queda alineada a la
derecha, sin borde, con texto 16px/400 y su chevron visible. En tablet/desktop
ambos selectores conservan su presentación con borde y 44px de alto. La
tarjeta financiera usa título 16px/700, contador 16px y CTA 16px/700. A
390 CSS px, el centro vertical del botón y el de la tarjeta coincide
(`y=209px` en el fixture demo). A 320 el CTA se apila bajo el importe según
el SPEC y se mantienen los nombres completos.

Capturas comparables con el demo anterior (cero recibido y movimientos
históricos), sin datos alterados:
`evidence/G01/59a60bf/mobile-revision/{320,390}-context-financial-after.png`.
El estado sigue READY_FOR_REVIEW; no se han actualizado aprobaciones.

## Enlaces fuera de composición (observación del PO)

`Todo el negocio` no es un CTA de cobro: alterna el ámbito de resumen recibido
y movimientos cuando hay varias sucursales. Se conserva en Inicio porque
retirarlo ocultaría el ámbito del total. Ahora pertenece a una fila blanca
rotulada «Ámbito: [sucursal]» o «Ámbito: Todo el negocio» justo bajo la tarjeta
financiera; solo aparece con dos o más sucursales habilitadas. No se tocó el
agregado ni el enlace de ámbito de Ventas.

`Ver cobros sin confirmar anteriores` es recuperación de una incertidumbre
real, no dinero recibido ni actividad pagada. Se sitúa como acceso de estado
en Movimientos recientes, antes de la lista, en vez de debajo del total.
El aviso de sin confirmar de hoy se ubica en la misma sección; cuando hay
ambos casos el aviso de hoy lleva al mismo filtro que incluye los antiguos.
Como la detección es por negocio, con varias sucursales el enlace abre Ventas
con `estado=qr_uncertain&alcance=negocio` para que el filtro de la sucursal
activa no esconda los registros que motivaron el aviso. Con una sucursal se
conserva la URL original.

Evidencia runtime del ámbito a 320 y 390 y vuelta al ámbito de sucursal:
`evidence/G01/59a60bf/mobile-revision/{320,390}-scope-integrated-after.png`
y `390-business-scope-after.png`. Se verificó responsive a 320, 390, 768 y
1440 sin desbordamiento, y las URLs de ambos avisos con tests de componentes.
Para el estado de incertidumbre antigua se creó otro tenant ficticio solo en
Supabase local con dos pagos conciliados y un cobro `qr_uncertain` fechado dos
días antes. Capturas reales: `390-inicio-older-unconfirmed-scroll-after.png`,
`320-inicio-older-unconfirmed-scroll-after.png` y
`1440-inicio-older-unconfirmed-after.png` en `mobile-revision/`. Esta nueva
fixture local permanece sin borrar; no se usó proveedor ni pago real.
No hay aprobación visual independiente.

## Escala tipográfica G01 (observación del PO)

La comparación con las tres láminas mostró una jerarquía demasiado débil en
acciones, títulos de panel y filas. Se elevó Cobrar por voz y Cobro manual de
16/600 a 18/700 en móvil y 20/700 desde tablet; los títulos Cobros, Operación
y Movimientos recientes de 18/600 a 20/700 (24/700 en escritorio). Los
atajos usan 16/700 a 320 px y 18/700 a partir de 360 px, con adaptación
vertical a 768 px para que «Mostrador» no desborde su celda. Los movimientos
de Inicio muestran título e importe a 18/700, sin truncar el título.
El título financiero se mantiene 16/700 en compacto para evitar partir
«Cobros recibidos hoy» junto al CTA, pero sube a 20/700 en tablet/escritorio.
Metadatos y valores reales no se alteraron. El rail pasa de 12 a 14 px;
la sidebar global mantiene su densidad para no esconder destinos.

Se comprobó la app real con el demo local (vacío recibido e historial
histórico) a 320×800, 390×844, 768×1024, 1024×768 y 1440×900, con scroll.
No hubo desbordamiento horizontal ni invasión del texto de atajos en los
cinco anchos; 320 apila el CTA financiero y permite scroll. Las diez PNG de
esta iteración se revisaron localmente y se retiraron por petición del PO:
no están en el repositorio ni en el workspace. Antes del veredicto visual
independiente hay que recapturar el estado con un fixture reproducible; esta
verificación de autor no sustituye esa evidencia ni una comparativa poblada.
`npm test`: 52 archivos / 446 tests PASS. `npm run build`, typecheck,
ESLint focalizado, Prettier y `git diff --check`: PASS.

## Ajuste de logo en cabecera (observación del PO)

Se mantiene el SVG oficial. Solo en la cabecera de Inicio el alto pasó de
32 a 40 px en móvil y de 36 a 44 px en tablet; el logo de la sidebar no se
modificó. Comprobación en runtime: ancho del logo 135 px en 320/390, 149 px
en 768/1024, sin scroll horizontal y con selector de sucursal disponible.
No se generaron ni añadieron capturas a esta iteración.

## Jerarquía de Movimientos recientes (observación del PO)

Comparadas las tres láminas, la lista ya era una sola tarjeta pero el estado,
el importe y los datos de la derecha no tenían suficiente jerarquía:

| Elemento | Antes | Ahora |
| --- | --- | --- |
| Estado | 14/600 e icono 16 px | 16/700 desde 360 px, 18/700 en escritorio; icono 20 px |
| Importe | 18/700 | 20/700 desde 360 px, 24/700 en escritorio |
| Fecha / tipo | 14/400 y 12/400 | 14/500 y 14/500 desde 360 px; fecha 16/500 en escritorio |

Se conserva 14/700 para estado y 18/700 para importe a 320 px, con metadatos
de tipo a 12/500, para permitir reflow. En escritorio el importe aparece
arriba como en la referencia; en móvil/tablet se mantiene la fecha arriba.
«Importe comercial» y «Importe recibido» permanecen explícitos porque el
raster es ilustrativo y no debe confundir un cobro pendiente con dinero
recibido. La variante del historial completo de Ventas no cambió.

Comprobado en runtime con demo a 320, 390, 768, 1024 y 1440 px: sin scroll
horizontal ni colisiones entre estado e importe, incluso con etiquetas
largas y un importe extenso simulados solo en el DOM. En tablet estrecha una
etiqueta larga puede aumentar la altura de su fila para conservar la lectura.
Las capturas temporales de esta comprobación se eliminaron; no se añaden
imágenes al repositorio. G01 sigue sin revisión visual independiente.

## Revisión tablet G01 (observación del PO)

Se contrastó `/inicio` a 1024×768 con `INICIO_TABLET.png` y se comprobó
768×1024 como adaptación portrait. La lámina ilustra tres operaciones
ficticias; el demo muestra sus movimientos reales, el ámbito financiero
y el acceso al historial completo cuando corresponde.

| Sección | Diferencia detectada | Ajuste y criterio |
| --- | --- | --- |
| Cabecera | Negocio y sucursal tenían cajas; el negocio mostraba chevron. El logo aparecía sobre el rail. | Ambos siguen siendo enlaces independientes sin marco en tablet, separados por una línea antes de la sucursal. Foco visible y blancos táctiles de al menos 44 px. A 1024 el logo oficial se alinea con el panel izquierdo. |
| Rail y paneles | Rail estrecho sin indicador lateral y dos columnas iguales, con menos espacio superior. | A 1024 el rail mide 96 px, recupera el indicador activo y se alinea con el inicio de paneles; los paneles pasan a proporción 5:6. A 768 se conserva la cuadrícula compacta. |
| Cobros | CTA y manual más compactos que la referencia. | Título de 24 px, voz de 64 px de alto y manual de 56 px a 1024, con mayor separación; no cambia la captura ni el flujo de revisión. |
| Resumen | Importe y card pequeños para landscape. | Importe de 40 px, tarjeta de al menos 240 px y acción de Ventas a todo el ancho. Se conserva el ámbito explícito bajo la tarjeta y el agregado conciliado real. |
| Operación | Atajos bajos y títulos pequeños. | A 1024, atajos de al menos 96 px, texto de 18 px y título de 24 px. En portrait los iconos pueden quedar sobre la etiqueta para que quepan. |
| Movimientos | Filas con solo divisores, sin tarjetas separadas. | A 1024 cada fila tiene borde y separación dentro del panel; a 768 se mantienen divisores por falta de ancho, y desde escritorio vuelve la lista compacta. Estados y tipos de importe conservan sus etiquetas reales. |

Verificación en build de producción: 320/390 siguen con una sola lista móvil
y navegación inferior; 768/1024 con rail; 1440 conserva sidebar y los
selectores independientes. No se detectó scroll horizontal ni invasión de controles con
nombres largos de negocio/sucursal simulados en el DOM. No se versionaron
PNG de esta iteración; las capturas temporales se retiraron tras la
comparación. La revisión visual independiente de G01 sigue pendiente.

Los dos selectores conservan destinos independientes reales y foco de 2 px.
El preview `localhost:3101` sirve esta build de producción para que los
bordes de filas de 1024 px coincidan con la verificación: el dev server no
generaba esas nuevas clases responsive en su CSS. El preview no tiene
recarga en caliente; después de otra edición requiere rebuild.

## Revisión desktop G01 (observación del PO)

Se comparó la build real de `/inicio` a 1440×900 con `INICIO_DESKTOP.png`.
La lámina usa montos, métodos y tres movimientos ilustrativos; en el
runtime se mantienen importes, estados y orden cronológico del servidor.

| Sección | Diferencia detectada | Ajuste y criterio |
| --- | --- | --- |
| Sidebar | Logo pequeño, etiquetas débiles y falta de indicador lateral. | Solo en Inicio desktop el logo oficial mide 48 px de alto, los destinos 16 px, las categorías 14 px y la selección tiene línea lateral. El ancho sigue en 240 px, dentro de la SPEC; con 1280×800 el menú puede desplazarse sin perder Configuración. |
| Encabezado | La jerarquía de Inicio y selectores era más pequeña. | Título de 30 px; selectores independientes a 18 px, sin marcos, con línea divisoria antes de la sucursal. A petición del PO se usa el mismo formato que en tablet, aunque el raster desktop los dibuje enmarcados. |
| Cobros | Panel colocado demasiado arriba y demasiado corto: CTA y manual eran compactos. | Panel empieza a la altura de la referencia y usa 336 px mínimos para distribuir título, CTA de 80 px y manual de 64 px sin convertir el raster ilustrativo en tamaño literal. El botón de voz mantiene la captura/revisión y el manual su ruta. |
| Operación | Panel y atajos demasiado arriba y bajos. | Mayor separación entre paneles, cuatro atajos de al menos 112 px con iconos de 32 px y título de 30 px; mismos destinos reales. |
| Resumen | La superficie de 288 px dejaba un hueco excesivo entre el conteo y «Ver ventas». | Se reduce a un mínimo de 240 px y se mantiene la acción de 56 px. Se conserva la escala de importe de 40 px del sistema aprobado, el agregado conciliado y la fila de ámbito contextual bajo la tarjeta. |
| Movimientos | Lista compacta respecto a la lámina y tres filas ilustrativas. | Título de 30 px y filas de lectura algo más altas, manteniendo divisores en desktop, estado/importe y etiquetas de importe comercial o recibido. No se inventan orígenes ni pagos. |

Verificación en build: sin overflow a 320, 390, 768, 1024, 1280, 1440 y
1920 px, incluidos nombres largos y un importe grande simulados solo en el
DOM; sidebar desplazable en 1280×800. Las capturas temporales usadas para
la comparación se eliminaron: no se añaden imágenes al commit. El preview
en `localhost:3101` sirve la build de producción; después de nuevos
cambios necesita rebuild. Al cierre de esta iteración todavía faltaba la
aprobación, que el PO otorgó posteriormente.

Después de la revisión del PO se mantuvo la superficie desktop de 240 px,
pero se repartió el contenido en dos zonas: importe y conteo a la izquierda,
«Ver ventas» a la derecha, centrados verticalmente. Así se ocupa el ancho
sin inventar una segunda métrica ni cambiar el flujo de ventas; tablet y
móvil conservan su distribución anterior. Los importes excepcionalmente
largos pueden partirse dentro del resumen, sin invadir la acción.

Se restauró `text-amount` (40/48 px) para el total de «Cobros recibidos
hoy» en móvil, tablet y desktop: antes se usaba `text-amount-sm` (32/40 px)
por debajo de 1024 px. El importe puede ocupar más alto o partirse con cifras
largas; nunca se recorta ni se reduce silenciosamente.
En 390 px se estrechó solo la separación horizontal entre importe y enlace
para que un total como `$1,250.00` no deje un dígito huérfano; a partir de
tablet se conserva la separación anterior.
