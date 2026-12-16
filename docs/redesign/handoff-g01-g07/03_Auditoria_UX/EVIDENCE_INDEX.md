# Índice de evidencia y hallazgos

Los enlaces PNG corresponden a fotogramas de Chromium y las referencias de código se resuelven en el checkout `dbfb0a227159cff0c3c527b8e384ac4d7eecec23`. Criterios CR oficiales pendientes en todos los hallazgos por falta de los documentos de Fase 00. La columna de indicadores usa candidatos medibles; sus definiciones y objetivos oficiales requieren el Plan Maestro.

## Integridad financiera

### AUD-001 · P0 · Cobro, confirmación y detalle

- **Ámbito y estado.** `/cobro/confirmar`, `/cobro/[id]`, `/ventas/[id]`. Todos los tamaños. Importe confirmado, QR en espera y pago confirmado.
- **Problema.** «El banco confirmó el pago de [importe comercial]» usa `charge.amountCents`. En el modo real documentado, el proveedor solicita un centavo para QR, notificación y enlace. El detalle extrae el recibido de pagos conciliados y usa «Importe solicitado» para el importe almacenado en el cobro. Ambos mensajes pueden asignar un significado financiero incorrecto al importe de venta.
- **Categoría e impacto.** Defecto funcional de presentación financiera verificable por lectura de fuente. Riesgo de entregar mercancía o cuadrar caja creyendo que el banco confirmó el total comercial. La simulación $13.02 confirma el circuito y el mensaje, con igualdad de importes propia del simulador.
- **Evidencia.** `adapters/pey/contract.ts` y `real.ts:402,449,477`; `modules/payments/service.ts:538`; `components/charge/charge-view.tsx:46,176`; `modules/sales/service.ts:347`; `README.md`, «Así está el piloto». [Cobro confirmado](SCREENSHOTS/cobro/mobile/qr-mobile-confirmado-simulado.png) · [Detalle](SCREENSHOTS/ventas/desktop/detalle-desktop-confirmado-simulado.png) · JSON, «confirmación persistida».
- **Indicadores y recomendación.** Diferencias entre comercial/solicitado al proveedor/recibido, monto conciliado y consultas sobre discrepancias. Definir contrato de cada importe y su etiqueta antes de fijar mensajes o jerarquías.

### AUD-010 · P1 · Ventas y recuperación

- **Ámbito y estado.** `/ventas/[id]`, `/ventas`, `/inicio`; móvil y escritorio; historial y detalle.
- **Problema.** El detalle presenta «CoDi» para cualquier método distinto de Mostrador. El consentimiento previo distingue QR, notificación y enlace. Sucursal y origen aparecen dentro del desglose condicionado a venta asociada.
- **Categoría e impacto.** Defecto de precisión informativa en el método y oportunidad UX en contexto. Dificulta orientar al operador en una conciliación o consulta del comprador.
- **Evidencia.** `modules/sales/service.ts:355`, `app/(aplicacion)/ventas/[id]/page.tsx:103`, `components/charge/amount-confirmation.tsx:225`. [Historial](SCREENSHOTS/ventas/desktop/ventas-desktop-movimientos-simulados.png) · [Detalle QR](SCREENSHOTS/ventas/mobile/detalle-mobile-confirmado-simulado.png). Generalización de método por fuente; el detalle capturado es QR.
- **Indicadores y recomendación.** Tiempo para localizar referencia y método, incidencias correctamente atribuidas. Hacer trazable el canal concreto y el contexto de la operación.

## Flujos y composición

### AUD-002 · P1 · Inicio y orientación

- **Ámbito y estado.** `/inicio`, `/configuracion`, `/negocios`, `/sucursales`; cuatro tamaños; sesión con más de una entidad.
- **Problema.** Venta, consulta y administración recorren estructuras distintas. Las tareas de catálogo empiezan por Configuración, y los selectores comparten la función de gestión. Un solo contexto vuelve el negocio texto y oculta el control de sucursal.
- **Categoría e impacto.** UX dentro del rediseño. La gestión es menos descubrible desde la operación y la orientación depende del punto de entrada. En prueba sintética, elegir otra entidad devolvió a Inicio con su nombre activo.
- **Evidencia.** `app/(aplicacion)/inicio/page.tsx`, `app/(aplicacion)/configuracion/page.tsx:84`, `components/sales/app-nav.tsx`, `components/merchant/merchant-name-control.tsx`, `branch-name-control.tsx`; JSON «contexto activo verificado». [Inicio](SCREENSHOTS/inicio/desktop/inicio-desktop-vacio-voz-no-disponible.png) · [Configuración](SCREENSHOTS/administracion/mobile/configuracion-mobile-default.png).
- **Indicadores y recomendación.** Pasos a destinos clave, retorno exitoso al contexto, errores de sucursal. Acordar papel operativo de Inicio y visibilidad de ámbito en cada tarea.

### AUD-003 · P1 · Caja

- **Ámbito y estado.** `/caja`; todos, especialmente tablet horizontal/escritorio; carrito y venta previa al cobro.
- **Problema.** Lista, total y CTA ocupan una columna de 480 px; el total y las acciones quedan después de la lista. Cuánto afecta a catálogos grandes requiere una prueba con mayor volumen. La venta se cancela con un diálogo explícito y el botón Cobrar queda deshabilitado al vaciarse.
- **Categoría e impacto.** Visual y UX en alcance de rediseño. Reduce el espacio dedicado a seleccionar productos y mantener a la vista el contenido de la venta.
- **Evidencia.** `components/ui/app-shell.tsx`, `components/register/register-cart.tsx:148,201,229`. [Carrito horizontal](SCREENSHOTS/caja/tablet-landscape/caja-tablet-landscape-carrito.png) · [Cancelación](SCREENSHOTS/caja/mobile/caja-mobile-dialogo-cancelacion.png) · [Venta cancelada](SCREENSHOTS/caja/mobile/caja-mobile-cancelada.png).
- **Indicadores y recomendación.** Tiempo de armar cesta, correcciones del total, acciones para cerrar venta. Evaluar una experiencia de Caja especializada por postura y tamaño.

### AUD-004 · P2 · Caja sin catálogo

- **Ámbito y estado.** `/caja`; móvil, estructura compartida; vacío.
- **Problema.** El vacío dice que hay que asignar productos desde el catálogo. Solo ofrece retorno, por lo que el operador debe averiguar dónde editar la oferta de la sucursal.
- **Categoría e impacto.** UX en alcance de rediseño. Añade navegación al primer uso o al operar en una sucursal nueva.
- **Evidencia.** `app/(aplicacion)/caja/page.tsx:41`. [Caja vacía](SCREENSHOTS/caja/mobile/caja-mobile-vacio.png).
- **Indicadores y recomendación.** Pasos desde vacío a oferta habilitada y abandono en primer uso. Conectar el diagnóstico de vacío con la tarea de habilitación correspondiente.

### AUD-005 · P1 · Inventario

- **Ámbito y estado.** `/productos`, `/productos/[id]`; móvil/escritorio, catálogo activo y stock registrado.
- **Problema.** La lista expone información general de producto. Existencias, ajustes, reservas y visibilidad dependen de la oferta por sucursal en edición, con varias acciones independientes.
- **Categoría e impacto.** UX en alcance de rediseño. Consultar o comparar existencias exige abrir fichas y localizar la oferta. El stock y el ajuste ya existen.
- **Evidencia.** `app/(aplicacion)/productos/page.tsx:48`, `app/(aplicacion)/productos/[id]/page.tsx:205–303`, `modules/catalog/service.ts:628,685`. [Catálogo](SCREENSHOTS/productos/desktop/productos-desktop-fixture.png) · [Existencias](SCREENSHOTS/productos/mobile/inventario-mobile-existencias.png).
- **Indicadores y recomendación.** Clicks por consulta, tiempo por ajuste, errores de ámbito. Dar visibilidad a cantidad y sucursal según tarea, conservando la semántica de ajuste.

### AUD-006 · P1 · Continuidad del comprador

- **Ámbito y estado.** `/m/[codigo]`, `/pedido/[token]`, retornos `/enlace/pago-*`; móvil/escritorio. Pedido en espera/confirmado, retorno y enlace inexistente.
- **Problema.** Los retornos genéricos dan una explicación sin acción directa para retomar el flujo. El flujo de pedido configura retornos específicos a seguimiento y conserva un acceso al último pedido en almacenamiento local. Una URL de menú inválida obtuvo el 404 genérico en inglés.
- **Categoría e impacto.** UX de continuidad y defecto de localización observado en el error genérico. El coste es perder contexto al intentar averiguar si el pedido existe o qué hacer después.
- **Evidencia.** `app/enlace/pago-completado/page.tsx`, `app/enlace/pago-cancelado/page.tsx`, `modules/register/checkout.ts:287`, `components/menu/public-menu.tsx:40,91,259`. [Retorno](SCREENSHOTS/pagos/mobile/retorno-enviado-mobile-directo.png) · [Seguimiento](SCREENSHOTS/menu-publico/mobile/pedido-mobile-confirmado-simulado.png) · [Menú no encontrado](SCREENSHOTS/menu-publico/mobile/menu-publico-mobile-no-encontrado.png).
- **Indicadores y recomendación.** Reingreso al seguimiento, pedidos consultados desde otro dispositivo, abandonos tras retorno. Definir siguiente acción por retorno y mantener una referencia consultable.

### AUD-007 · P1 · Comandas

- **Ámbito y estado.** `/comandas`; cuatro tamaños; vacío y pedido pagado con simulación.
- **Problema.** Debajo de `lg` hay una fila de botones desplazable, sin `aria-pressed` o estado programático equivalente. En anchos grandes el tablero de cuatro columnas se encierra en el shell de 480 px. A 1440 px el tiempo de espera de la tarjeta confirmada se superpone al texto vacío de la columna contigua, con 0 px de desbordamiento de documento.
- **Categoría e impacto.** Visual y UX en alcance de rediseño, con defecto de semántica de estado. Perjudica el escaneo de tickets y la identificación de la etapa activa con tecnología asistida.
- **Evidencia.** `components/menu/kitchen-board.tsx:68–95`, `app/(aplicacion)/comandas/page.tsx`, `modules/menu/kitchen.ts`. [Tablero vertical](SCREENSHOTS/comandas/tablet-portrait/comandas-tablet-portrait-pedido-simulado.png) · [Tablero escritorio](SCREENSHOTS/comandas/desktop/comandas-desktop-pedido-simulado.png).
- **Indicadores y recomendación.** Pedidos visibles, tiempo para encontrar o avanzar ticket, confusiones financieras/operativas. Validar lectura simultánea por etapa y semántica de selección con varios pedidos.

### AUD-008 · P1 · Mostrador y Modo Fila

- **Ámbito y estado.** `/mostrador`; móvil/tablet/escritorio; QR fijo y pago simulado.
- **Problema.** QR, instrucciones, activación sonora, impresión y pagos comparten flujo vertical. La superficie se llama «QR del mostrador». El Modo Fila aparece como comportamiento documentado del mismo QR abierto, sin ruta dedicada. Una pantalla de 1440 px sigue limitada a una columna de 480 px.
- **Categoría e impacto.** Visual y UX en alcance de rediseño. El formato mezcla lectura del comprador y monitor del operador, con atención simultánea durante una fila.
- **Evidencia.** `app/(aplicacion)/mostrador/page.tsx`, `components/counter/counter-screen.tsx:80,195`, `modules/counter/service.ts`, `docs/caja_menu/CobraVoz_PRD_03_Modo_Fila_v0.1.md`. [Mostrador horizontal](SCREENSHOTS/mostrador/tablet-landscape/mostrador-tablet-landscape-default.png) · [Confirmación visual](SCREENSHOTS/mostrador/mobile/mostrador-mobile-confirmado-simulado.png).
- **Indicadores y recomendación.** Tiempo de detección de un pago nuevo, errores de atribución y lectura a distancia. Acordar evidencia visible y sonora que necesita cada rol.

### AUD-009 · P2 · Componentes y adopción de tokens

- **Ámbito y estado.** Rutas comerciales y operativas; todos; normal, espera e incidencia.
- **Problema.** Conviven componentes compartidos, UI de dominio y variantes declaradas en cada superficie. Landing y app tienen diferentes capas de movimiento y composición. El alcance de un token o variante no siempre es explícito al incorporar nuevos casos.
- **Categoría e impacto.** Visual y mantenibilidad dentro de rediseño. Incrementa el esfuerzo de mantener foco, estado y coherencia entre módulos.
- **Evidencia.** `app/globals.css`, `app/(landing)/motion.css`, `components.json`, `components/ui/notice.tsx`, `components/counter/payment-toast.tsx`, `docs/DESIGN.md`. Métrica estática en el informe, 62 de 100 TSX con uso textual de tokens de color.
- **Indicadores y recomendación.** Adopción por familia, duplicación de estados y accesibilidad de variantes. Definir contratos compartidos de estado y composición en la evolución del sistema.

## Accesibilidad y comunicación transversal

### AUD-011 · P1 · Teclado en forma de cobro

- **Ámbito y estado.** `/cobro/confirmar`; móvil lógico con teclado Chromium; selección inicial QR.
- **Problema.** Botones con `role=radio` y `aria-checked` carecen de navegación con flechas. Flecha derecha mantuvo QR. Tab enfocó Notificación y Espacio la seleccionó.
- **Categoría e impacto.** Defecto de interacción accesible reproducido. Los tres controles consumen pasos de Tab y el grupo se comporta de manera distinta a radios nativos. El acceso por teclado sigue disponible vía Tab y Espacio.
- **Evidencia.** `components/charge/amount-confirmation.tsx:225–259`; JSON «teclado forma de cobro». [Pantalla de confirmación](SCREENSHOTS/cobro/mobile/confirmar-importe-mobile-query-documentada.png).
- **Indicadores y recomendación.** Acciones de teclado para elegir método y errores de selección. Adoptar semántica e interacción congruentes con el patrón de radio.

### AUD-012 · P2 · Contraste y objetivos pequeños

- **Ámbito y estado.** `/acceso`, `/inicio`, `/ventas`, `/productos/menu`; móvil y muestra de escritorio; formularios y enlaces.
- **Problema.** El borde de entrada tokenizado solo alcanza 1.32:1 sobre blanco. Las cajas medidas para «Crear comercio» y cambio de sucursal en móvil son de 21 y 20 px de alto, respectivamente. Las excepciones por separación, etiqueta envolvente y contexto requieren verificación individual.
- **Categoría e impacto.** Visual y accesibilidad en alcance de rediseño. El borde suave reduce la percepción del límite de algunos campos y los enlaces inline tienen menos superficie para pulsar.
- **Evidencia.** `app/globals.css`, `components/ui/text-field.tsx`, `components/merchant/branch-name-control.tsx`; JSON, campo `small`. [Acceso](SCREENSHOTS/acceso/mobile/acceso-mobile-default.png) · [Menú y publicación](SCREENSHOTS/productos/mobile/menu-gestion-mobile-fixture.png).
- **Indicadores y recomendación.** Contraste por estado, objetivos que satisfacen 2.5.8 y errores táctiles. Revisar los límites de control en contexto y ampliar zonas activas donde la tarea lo necesita.
