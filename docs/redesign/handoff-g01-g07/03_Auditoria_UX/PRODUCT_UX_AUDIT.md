# CobraVoz · Fase 02 · Auditoría de producto y UX

## 1. Resumen ejecutivo

La decisión prioritaria para el rediseño es definir qué representa cada importe en todo el recorrido. En el piloto documentado, QR, notificación y enlace reales solicitan $0.01, mientras el cobro conserva el importe comercial. El mensaje de éxito de la pantalla de cobro usa este último para describir lo que confirmó el banco. El detalle de Ventas ya maneja rótulos separados de solicitado y recibido. Es una discrepancia de integridad de la comunicación financiera, verificada en código y documentación, con interfaz equivalente capturada mediante el simulador local. **AUD-001 · P0.**

Inicio combina atajos operativos y resumen del día. Caja, Catálogo, Ventas y Comandas comparten un contenedor de 480 px aun en escritorio. Comandas cambia a cuatro columnas dentro de ese contenedor. A 1440 px, el tiempo de espera del primer ticket invade la columna vecina. Caja y Mostrador justifican decisiones por contexto y dispositivo. Acceso, retornos y cobro de propósito único admiten un contenedor compacto con mejor validación de teclado y estados.

Pedidos, pagos e inventario están conectados por reglas de backend. El rediseño necesita conservar esas relaciones y volver visibles su resultado, el ámbito de sucursal y la acción disponible cuando hay una incidencia. El detalle de producto ya incluye control de existencias por sucursal. Su ubicación en la edición limita el uso como herramienta transversal.

## 2. Estado técnico auditado

| Campo | Valor |
|---|---|
| Rama | `main` |
| HEAD | `dbfb0a227159cff0c3c527b8e384ac4d7eecec23` |
| Árbol inicial | ` M docs/bugs.md`, cambio preexistente |
| Ejecución | Next.js 16.4.6 en modo desarrollo, copia temporal del checkout, Node 24.21.0 y Chromium de Playwright |
| Servicios | Supabase local por loopback, comercios sintéticos desechables, adaptador Pey de simulación, STT externo desactivado |
| Rutas | 26 archivos de página del App Router. Voz, inventario, carrito, estados de cobro, filtros y modo de operación se inventarían como superficies o estados cuando comparten URL. Las rutas API se usan como evidencia de comportamiento. |

### Contraste con la línea anterior

La comparación formal con Fase 00 sigue pendiente por falta de sus materiales. Frente al alcance funcional nombrado en el encargo y a los documentos del repositorio, se verificó la existencia de categorías, stock por oferta de sucursal, publicación y vista previa, seguimiento por token, QR fijo por sucursal y cambio de contexto. La nota abierta de `docs/bugs.md` sobre falta de cantidad debe contrastarse con la edición actual de producto, que ofrece seguimiento y ajuste por sucursal. La fecha de incorporación respecto de Fase 00 queda indeterminada.

`docs/DESIGN.md` y la especificación UX describen un MVP móvil con navegación Inicio/Ventas. El encabezado actual incorpora contexto y acciones de Caja y Mostrador. `AppNav` añade Comandas en la implementación. Son diferencias frente al documento histórico del repositorio.

## 3. Metodología y límites

- Navegación real y pruebas dirigidas con Chromium, tamaños CSS 390×844, 768×1024, 1024×768 y 1440×900, idioma es-MX y movimiento reducido. Los tamaños prueban composición, sin representar dispositivos o bancos físicos.
- Capturas del DOM real de Next con productos y empresas ficticios. Se ocultó el indicador de herramientas de desarrollo en el PNG. Se bloquearon destinos de red externos del navegador y se usaron las pantallas locales de retorno directamente.
- Captura PNG de viewport. En pantallas con desplazamiento, el inventario y el índice aclaran los estados que aparecen más abajo y la evidencia de código complementa el encuadre.
- Triangulación de fuente, interfaz y pruebas. Un caso reproducido con un fixture describe el comportamiento de ese caso local. Las conclusiones sobre Pey real derivan de fuente y documentación.
- Las pruebas de usuario, audio físico, lector de pantalla, WebKit/Firefox, banco externo, latencia y disponibilidad de producción quedan fuera de la línea base observada. El manifiesto registra las pruebas pendientes.
- Sin los nueve archivos congelados, los identificadores CR, las definiciones oficiales de KPI y la trazabilidad R01–R12 quedan pendientes. Los hallazgos usan indicadores operativos descriptivos, sin asignarles códigos provisionales.

## 4. Inventario actualizado de pantallas

[SCREEN_INVENTORY.md](SCREEN_INVENTORY.md) lista superficies, rutas, estados, familias, adaptación y capturas. El registro JSON conserva los tamaños efectivos, geometría, ubicación y mediciones puntuales.

## 5. Arquitectura de información actual

```text
Landing
  ├─ Acceso ─→ Inicio
  └─ Registro ─→ Inicio
Inicio
  ├─ Voz / Importe manual ─→ Confirmar importe ─→ Cobro ─→ Detalle
  ├─ Cobrar productos ─→ Caja ─→ Cobro
  ├─ QR del mostrador ─→ QR fijo y pagos recientes ─→ Detalle
  ├─ Selector de negocio / sucursal ─→ Gestión del contexto y retorno
  ├─ Resumen / movimientos / avisos pendientes ─→ Ventas ─→ Detalle
  └─ Configuración ─→ Alta de negocio, alta de sucursal, Productos, Categorías
Productos ─→ Alta, edición, oferta y existencias, Categorías, gestión de menú
Gestión de menú ─→ Vista previa / enlace público
Menú público ─→ Elección de sucursal y carrito ─→ Enlace / seguimiento
Comandas ─→ Pedidos de sucursal por estado; acciones de preparación y entrega
Retornos del enlace ─→ Mensaje informativo
```

La barra Inicio–Comandas–Ventas aparece en esas tres superficies. Las rutas enfocadas usan encabezados con retorno contextual. Configuración concentra administración, pero comparte Categorías con Productos. Con un solo negocio, el encabezado se convierte en texto. Con una sola sucursal, el control se oculta. La selección y gestión de entidades comparten pantalla. La URL de detalle conserva un origen para orientar el regreso, y el cambio de negocio puede sacar de un cobro abierto y mantenerlo en el historial, según `lib/routes.ts`.

## 6. Auditoría UX

| Recorrido | Secuencia y observaciones |
|---|---|
| Voz y manual | Inicio ofrece voz y entrada manual. En este entorno, la configuración del servidor deja la voz indisponible y la entrada manual permanece visible. La URL de confirmación con parámetros documentados reproduce la presentación de un importe interpretado, sin audio. En manual, entrar, escribir y confirmar son tres acciones desde Inicio si se mantiene QR. Referencia, concepto, notificación y enlace amplían la decisión dentro de la misma pantalla. |
| Verificar, expirar y cerrar | El QR conserva referencia y se recupera al recargar. Consultar adelanta la comprobación. La expiración provocada por el fixture explica que puede existir confirmación tardía. El diálogo de cierre ofrece la acción segura al recibir foco y conserva el significado de cierre local. Se verificaron estado incierto y fallo de consulta con escenarios reproducibles. |
| Mostrador | El comprador escribe el importe en su banco. El operador tiene QR fijo, instrucciones, pagos recientes y detalle. El simulador permite observar feedback sin escanear. Se debe evaluar el uso con pantalla a distancia, varios pagos consecutivos y permisos de audio en dispositivo real. |
| Caja | El operador busca o selecciona cantidades antes de cobrar. El diálogo de cancelación explicita el efecto sobre carrito y existencias. El subtotal y el CTA se encuentran después de la lista. El vacío instruye asignar productos al catálogo, pero carece de enlace directo de resolución en ese estado. |
| Catálogo e inventario | Un producto tiene datos globales y oferta por sucursal. Edición permite asignación, precio propio, disponibilidad, visibilidad, seguimiento y ajuste de stock documentado. Esa profundidad ayuda a editar un producto y obliga a repetir navegación para comparar existencias entre productos. |
| Pedidos y Comandas | En el menú, sucursal, selección, total y WhatsApp preceden al pago. La interfaz recuerda el último pedido en el mismo navegador mediante almacenamiento local y el cliente puede conservar el enlace de seguimiento. El tablero organiza etapas y diferencia pago confirmado de revisión. |
| Ventas | Inicio resume y da entrada al historial. Ventas permite scope y filtros, y el detalle distingue estados, método, referencia e importes. La sucursal figura en detalle cuando existe información de venta asociada. La etiqueta de método usa «CoDi» para todas las modalidades salvo Mostrador, aunque la confirmación ofrece tres. |
| Negocios y sucursales | Los controles del encabezado aparecen al existir varias entidades. Para cambiar, el flujo entra a la lista, activa y retorna. Destacar contexto en superficies operativas reduce el riesgo de interpretar datos de otra sucursal. |
| Comprador y recuperación | El retorno informa que el comercio depende de confirmación bancaria. La vista genérica de retorno carece de un enlace de continuidad visible. El seguimiento específico tiene URL propia. Los dos recorridos necesitan reglas explícitas para regresar al pedido o encontrar ayuda con su referencia. |

Los conteos anteriores describen acciones del recorrido. El tiempo de escritura, comprensión y decisión de una persona sigue sin medirse.

## 7. Auditoría visual

- Landing tiene una composición comercial más ancha y una gramática propia de secciones, demostraciones y movimiento. El producto transaccional usa una columna centrada, superficies claras, teal de acción, estados semánticos y montos tabulares.
- Inicio da jerarquía a la entrada de cobro y reserva una sección para operación del día. La densidad es adecuada para recorridos breves. En escritorio, los atajos, resumen e historial se apilan en una sola columna y compiten por altura dentro del primer viewport.
- Ventas, Catálogo y Configuración usan el patrón de lista y encabezado con flecha. Es consistente como navegación por capas. Etiquetas pequeñas, contrastes suaves y acciones inline de navegación hacen menos visible el vínculo entre gestión y tarea.
- Ventas/QR, Mostrador y menú público muestran importes en contextos distintos. La prioridad visual del número debe corresponder a su significado y al rol que lo consulta.
- El tablero de Comandas cambia de vista por ancho de viewport. La restricción heredada del shell deja poco lugar para estados, tickets y acciones. En la captura de escritorio con un pedido pagado, su tiempo de espera se superpone con el texto de la etapa siguiente. La muestra incluye vacío y un pedido pagado. La presión por volumen requiere fixtures con varios tickets.

## 8. Auditoría multidispositivo

| Nivel | Superficies | Justificación |
|---|---|---|
| A · Responsive compartido | Landing, Acceso/Registro, confirmación y QR puntual, retornos, detalle de transacción, seguimiento, alta de entidades | Tarea secuencial o de lectura. El contenido central puede conservar orden y jerarquía con ancho legible, foco y scroll revisados. |
| B · Layout adaptativo | Inicio, Productos/Categorías, gestión de menú, inventario, Ventas, Configuración, gestión de entidades, menú público y carrito | Hay contenido paralelo, listas, filtros o comparaciones. En anchos intermedios y grandes pueden ganar densidad sin duplicar el flujo. |
| C · Experiencia especializada | Caja, Comandas, Mostrador/Modo Fila | Caja requiere continuidad entre selección y total; Comandas, lectura de varios tickets y trabajo por etapas; Mostrador, QR a distancia y monitor de confirmaciones. La clasificación depende de postura, orientación, interacción y rol. |

En el shell de 480 px quedan aproximadamente 288 px de pantalla fuera de la columna a 768, 544 a 1024 y 960 a 1440. El límite está intencionalmente documentado para el MVP. Los módulos de operación necesitan prioridades distintas de una pantalla corta de acceso. En Comandas el scroll horizontal de las etapas es intencional en tamaños menores. Su descubrimiento, indicador de foco y estado seleccionado requieren revisión. Las capturas y el JSON cubren el ancho de documento y algunos objetivos táctiles. El uso prolongado con mouse, teclado y pantalla táctil debe probarse por separado.

## 9. Auditoría del sistema de diseño

| Área | Implementación observada |
|---|---|
| Color | 44 nombres `--color-*` en `app/globals.css`, incluidos primitivos, semánticos y alias; Tailwind descarta la paleta cromática por defecto. Canvas #F6F8F5, superficie #FFFFFF, primario #107B75, tinta #172D32. Seis familias de estado con tono y superficie suave. |
| Tipografía | DM Sans 400/500/600/700 en `app/layout.tsx`; fallback de sistema y familia mono técnica. Escala 12–30 px más importes de 32/40 px con cifras tabulares en componentes clave. |
| Espaciado | Base utilitaria de 4 px documentada; shell con laterales de 16/20 px y zona segura inferior. Utilidades arbitrarias incluyen safe area, tamaño de QR, tamaños de presentación y anchos de paneles. |
| Forma y elevación | Radios 8/12/16/24 px y 14 px para botones. Sombras `card` y `focus`, contorno global de 2 px. |
| Iconos | Lucide para acciones y estados; varios componentes marcan icono decorativo como `aria-hidden`. SVG y logos locales para marca. |
| Breakpoints | 360 px explícitos en shell y QR. Comandas usa `lg` de Tailwind para el tablero. Landing usa composiciones y estilos responsive propios. |
| shadcn/ui | `components.json` registra estilo New York, alias y Lucide. La implementación local usa CVA y utilidades Tailwind, con `Button`, `Switch`, `TextField`, estados y diálogo nativo. La pertenencia de cada archivo a un registro upstream no se puede inferir del manifiesto. |
| Patrones | `AppShell`, `PageHeader`, `Button`, `TextField`, `Notice`, `StatusBadge`, `EmptyState`, `Skeleton` y `ConfirmDialog` comparten estructura y variantes. Dominio: QR, importe, feedback de pago, movimiento, contexto, oferta, tienda y ticket. |
| Diferencias | `DESIGN.md` anticipa `PaymentStatusCard` y un shell móvil. Los estados del cobro actual se componen en `ChargeView` con `Notice`, y Mostrador añade toast y lista de pagos. La ficha de catálogo usa formularios con controles nativos y clases directas. La condición de navegación de `AppShell` conserva un comentario anterior a Comandas. |

**Muestreo estático.** 100 TSX bajo `app/` y `components/`, excluyendo `*.test.tsx`. Búsqueda textual de prefijos bg/text/border/ring/outline/fill/stroke/from/via/to unidos a nombres de tokens definidos. Halló 62 archivos con al menos una coincidencia y 432 coincidencias. Se observaron 22 archivos con al menos una utilidad arbitraria de corchetes y 5 con un literal de apariencia hexadecimal, que pueden incluir SVG o metadata. Esta métrica indica difusión y puntos de inspección. Deja fuera CSS, valores computados y estilos dinámicos sin coincidencia textual. Importaciones con alias por archivo: Button 32, AppShell 25, Notice 23, Skeleton 23, PageHeader 17, TextField 14, EmptyState 6, StatusBadge 6, ConfirmDialog 4 y Switch 1.

## 10. Auditoría de confianza financiera

| Punto | Evidencia e implicación |
|---|---|
| Comercial, solicitado, recibido | Confirmación captura el importe; el adaptador real del piloto construye solicitudes de un centavo para QR, notificación y enlace. El éxito de `ChargeView` usa `charge.amountCents` y describe aprobación bancaria. El detalle combina el importe de la entidad cobro y el pago conciliado, por lo que incluso el rótulo «solicitado» puede indicar el importe comercial donde la solicitud bancaria difiere. AUD-001. |
| Pago confirmado | El estado confirmado proviene del servidor. El caso $13.02 del simulador encontró un pago al consultar; la auditoría verificó estado `paid` e identificador de pago asociado. En el caso simulado el importe coincide, así que la discrepancia real se sustenta en la rama del adaptador real. |
| Ventas y contexto | El resumen agrega dinero reconciliado y el detalle incluye referencia y método. El desglose de sucursal/origen se añade para venta asociada. El operador necesita saber en qué contexto trabaja antes de interpretar totales o recuperar una operación. |
| Mostrador | El QR fijo real es la excepción a la regla de un centavo; el comprador indica el importe y el operador ve la evidencia de pago. El rechazo por banco anotado en `docs/bugs.md` queda como antecedente reportado, fuera de las verificaciones de esta auditoría. |
| Cierre e incidencias | Espera, fallo de consulta, expiración, QR incierto y cierre local tienen textos diferentes. El estado operativo de cocina es independiente al estado financiero. El comprador necesita continuidad en retornos y enlaces de seguimiento. |
| Confirmación sonora | El código de Mostrador encola anuncios para pagos nuevos si el audio está habilitado; `SpeechUnlock` se monta en el grupo de aplicación. La prueba del navegador valida feedback visual. La inteligibilidad, desbloqueo y comportamiento físico con ruido siguen pendientes. |

## 11. Auditoría de accesibilidad

Referencia normativa [WCAG 2.2 AA, W3C](https://www.w3.org/TR/WCAG22/). La revisión ofrece evidencia parcial.

| Requisito | Comprobación y resultado |
|---|---|
| 1.4.3 y 1.4.11 · Contraste de texto y controles | Cálculo sRGB de pares de tokens. Tinta principal sobre canvas 13.49:1; blanco sobre primario 5.11:1; tinta secundaria sobre canvas 5.91:1; un borde #D7E3DE sobre blanco da 1.32:1. Revisar dónde el borde es el único indicador visual de la existencia del control. Esto no mide todos los fondos ni estados. |
| 1.3.4, 1.4.4 y 1.4.10 · Orientación, escalado y reflow | Cuatro tamaños de referencia y comprobación de ancho de documento. 390 px es la referencia solicitada de móvil. La comprobación WCAG a 320 CSS px, zoom y espaciado personalizado requiere pruebas específicas. |
| 2.1.1, 2.4.3, 2.4.7 y 2.4.11 · Teclado y foco | Muestreo de Tab en Acceso, foco inicial del diálogo de QR, Tab y Escape. `:focus-visible` aplica contorno y sombra; revisar controles con scroll, barra sticky y foco dentro del viewport. La forma de cobro usa botones con rol radio y dejó seleccionado QR al pulsar Flecha derecha; Tab y Espacio sí seleccionaron Notificación. |
| 2.5.8 · Tamaño del objetivo | Automatización recoge cajas de enlaces, botones y campos visibles con algún eje menor que 24 px. Ese dato señala una muestra para revisar separación y excepciones, en particular enlaces de acción. Las acciones primarias usan objetivos mayores. |
| 3.3.1, 3.3.2, 3.3.4 y 3.3.8 · Formularios | Se inspeccionaron etiquetas, validación de WhatsApp, confirmación financiera y cierre. Quedan pendientes errores con lectura asistida, flujo de registro completo y prueba de gestores de contraseña. |
| 1.4.1, 4.1.2 y 4.1.3 · Semántica y avisos | HTML declara `es-MX`; navegación usa `aria-current`; avisos usan texto y status/alert donde aplica. El selector móvil de etapas de Comandas expresa selección con variante visual, sin estado programático. El muestreo de DOM y fuente deja pendiente la experiencia con lector de pantalla. |

## 12. Hallazgos priorizados

[EVIDENCE_INDEX.md](EVIDENCE_INDEX.md) contiene evidencia, rutas, estados, impacto, clasificación, prioridad y recomendación conceptual de cada AUD. | Prioridad | Hallazgos principales |
|---|---|
| P0 | AUD-001 · El mensaje de confirmación puede atribuir al banco el monto comercial. |
| P1 | AUD-002 · Gestión y orientación desde Inicio. AUD-003 · Densidad de Caja. AUD-005 · Existencias dispersas por ficha. AUD-006 · Continuidad y errores del comprador. |
| P1 | AUD-007 · Colisión en Comandas y selección sin estado programático. AUD-008 · Comprador y operador comparten una sola composición de Mostrador. AUD-010 · Método y contexto de la transacción. AUD-011 · Navegación con flechas en la forma de cobro. |
| P2 | AUD-004 · Recuperación de Caja vacía. AUD-009 · Coherencia de patrones y tokens. AUD-012 · Contraste de límites y objetivos pequeños. |

## 13. Línea base de indicadores

El [manifiesto](AUDIT_MANIFEST.md) resume la cobertura y resultados. [BROWSER_OBSERVATIONS.json](BROWSER_OBSERVATIONS.json) contiene tiempos de automatización por evento. La navegación se mide desde `goto` hasta DOM cargado y, cuando hay comprobación textual, hasta que aparece ese texto. Los tramos transaccionales se miden desde el clic al cambio de ruta, la respuesta HTTP o la confirmación visible según el evento. Son lecturas de una sesión en desarrollo con compilación, caché y viewport variables. Se excluye tiempo humano, y se evita interpretarlas como percentiles o SLA. Ventas y pagos tienen indicadores reales potenciales en sus modelos, como espera a QR, correcciones, fecha de pago y demora de registro. La medición registró 0 px de desbordamiento horizontal del documento en los 87 PNG, un shell de 480 px en escritorio y 177 ms desde Cobrar en Caja hasta QR visible en una ejecución. El ancho de documento no detecta la superposición interna observada en Comandas. La auditoría aporta una línea base local de tamaño, flujo y consistencia.

## 14. Recomendaciones para las siguientes fases

| Fase | Decisión que hereda |
|---|---|
| 03 · Product & Brand Strategy | Formalizar el contrato de importes y estados financieros, el papel de Inicio, el ámbito de sucursal y la relación entre checkout, pago, preparación y entrega. |
| 04 · Visual Direction | Definir la jerarquía entre importe, referencia, resultado y acción siguiente. Contrastar densidad y postura de Caja, Comandas y Mostrador en los cuatro tamaños. |
| 05 · Design System Evolution | Acordar variantes de estado y foco, controles con nombre y selección programáticos, tokenización y reglas de composición compacta y operativa. |
| 06 · Screen-by-Screen Redesign | Trabajar por recorridos y transiciones completas. Validar retorno de enlaces, recuperación de operaciones, inventario por ámbito, cambio de contexto y continuidad de pedido. |

### Contraste competitivo pendiente de la referencia congelada

La evidencia permite preparar un cruce temático sin volver a investigar competidores: Inicio operativo (AUD-002), confianza financiera (AUD-001, AUD-010), Caja multidispositivo (AUD-003, AUD-004), Catálogo e inventario (AUD-005), menú y seguimiento (AUD-006), Comandas (AUD-007), Mostrador (AUD-008), patrones especializados y coherencia de componentes (AUD-009, AUD-011, AUD-012). El enlace a R01–R12 requiere el texto de `COMPETITIVE_RESEARCH.md`.

## 15. Conclusiones

Puede iniciarse la estrategia con evidencia directa de las composiciones, recorridos prioritarios locales y restricciones de implementación. La conciliación entre importe comercial, solicitud bancaria y recibido, junto con el diseño por contexto de Caja, Comandas y Mostrador, son las primeras decisiones que la evidencia obliga a tomar. La trazabilidad de las fases congeladas y la comprobación con hardware real permanecen abiertas como condiciones de alcance de esta auditoría.
