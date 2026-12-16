# Auditoría de fidelidad de implementación G01–G07

**16 de diciembre de 2026 · Dictamen para revisión de Product Owner y preparación de Fase 08**

**Los siete grupos quedan NO CONFORMES para cierre de fidelidad.** Se inspeccionaron 20 láminas aprobadas y 73 capturas históricas de implementación. En 24 de 33 regiones se comparó visualmente la estructura disponible. Nueve regiones tienen comparación parcial, 15 no son conformes y nueve quedan sin verificar. La matriz registra **43 desviaciones: 0 P0 confirmados, 38 P1 y 5 P2**. El conteo de desviaciones incluye cinco verificadas por código sin captura del estado específico. Los faltantes de cobertura se contabilizan aparte y bloquean el QA de su estado.

Las diferencias más transversales son el cambio prematuro de rail a sidebar en tablet horizontal y la falta de una cabecera de contexto común. También hay diferencias de estructura propias de cada módulo. Caja presenta el catálogo amplio como lista y no implementa la revisión móvil como vista propia. Menú público y vista previa solapan texto con controles a 1024 px. Comandas conserva las etapas, pero la última queda cortada y sin señal visible a ese ancho. Las capturas de confirmación vacía, Caja vacía o Comandas vacías permiten verificar estructura y ausencia de ciertos elementos. La aprobación de sus estados poblados requiere evidencia adicional.

[Comparativas e inventario](INVENTARIO_EVIDENCIAS.md) · [Matriz de hallazgos](MATRIZ_DESVIACIONES.csv) · [Plan y gates](PLAN_RECUPERACION_Y_GATES.md) · [Verificación y límites](RESULTADOS_VERIFICACION.md)

## Corte y autoridad

| Elemento | Resultado |
|---|---|
| Checkout auditado | `main` · `3bb5fddf087ea14457c3f08180bed33984ada3e0` |
| Estado inicial | Limpio, `main…origin/main [ahead 15]`. La rama local `redesign/g01-g07` apunta también a HEAD. |
| Inicio de tanda y baseline | `origin/main` en `55444a3edf240f27dd47616651f346dfff7c1263`. El baseline de Fase 02 declara `dbfb0a227159cff0c3c527b8e384ac4d7eecec23`; el commit intermedio actualiza documentación. |
| Última entrega y último cambio UI | `3bb5fdd` aporta gate, capturas y ajuste a E2E de Ventas. `b9ab813d4a9471bc16a652298f788cd4415ea6c7` es el último cambio UI y el SHA declarado para el gate. Entre ambos solo cambia `e2e/sales.spec.ts` fuera de documentación. |
| Autoridad | Contratos y decisiones del PO; SPEC y sistema aprobados; composición de PNG congelados; conceptos, prompts y baseline como contexto. Se revisaron plan F00 v1.0, plan operativo, decisiones, fuentes funcionales PRD/UX, guía, SPEC, prompts, pruebas y artefactos anteriores. |
| Integridad | 177 entradas válidas en el manifiesto del handoff, incluidas las 20 láminas normativas. Los hashes prueban identidad de archivo. La procedencia de ejecución se sostiene en documentos y scripts registrados, sin prueba de identidad del proceso del navegador. |

La secuencia de Git distingue base `6aafd86`, semántica de importes `0313797`, cambios operativos G03/G05 `d434a5c`, catálogo `a038294` y `fc0159f`, publicación `9985df9`, pago/orden `9859a4f`, Caja `8e1c4bc`, Comandas `346407d`, y menú/revisión `9dc206d` y `b9ab813`. Hay además commits de pruebas entre esos cambios. G08–G10 y la Landing congelada quedan fuera del dictamen. El diff de `app/(landing)`, `marketing` y `public/brand` entre partida y HEAD no registra cambios.

## Método y denominador

Se abrieron visualmente todas las láminas y capturas pertinentes de `implementacion`, más 63 imágenes de la línea base vinculadas a G01–G07. Se cotejaron composición, orden, uso de superficies, escalas relativas, densidad, iconos, bordes, controles, formato de moneda, contexto, estados y navegación a los anchos observados. Los paneles conservan proporción y el viewport completo del screenshot. Las imágenes con varias pantallas se recortaron en regiones y se conservan completas en originales. Los detalles son copias anotadas. Un panel sin captura deja explícito el vacío de evidencia. El espacio vacío de una toma se evaluó considerando el fixture y su altura de viewport.

Se cuentan pantallas distinguibles, no archivos, tamaños ni elementos de UI. En la lámina de seguimiento se cuentan solo los dos estados de la derecha según el handoff. Una región cuenta como comparada cuando hay evidencia suficiente para inspeccionar la estructura, incluso si su versión poblada o una interacción queda pendiente. Para G01 se incluyen la cabecera y la navegación dentro de cada pantalla. Para G02 la única comparación posible es la estructura de captura manual vacía frente al estado poblado por voz. La falta de frase en ese screenshot no es un defecto. Las comparaciones de tablet 768 vertical y 1024 horizontal documentan dos geometrías diferentes. Las láminas anchas usadas como apoyo para reflow no imponen una cuadrícula fuera del dispositivo especificado.

| Grupo | Comparadas / objetivo | Regiones sin verificar | Dictamen |
|---|---:|---:|---|
| G01 Inicio/AppShell | 3/3 | 0 | NO CONFORME |
| G02 Cobros | 1/7 | 6 | NO CONFORME |
| G03 Mostrador | 3/3 | 0 | NO CONFORME |
| G04 Caja | 3/4 | 1 | NO CONFORME |
| G05 Productos | 8/8 | 0 | NO CONFORME |
| G06 Menú público | 3/5 | 2 | NO CONFORME |
| G07 Comandas | 3/3 | 0 | NO CONFORME |
| **Total** | **24/33** | **9** | **QA bloqueado** |

La calificación CONFORME exige evidencia de la región completa. Hay coincidencias locales que se enumeran abajo. La matriz contiene divergencias accionables y su severidad. El [inventario](INVENTARIO_EVIDENCIAS.md) asigna calificación a cada región y enlaza los paneles. Se preservó el alcance de lo visible: estado vacío, contenido inferior al viewport, zoom, hardware, DPR efectivo, contraste perceptual y navegación por teclado no se deducen de una imagen.

## Hallazgos por superficie

### G01 · S04–05 · Inicio, navegación y voz

- **Móvil, PARCIAL.** El resumen financiero va primero, seguido de voz, manual, operación e historial. Se conservan la barra inferior y los accesos esperados. La tarjeta crece al poner Ver ventas en otra fila y a 320 la cabecera corta el nombre del comercio. La hoja de Cobrar a 390 abre opciones de voz, manual y Mostrador. La interacción de micrófono, el estado indisponible del corte auditado, el cambio de contexto y el historial poblado quedan pendientes.
- **Tablet, NO CONFORME.** 768 usa rail y 1024 ya usa sidebar. La referencia horizontal pide rail compacto. Los botones de cobro y operación quedan sobre el canvas y el CTA del resumen se agrupa hacia la derecha en la toma de 768, en lugar de respetar la composición y alineación de la tarjeta aprobada.
- **Desktop, PARCIAL.** Sidebar agrupada, dos zonas y resumen a la derecha coinciden. Los paneles blancos que agrupan Cobros/Operación desaparecen. El resumen resulta más bajo y horizontal. La falta de movimientos es propia del fixture, así que no se certifican filas, estado pendiente ni jerarquía de cifras reales. Se conserva el logo oficial aunque el raster dibuje un wordmark diferente.

### G02 · S06–09, S30–31 · Captura, revisión, espera, resultado y retornos

- **Captura/confirmación, PARCIAL.** Se conserva ancho enfocado, retroceso, radios circulares, campo de referencia y CTA deshabilitado mientras falta importe. El estado vacío se capturó en los cinco tamaños. Faltan marca y contexto en cabecera, y AmountDisplay es blanco por diseño de componente incluso con valor. La línea de monto solicitado se renderiza como párrafo y no ocupa el bloque visual propio de la referencia. La vista vacía a 390 solo muestra el inicio del CTA al pie. A 320 se permite que los radios se envuelvan.
- **Excepciones válidas y alcance estático.** Referencia numérica hasta siete dígitos en `amount-confirmation.tsx:224–236`, frente a la referencia alfanumérica ilustrativa. El mismo archivo condiciona Notificación a un teléfono válido y conserva QR como variante sin ese campo. Voz, piloto lleno, validación de teléfono, Enlace y teclado quedan sin ejecución auditada.
- **Seis regiones NO VERIFICADAS.** Espera, confirmado, interrupción de consulta, expirado y ambos retornos. El código distingue solicitud del proveedor, importe comercial y recibido por conciliación. El cierre usa diálogo y no instruye una cancelación bancaria. El retorno enviado se describe como solicitud y el cancelado permite reabrir un enlace vigente. La expiración no ofrece consultar desde esa vista y el éxito monta un aviso genérico con los importes en el bloque inferior. Faltan también QR/PN/enlace en estado emitido, carga, offline, conciliación tardía y cierre en el corte auditado. El baseline muestra parte de estos escenarios en otro SHA. AUD-001 sigue sujeto a una prueba integrada con importes diferenciados.

### G03 · S10 · Mostrador

- **Móvil y tablet, NO CONFORMES.** El QR abierto simulado es visible con su aviso legítimo y se preserva el orden QR → información de pagos. Móvil apila QR y pasos y el encabezado pierde la composición de marca/contexto/franja. En tablet horizontal la sidebar amplia desplaza el área operativa.
- **Desktop, PARCIAL.** QR a la izquierda y bloque financiero, audio y recientes a la derecha. Los pasos aparecen como lista numerada pequeña, Imprimir como botón compacto, y el QR corresponde al simulador. Activar sonido es el estado inicial legítimo. El código conserva habilitación mediante gesto, preferencia separada y anuncio por pagos nuevos, con botón deshabilitado al activar. Sin captura poblada en los tres dispositivos ni verificación de sonido, deduplicación, impresión o QR de producción.

### G04 · S11 · Caja

- **Catálogo mobile, tablet y desktop, NO CONFORMES.** Búsqueda, filtros y Caja activo están presentes. En ancho se mantienen dos zonas, pero catálogo se queda en lista en lugar del grid aprobado, falta cabecera de contexto y el total pierde superficie financiera. La ausencia de fotos aquí no explica el cambio de cuadrícula ni de controles. El estado vacío justifica Cobrar deshabilitado.
- **Venta mobile, NO VERIFICADA.** La toma es de venta vacía. El código coloca Ver venta dentro del mismo panel con enlace de ancla y deja los controles de cantidad en catálogo. La referencia pide una vista propia con retorno, cantidades en la revisión y barra sobre navegación. El código conserva importes unitario y subtotal, confirmación de cancelación y emisión directa a checkout con identificador idempotente; se cotejó la ruta de código. Falta ejecutar carrito poblado, edición, cancelar/seguir, cambio de sucursal y QR simulado sin selección extra. El borde rojo de cancelación se justifica por el SPEC frente a los rasters.

### G05 · S12–18 · Operación de catálogo

- **S12.** Listado amplio PARCIAL. Se ven productos, categorías, base y sucursales, pero la barra se fragmenta. Listado móvil NO CONFORME por CTA lateral y accesos de gestión antes de búsqueda/filtros, fuera de la secuencia aprobada.
- **S13 NO CONFORME.** Las tres categorías quedan como formularios expandidos. El alta cae debajo del primer viewport en 390. El renombrado se conserva y debe seguir disponible con composición más compacta.
- **S14 PARCIAL.** Campos y CTA existen. La descripción usa campo de una línea. Se respeta MXN fijo, aunque la lámina represente selector y datos ingresados.
- **S15–16.** Ficha NO CONFORME. Dos columnas a ancho amplio con datos y oferta, pero foto/guardados/oferta/stock no conforman las superficies jerárquicas de la lámina. El inventario separado como vista de Productos queda PARCIAL. Los datos del fixture muestran 48, 12, sin control y 0 agotado; a 320 se cortan nombres, y en ancho no se muestra el contexto completo. Falta verificar ajuste, historial, asignación y cambios entre dos sucursales.
- **S17–18 NO CONFORMES.** Se preservan un enlace, estado de publicación real y vista previa no transaccional. Gestión dispersa enlace/configuración/sucursales sobre canvas. La vista previa reutiliza el menú con una rejilla que solapa controles en 1024. La separación de ruta de vista previa se respeta como contrato. No se exige montar la captura ilustrada como un panel de gestión. Falta comprobar pausa/publicar y vista con checkout desactivado desde dos contextos.

### G06 · S19–21 · Compra y seguimiento

- **S19 NO CONFORME en móvil y amplio.** Se mantiene el nombre del comercio, las categorías y los controles +/- y hay dos columnas de catálogo/pedido en ancho. El contexto es texto plano en el fixture de una sucursal, falta la composición de paneles y en 1024 invaden el título los controles. El crédito Powered by CobraVoz es visible en revisión y ancho amplio, pero su contenedor se oculta mientras se navega el catálogo compacto. El fallback neutro de foto, conteo cuando hay unidades y Agotado son comportamientos legítimos. El selector de varias sucursales no está demostrado.
- **S20 PARCIAL en móvil.** La revisión de una unidad demuestra navegación Ver pedido/Volver al menú, precio unitario, subtotal, total, WhatsApp y Powered by CobraVoz. Falta la agrupación visual del importe y checkout. Se halló validación de WhatsApp y envío por enlace en código. No se ejecutó una orden activa, piloto ni errores en el corte auditado. No se observaron QR o login como acciones de comprador en estos screenshots.
- **S21 NO VERIFICADO**, tanto pendiente como confirmado. La fuente mantiene estados de pago y preparación separados. El estado de pago es un párrafo y las etapas una lista, con menor diferenciación visual que la lámina. Se necesitan estados reales del simulador con seguimiento por token, total, recibido, transiciones y enlace de regreso. La sección izquierda de la lámina de seguimiento no añade otro criterio normativo.

### G07 · S22 · Comandas

- **Desktop y tablet NO CONFORMES.** Se ven cuatro etapas en 1440. El contenedor de cada etapa carece de superficie propia y diluye el Kanban. A 1024 se corta la cuarta etapa y no aparece una señal de desplazamiento en la toma. Hay un wrapper con overflow horizontal en código; falta verificar teclado y gesto. El rail de 768 y selector 2×2 son admisibles en portrait. 
- **Móvil PARCIAL.** Las cuatro etiquetas y la navegación contextual Más se ven. Falta la cabecera de negocio/sucursal. Las tarjetas no se ven porque el tablero está vacío. El código muestra pago independiente y un aviso manual de WhatsApp, permitido por SPEC. La tarjeta actual ordena líneas antes del badge de pago y agrupa los CTA de etapa en vertical. Quedan pendientes cards en las cuatro etapas, fallo de mutación, pago en revisión, transición válida y cambio de sucursal.

## Causas y certeza

1. **Confirmada en base compartida.** `components/shell/app-nav.tsx:229,304` cambia directamente de rail a sidebar en `lg`. El margen que pierde una aplicación a 1024 reaparece en los paneles de los grupos operativos. `components/ui/app-shell.tsx:31–46` expone un header opcional, pero Inicio y Mostrador gestionan su cabecera localmente y Caja, Catálogo y Comandas renderizan cabeceras sin contrato de contexto equivalente. Origen principal `6aafd86` y extensiones `d434a5c`, `a038294`, `8e1c4bc` y `346407d`.
2. **Confirmada en módulos.** Los tokens base coinciden por fuente, pero faltan patrones de composición en las zonas decisivas. `inicio/page.tsx:114–166` aplica stacks sin paneles, `amount-display.tsx:27–55` conserva la superficie blanca enfocada, `register-cart.tsx:187,239–309` define lista y ancla, y `kitchen-board.tsx:107–123` define columnas sin superficies. Los tamaños de titulares y peso relativo cambian incluso con DM Sans configurada. Sin CSS computado no se atribuyen diferencias de fuente efectiva, contraste, sombras ni radios a una regla global.
3. **Confirmada en integración de Catálogo y Comprador.** `public-menu.tsx:165,247–288` abre dos columnas desde `lg` al mismo tiempo que reserva un pedido de 22 rem y componentes con tamaños que compiten dentro de cada tarjeta. La vista previa introduce ese componente dentro de otro shell. Se confirma el solape a 1024 en ambas rutas. El ancho exacto necesario para pasar a dos columnas depende de medir contenido, traducción y tamaño de texto; queda como hipótesis de ajuste.
4. **Confirmada en la evidencia del gate.** `capture-gate.mjs:247–287` recorre rutas con chequeo de texto y toma viewport. Interactúa para abrir la hoja de Cobrar y la revisión del pedido móvil. La corrida no generó cobro, pedido ni comanda. Los estados obtenibles en el baseline no acreditan el corte posterior. La falta de fixtures comparables es un límite de evidencia. Las desviaciones observadas de layout se sostienen con los estados existentes.
5. **No determinable en la ejecución de personas/agentes.** Los artefactos no contienen historial de revisión independiente, paneles por región, resultados visuales por criterio ni aceptación PO de la implementación. El tracker asigna Lead a cada grupo y registra READY_FOR_REVIEW. No se puede inferir quién abrió una lámina, cómo se organizó el trabajo o qué revisión se hizo fuera del repo.

## Evaluación del QA anterior

El protocolo, PROMPT_QA_VISUAL y PROMPT_INTEGRACION exigían revisión independiente, evidencia pareada, escenarios funcionales y nueva verificación en integración. El gate dejó buenas evidencias de ruta, fixture, tamaño y estado, y comunicó explícitamente que el corte estaba listo para revisión del PO, sin declarar equivalencia ni producción. Sus frases «No hay P1 de jerarquía, importe o flujo» y la clasificación como P2 de estados ausentes no quedan sustentadas por las capturas. Los paneles de Caja, navegación de tablet y solapes de 1024 permiten ubicar P1. Espera, confirmado, retornos, seguimiento y venta poblada son faltantes que bloquean sus regiones.

El tracker da cuenta de build y 120 E2E mobile aprobados. Git confirma cambios en expectativas de textos visibles y en el caso E2E de Ventas de HEAD. Estas pruebas cubren contratos e interacciones acotados. La existencia de un build y una suite positiva no acredita fidelidad responsive ni datos/estados fuera de las tomas. El tracker también describe una rama de trabajo distinta de la situación actual que muestra Git. No hay evidencia de una aprobación de implementación independiente en los archivos revisados. La aprobación de diseño de Fase 07 forma parte del encargo; el informe independiente `HOLISTIC_DESIGN_REVIEW.md` previsto por el plan no se localizó dentro de `docs/redesign`.

Para la Fase 08, resolver la base responsive y cabeceras primero. Reutilizar lógica de cobro, stock, pedido y estados financieros con las pruebas existentes. Corregir los patrones estructurales de Caja, tarjetas públicas y tablero, y recapturar con un fixture comparable antes de cerrar cada grupo. El [plan](PLAN_RECUPERACION_Y_GATES.md) fija orden, evidencia y responsables para revisión futura.
