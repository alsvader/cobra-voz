# G06 — estado y pendientes de cierre

**Corte: 29 de diciembre de 2026.** Rama `redesign/f09-g06-menu`, código revisado en `618a9fd`. Estado operativo: **cierre parcial por indicación del PO**; el tracker conserva `IN_PROGRESS` porque sus estados técnicos no incluyen cierre parcial. No hay cierre integral ni aprobación independiente acreditada. Este informe documenta la situación del repositorio y las decisiones y evoluciones observadas; no modifica las láminas ni la especificación congelada del handoff.

## Cierre parcial y guía para retomar

El PO indicó dar por terminado **parcialmente** G06 con el trabajo y las pruebas registrados a continuación. La composición actual de menú, carrito y seguimiento es la referencia visual aceptada; al retomar no debe rediseñarse para reproducir las láminas históricas. La vista previa comparte el componente del menú público y conserva sus restricciones de no emitir pedidos. Este acuerdo no convierte los criterios pendientes en aprobados ni acredita integración o despliegue.

Para retomar y completar el cierre integral:

1. Revisar `ACCEPTANCE_TEST_MATRIX.csv` y este informe en el SHA que se vaya a validar. Continuar los criterios propios G06 y S18 de G05 que figuran `IN_PROGRESS`; la aceptación visual actual del PO no reemplaza los casos funcionales, de accesibilidad ni la revisión independiente.
2. Completar las pruebas de accesibilidad con lector de pantalla, zoom, navegación completa por teclado y contraste/estados no incluidos en el escaneo parcial. Repetir con menú, carrito, seguimiento, vista previa y sus estados pertinentes en los anchos aplicables.
3. Completar QA funcional de errores y recuperación, pedidos duplicados, cambios de contexto/precio/stock, permisos y aislamiento, vencimiento, pagos tardíos, métodos habilitados y deshabilitados, y seguimiento desde otro dispositivo. Conservar las pruebas con datos sintéticos y el simulador local para evitar cobros reales.
4. Retomar HR-02, HR-05, HR-06, F04 y F05 con G02, G05, G07 y G10 según corresponda; documentar por criterio evidencia y resultados del flujo integrado. **HR-01/AUD-001 sigue bloqueado** hasta obtener la evidencia integrada con importes diferenciados y proveedor real requerida por G02. Las pruebas simuladas existentes son parciales.
5. Obtener revisión independiente, resolver los hallazgos pendientes y verificar nuevamente el SHA integrado. Registrar resultados y excepciones en la matriz antes de declarar el cierre integral. Los cambios de este corte estaban sin commit al documentar este acuerdo; no se afirma que estén integrados ni desplegados.

La lista precedente es una guía de continuación, no una autorización para cobros reales, despliegue o publicación. El detalle de pruebas y límites está en las secciones siguientes.

## Actualización: pruebas funcionales y accesibilidad

Corte de pruebas sobre `618a9fd` más los cambios sin commit, con Next dev local `:3101` y fixtures sintéticos. El diseño actual de menú, carrito y seguimiento sigue siendo la referencia aceptada por el PO.

| Gate | Evidencia ejecutada | Estado y límite |
| --- | --- | --- |
| FUNC-G06-01 | `npm run check`: 650 pruebas aprobadas; `npm run test:db`: 221 pruebas aprobadas. `e2e/menu-manual.spec.ts`: vista previa, dos sucursales, modalidades, entrega, abonos, seguimiento, pago CoDi mock, pago tardío, vencimiento, confirmación y cancelación. Las pruebas de componentes cubren validación, cambio de sucursal, stock y precios, intento incierto y recuperación. | **En progreso**: no todos los casos fueron reproducidos en navegador ni revisados independientemente. |
| Accesibilidad / S18 | En Chromium móvil se usó Enter, Tab y Escape; el diálogo enfocó «Cancelar» y el seguimiento permite enfocar su región principal. Selector de pago de al menos 44 px y sin desbordamiento horizontal a 320/390/768/1024/1440 en vista previa. axe-core 4.14.0, reglas etiquetadas WCAG 2 A/AA y 2.1 A/AA: cero violaciones automáticas en las tres vistas probadas después de corregir los dos hallazgos. | **Parcial**: el escaneo cubre solo los estados y tamaño indicados; faltan lector de pantalla, zoom, otros estados, teclado completo y revisión independiente. |
| HR-01 / AUD-001 | `modules/menu/menu-order.db.test.ts` comprueba $30 comerciales, solicitud simulada de $0.01 al adaptador real con fetch simulado y recepción de $0.01; `components/menu/order-status.test.tsx` comprueba que $155 comerciales y $0.01 recibidos se presenten separados. `modules/sales/sales.db.test.ts` cubre suma del importe recibido. | **Bloqueado**: falta regresión integrada y evidencia con proveedor real. Los dobles de prueba y la UI aislada no sustituyen esa validación. |
| HR-02 | Componentes cubren intento incierto y reintento con los mismos datos, consulta interrumpida y enlace vencido; el recorrido local prueba pago tardío y revisión, sin asumir confirmación por retorno. | **En progreso**: pendiente validar el contrato transversal completo con G02/G10 e integración. |
| HR-05 / F04 | Vista previa y menú comparten componente, configuración y sucursal; en la prueba local la vista previa no emite pedido y el menú emite con cliente, token y modalidades reales del fixture. Los tests cubren stock, precio y sucursales. | **En progreso**: faltan verificación independiente y casos integrados adicionales. |
| HR-06 / F05 | El recorrido comprueba saldo parcial y liquidado en el tablero, mensaje de WhatsApp y seguimiento; confirmación manual es independiente del pago. Un pedido CoDi mock se confirma por servidor y aparece en Comandas; los tests de integración comprueban etapas y token. | **En progreso**: faltan revisión independiente, todas las etapas en todos los tamaños y comprobación posintegración. |
| Ámbito y permisos | Nueva prueba de integración: otro comercio o sucursal no ve ni puede abonar, confirmar o cancelar el pedido; token desconocido no devuelve seguimiento. | **Parcial**: cubre servicios y ámbito de sucursal; no es auditoría integral de seguridad ni sustituye pruebas E2E de sesión/roles. |

La primera pasada de axe encontró contraste insuficiente en el marcador visible «Sin foto» de la vista previa y una región principal desplazable sin foco en seguimiento. Se oscureció el texto del marcador sobre el mismo fondo y se habilitó foco con indicador visible en el `<main>` de seguimiento. Se repitió el recorrido instrumentado con `axe-core` 4.14.0 ya disponible localmente: menú público, revisión de vista previa y seguimiento manual pendiente, en Chromium móvil, devolvieron respectivamente `[]`, `[]` y `[]` para las reglas automáticas WCAG 2 A/AA y 2.1 A/AA. La instrumentación fue temporal y no se agregó dependencia al proyecto. El recorrido permanente ahora comprueba también que el `<main>` de seguimiento puede recibir foco. No se ejecutó axe en todos los estados ni equivale a una certificación WCAG.

Comandos y resultados: `npm run check` exit 0 (83 archivos, 650 pruebas); `npm run test:db` exit 0 (16 archivos, 221 pruebas); `PORT=3101 npx playwright test e2e/menu-manual.spec.ts --project=chromium-mobile --workers=1` exit 0 (1 recorrido). La auditoría automática usó la misma ruta E2E con instrumentación temporal; el recorrido final permanente pasó nuevamente. El recorrido usa el entorno local y el simulador mock; no se emitió ningún cobro real. La matriz de ejecución apunta a este reporte y deja los gates parciales en `IN_PROGRESS` y HR-01 en `BLOCKED`.

G06 cuenta con **cierre parcial**, no con cierre integral: siguen pendientes las comprobaciones indicadas en la tabla, la revisión independiente y la verificación del SHA integrado. El cierre de AUD-001 requiere la evidencia transversal y real descrita en G02; no se infiere a partir de las pruebas aisladas de G06.

## Actualización: vista previa y referencia visual aprobada

El PO indicó en esta conversación que el diseño actual del menú, carrito y seguimiento es la referencia aceptada y que no debe modificarse para parecerse a las láminas originales. Esa instrucción sustituye la comparación visual contra las láminas como objetivo de diseño para estas superficies; no acredita por sí sola todas las pruebas funcionales, accesibilidad, revisión independiente o integración. No se rediseñaron el menú, el carrito ni el seguimiento públicos en este cambio.

La vista previa de G05 ahora utiliza el mismo `PublicMenu` y la misma presentación de borde a borde que el menú público dentro del contexto de administración. Muestra los campos de nombre, WhatsApp, entrega y método de pago, las opciones de la sucursal, el costo de entrega y el anticipo configurados, y el aviso de piloto cuando corresponde. El botón conserva su texto pero está deshabilitado y el servicio cliente bloquea cualquier intento de envío. Las fotografías usan el acceso autenticado de la vista previa. El carrito de prueba está aislado del carrito público y la vista previa ignora y conserva los intentos de pedido reales pendientes. El selector muestra las sucursales publicadas y también la sucursal que se está previsualizando aunque todavía no esté publicada; cambiar de sucursal permanece en vista previa. El aviso «Vista previa · No genera pedidos» y la navegación administrativa son diferencias deliberadas.

Verificación del cambio, en el árbol de trabajo sobre `618a9fd` (no es un SHA integrado):

- `npm run check`: exit 0; lint, typecheck y **649 pruebas** en 83 archivos.
- `npm run test:db`: exit 0; **220 pruebas** en 16 archivos contra PostgreSQL local.
- `PORT=3101 npx playwright test e2e/menu-manual.spec.ts --project=chromium-mobile --workers=1`: exit 0; **1 recorrido** con comercio sintético y dos sucursales. Comprueba configuración del formulario, entrega y anticipo, botón deshabilitado y métodos de cada sucursal; después ejercita el pedido manual y los abonos. En la vista previa comprueba los controles y ausencia de desbordamiento horizontal a 320, 390, 768, 1024 y 1440 CSS px. El servidor Next dev de `:3101` tenía como directorio este repositorio. La ejecución no es una comparación visual independiente ni una prueba integral de los cinco anchos para todas las pantallas.
- Las pruebas de componentes verifican además que un envío forzado de la vista previa no llama a la red, que un intento real pendiente se conserva y que el cambio de sucursal no sale de la vista previa. Se probó con fixtures; no se emitieron cobros reales.

La primera ejecución del recorrido falló por un selector de prueba ambiguo entre el aviso del catálogo y el de revisión; se corrigió el selector y el recorrido final pasó. No se obtuvieron capturas nuevas ni se acreditó todavía un veredicto de revisión independiente.

### Gates que siguen abiertos

- Registrar en la matriz la revisión formal por criterio de S19–S21 y S18 conforme a la referencia actual aceptada, con evidencia verificable de accesibilidad, estados y errores; la comprobación de reflow de la vista previa no cubre todos esos casos.
- Completar QA funcional y revisión independiente, en particular recuperación y duplicados, pago tardío, permisos/aislamiento y separación de montos y estado de preparación. Las suites automatizadas son evidencia parcial, no equivalen a un recorrido completo de todos los casos del handoff.
- Verificar los gates transversales HR-01/HR-02/HR-05/HR-06, F04/F05 y AUD-001 según corresponda; no se cierran automáticamente por las suites generales.
- Integrar cuando proceda y volver a verificar el SHA integrado. El tracker conserva `IN_PROGRESS` con la anotación de cierre parcial hasta que se retome el trabajo y se documenten las verificaciones y revisiones pendientes.

## Alcance y cambios posteriores al handoff

G06 comprende el menú público, el carrito y el seguimiento (`/m/[codigo]` y `/pedido/[token]`), con dependencia de la vista previa de G05, el pago de G02 y el tablero de G07. Desde el corte del handoff se incorporaron, entre otros, estos comportamientos que deben incluirse en la revisión:

- Nombre del cliente en el pedido público; modalidades configurables de CoDi, efectivo y transferencia, y entrega a domicilio cuando se habilitan. Los pedidos manuales tienen apartado con vencimiento, pagos y abonos registrados por el negocio; el seguimiento distingue pago y preparación. Ver `app/api/m/[codigo]/pedido/route.ts`, `modules/menu/manual-checkout.ts`, `modules/menu/manual-payments.ts` y `modules/menu/tracking.ts`.
- Creación de comandas desde Caja, incluidos productos que no son públicos y pago aún sin método elegido. Las nuevas comandas entran en «Por confirmar» y comparten el seguimiento por token; las acciones y los abonos quedan sujetos al negocio y la sucursal activos. Ver `modules/register/order.ts`, `modules/register/reservation.ts` y `modules/menu/kitchen.ts`.
- Tablero con orden por creación descendente, fecha y hora en zona del negocio y acción manual para compartir el seguimiento por WhatsApp en cada etapa. Si no hay teléfono, se elige destinatario en WhatsApp. No se envía mensaje automáticamente. En pagos manuales el mensaje muestra el saldo calculado; para CoDi informa el estado del pago sin inventar un saldo. Ver `components/menu/kitchen-board.tsx` y `modules/menu/whatsapp.ts`.
- Recuperación de pedidos en el navegador y simulador local restringido a enlaces mock. La evidencia del simulador en `evidence/G06/simulador-local/NOTAS.md` describe su alcance; no acredita conciliación bancaria real.

La SPEC congelada menciona únicamente CoDi, no contempla otros datos de cliente ni métodos y prohíbe el icono QR en el CTA. Las modalidades y campos anteriores son evolución funcional existente que requiere actualizar los criterios de aceptación y contrastar sus decisiones de producto antes de certificar el corte; no debe eliminarse funcionalidad solo para reproducir el documento histórico. Para el icono QR y el total financiero móvil existe una excepción PO registrada en `evidence/G06/review-mobile-pedido/NOTAS.md`: es decorativo y el flujo continúa mediante enlace. Las miniaturas compartidas de 48/56 px tienen excepción PO en `evidence/G06/review-mobile-consistencia/NOTAS.md`.

## Evidencia disponible en el corte anterior y límites

Hay capturas y notas parciales en `evidence/G06/review-mobile/`, `review-mobile-pedido/`, `review-mobile-consistencia/`, `review-desktop-pedido/` y `simulador-local/`. Incluyen revisiones móviles a 320/390, un ajuste de header a 1440 y simulación local. Son evidencia histórica de los estados y versiones indicados en cada nota; **no prueban la aplicación actual en todas las regiones, viewports ni modalidades**, ni acreditan la aprobación independiente. La nota móvil antigua que afirma que seguimiento carece de fotos describe su versión histórica; no debe utilizarse como diagnóstico de la versión actual.

En `ACCEPTANCE_TEST_MATRIX.csv`, los criterios propios G06 figuran ahora `IN_PROGRESS` con referencia a la evidencia parcial. No se asignan `PASS` ni `READY_FOR_REVIEW` sin la evidencia y revisión requeridas.

## Pruebas ejecutadas en el corte anterior

- `npm run check`: exit 0; lint, typecheck y 646 pruebas unitarias/de componentes aprobadas en 83 archivos.
- `npx vitest run --config vitest.db.config.mts modules/menu/menu-order.db.test.ts modules/menu/local-payment.db.test.ts modules/register/register.db.test.ts`: exit 0; 39 pruebas de integración aprobadas en PostgreSQL local. Se usaron las pruebas existentes y datos sintéticos de sus fixtures.
- Estos resultados no sustituyen la revisión en navegador, todas las pruebas de base de datos, una prueba bancaria real ni QA independiente. En este corte no se hicieron capturas nuevas, E2E completos, comparación visual independiente, build de producción ni verificación posintegración. La migración local `0031_premium_nomad` se aplicó durante esta conversación; su aplicación en otros entornos no está acreditada.

## Pendientes identificados en el corte anterior

Esta lista se conserva como trazabilidad; la actualización anterior incorpora la decisión visual y el trabajo realizado después.

1. **Conciliar alcance y criterios.** Documentar los contratos vigentes y sus decisiones para nombre, modalidades, entrega, abonos, vencimiento, recuperación, simulador y pedido originado en Caja. Ajustar la matriz de ejecución para probarlos sin alterar el paquete congelado. Conservar las excepciones PO documentadas y resolver cualquier diferencia visual o funcional no cubierta.
2. **Verificar S19–S21 y preview S18.** La referencia visual vigente es la aprobada por el PO en esta conversación, no una comparación obligatoria con las láminas.  Verificar menú, carrito y seguimiento pendiente/confirmado con fixtures seguros en 320, 390, 768 portrait, 1024 landscape y 1440 según el patrón. Registrar SHA servido, viewport, DPR/zoom, fixture, estado, scroll, capturas y estilos relevantes. Revisar los criterios VIS-026–030 y G06-033–037/043, además de S18 de G05. La evidencia histórica puede orientar, pero no reemplaza la captura del corte actual.
3. **Completar QA funcional y accesibilidad.** Sucursal única/múltiple y cambio con carrito; catálogo y menú; precios y stock cambiantes; agotados y pausas; datos largos; validación de nombre y WhatsApp; doble envío, fallo y recuperación; vista previa sin emisión; token desde otro dispositivo; métodos habilitados y deshabilitados; entrega, anticipos, abonos, vencimiento, cancelación y pago tardío. Verificar teclado, foco, lector, contraste y reflow. Probar en local con mock, sin cobros reales.
4. **Validar contratos cruzados.** Confirmar HR-01/HR-02/HR-05/HR-06 y F04/F05: importes comercial, solicitado y recibido; retorno que no confirma pago; consistencia del carrito y preview; folio distinto del token; pago separado de preparación; pedido desde Caja hasta seguimiento y tablero. AUD-001 figura abierto en el registro transversal y requiere su propia evidencia; las pruebas aquí listadas no cierran ese gate.
5. **Revisión e integración.** Registrar resultados por criterio, corregir P0/P1 y recapturar, obtener revisión independiente y checkpoint del PO cuando corresponda. Después integrar y repetir la evidencia del SHA integrado. G06 no debe marcarse cerrado o integrado verificado antes de satisfacer esos gates. G07 también necesita su revisión propia; su propuesta de detalle lateral permanece como plan pendiente, no como implementación realizada.
