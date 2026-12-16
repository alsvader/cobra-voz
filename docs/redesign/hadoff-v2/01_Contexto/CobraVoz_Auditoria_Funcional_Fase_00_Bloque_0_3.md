# CobraVoz — Inventario y auditoría funcional

**Fase 00 · Preparation & Context · Bloque 0.3 · Corte del 14 de diciembre de 2026**

## 1. Resumen ejecutivo

- El checkout sigue en `main`, en el mismo commit de la auditoría documental. Se localizaron **26 rutas con página, 18 Route Handlers y 72 archivos de prueba**. La única modificación local visible marca dos incidencias como resueltas en `docs/bugs.md`.
- CobraVoz integra cobros por QR, notificación y enlace, Mostrador, múltiples negocios y sucursales, catálogo, Caja, Menú público, seguimiento, Comandas y Ventas. El recorrido de Menú y Comandas ya está en Git. El cierre bancario de ese recorrido no quedó acreditado.
- Se documentaron pagos CoDi reales para Mostrador y Caja y una notificación directa cobrada. La prueba de enlace en un iPhone con Banamex llegó hasta la app bancaria y fue rechazada al confirmar. Para el QR abierto, Santander funcionó y Banamex rechazó el mismo código en los intentos registrados.
- El piloto conserva el importe comercial y liquida **$0.01 MXN** en los instrumentos de importe fijo del adaptador real. Mostrador admite el importe capturado por el cliente en su banco. Ventas distingue importe solicitado de recibido y suma el dinero conciliado.
- Hay dos brechas operativas en pedidos. El servicio que acepta un pedido tardío carece de punto de acceso localizado y el seguimiento público deja de autoactualizarse tras confirmar el pago. En Mostrador, el historial se recupera desde la base, mientras que la conciliación de eventos faltantes del QR abierto quedó sin recorrido localizado.

## 2. Rama, commit y alcance

| Campo | Resultado |
|---|---|
| Checkout | `/Users/alsvader/Documents/Github/cobra-voz` |
| Rama y HEAD | `main` · `dbfb0a227159cff0c3c527b8e384ac4d7eecec23` |
| Último commit | `fix: quitar de Comandas las entregas de días anteriores` · 12 dic 2026, 22:37:12 UTC−06:00 |
| Cambios desde 0.2 | Rango `dbfb0a2..HEAD` vacío e inexistencia de diferencias entre ambos árboles. `origin/main` es la referencia local observada. |
| Copia de trabajo | `docs/bugs.md` modificado sin preparar. Dos casillas pasan de abiertas a marcadas, catálogo de categorías y entregas de días anteriores. Cambios de código correspondientes en `2bfabfa` y `dbfb0a2`. Las casillas carecen de evidencia de ejecución. |
| Inspección | Lectura de árbol, historial, páginas, componentes, APIs, servicios, esquema, migraciones, pruebas y registros del piloto. Se consultaron el registro de fuentes y la auditoría del bloque 0.2. |
| Límites | Sin ejecución de aplicación, pruebas o migraciones. Sin acceso a BD desplegada, trazas del proveedor ni bancos. No se inspeccionaron archivos de entorno ni se modificaron archivos o datos del producto. |

Las rutas de archivos son relativas al checkout. En las tablas, `A/` abrevia `app/(aplicacion)/` y `H/` abrevia `app/api/`. Los endpoints HTTP conservan su ruta real.

### Fuentes y aprobación

| Clave | Documento | Estado documental y evidencia de aprobación |
|---|---|---|
| BASE | `docs/CobraVoz_PRD_v1.0.md` · `docs/CobraVoz_UX_Specification_v1.0.md` · `docs/CobraVoz_Architecture_Specification_v1.0.md` | Aprobados y congelados para el MVP. QR, notificación, enlace y registro presentan notas posteriores. El registro de fuentes deja abierta la equivalencia entre copias del mismo número de versión. |
| NEG | `docs/CobraVoz_PRD_MultiNegocio_v1.0.md` | Propuesto en Git. Aprobación formal de la revisión exacta sin localizar. Incorporación en `f41890b`. |
| SUC | `docs/CobraVoz_PRD_Sucursales_v1.0.md` | Propuesto en Git. Aprobación formal de la revisión exacta sin localizar. Incorporación en `0390df2` y cambios de gestión en `bbcde9c`. |
| CA | `docs/caja_menu/CobraVoz_PRD_01_Catalogo_y_Venta_en_Caja_v0.1.md` | Borrador en Git. Aprobación conversacional registrada en el bloque 0.2. Equivalencia con la revisión aprobada por conciliar. |
| MP | `docs/caja_menu/CobraVoz_PRD_02_Menu_Publico_Pedidos_y_Comandas_v0.1.md` | Borrador en Git. Aprobación conversacional registrada en el bloque 0.2. Equivalencia con la revisión aprobada por conciliar. |
| MF | `docs/caja_menu/CobraVoz_PRD_03_Modo_Fila_v0.1.md` | Aprobado y congelado en el propio documento. |
| LAND | `docs/landing/CobraVoz_Landing_Design_Development_Handoff_v1.0.md` · `docs/landing/DECISIONS.md` | Línea base de landing cerrada. Decisión posterior ACC-01 para acceso. |
| ORDEN | `docs/caja_menu/CobraVoz_Orden_de_Implementacion_v0.1.md` | Plan operativo. El renglón de Menú y Comandas quedó desfasado. |
| PEY | `adapters/pey/README.md` · `README.md` | Documentación técnica y reportes de piloto. Aprobación normativa independiente sin localizar. |
| B02 | [SOURCE_OF_TRUTH.md](https://chatgpt.com/library?file_id=libfile_2d7959f70ad48191a30b7a1b7527f04b&account_id=personal) · [CobraVoz_Auditoria_Documental_Fase_00_Bloque_0_2.md](https://chatgpt.com/library?file_id=libfile_89afce612c908191ae74113cc8987718&account_id=personal) | Fuentes congeladas por instrucción del usuario. Se conservan los estados históricos que declaran sus propios archivos. |

## 3. Inventario funcional por dominio

Los códigos **CV-** identifican capacidades y se mantienen aunque cambie su estado. El estado documental y la aprobación de cada referencia se resuelven en la tabla anterior. La evidencia de validación por ID aparece en la sección 4. **Hecho de código** significa que el recorrido o control se encontró en HEAD. Las inferencias y límites se indican expresamente.

### Identidad y acceso, negocios y sucursales

| ID | Capacidad y actor | Acceso y evidencia de código | Documento | Dependencia, regla u observación |
|---|---|---|---|---|
| CV-ID-01 | Entrar y salir con correo y contraseña · comerciante | `/acceso`, `/configuracion`. `app/(auth)/acceso/actions.ts`, `components/auth/login-form.tsx`, `A/configuracion/actions.ts` | BASE · A01 | Supabase Auth. Siguiente restringido a rutas privadas propias. Cierre de sesión desde Configuración. |
| CV-ID-02 | Registrar cuenta y negocio inicial · aspirante | `/registro`. `app/(auth)/registro/actions.ts`, `modules/identity/register.ts`, `adapters/auth/admin.ts` | BASE, PEY | Usa cuenta receptora compartida configurada para el piloto. Crea vínculo y preferencias. Compensa el alta de Auth ante fallo de persistencia. |
| CV-ID-03 | Proteger vistas y APIs en contexto del comerciante · sistema | `proxy.ts`, `lib/routes.ts`, `modules/identity/{session,guards,api,merchant-access}.ts` | BASE · arquitectura, NEG, SUC | Proxy de sesión y verificación en servidor. Contexto deriva usuario, negocio y sucursal. Mutaciones privadas vía API verifican origen. |
| CV-NEG-01 | Agregar, listar y seleccionar negocios · comerciante | `/negocios`, `/negocios/nuevo`. `A/negocios/actions.ts`, `modules/identity/{register,merchant-access}.ts` | NEG · CU-MN-01–04 | Membresía y negocio activo. Cambiar contexto redirige fuera del detalle de cobro o venta. La cuenta receptora del piloto puede compartirse. |
| CV-NEG-02 | Renombrar, deshabilitar y reactivar negocios · comerciante | `/negocios`. `A/negocios/actions.ts`, `components/merchant/managed-entity-row.tsx`, `modules/identity/merchant-access.ts` | NEG · `bbcde9c` para la extensión de gestión | Conserva historial. Hay protección contra dejar la cuenta sin negocio habilitado. |
| CV-SUC-01 | Crear y elegir sucursal, incluida Principal inicial · comerciante | `/sucursales`, `/sucursales/nuevo`, selectores contextuales. `A/sucursales/actions.ts`, `modules/branches/service.ts` | SUC · CU-SU-01–05 | Activa por vínculo del usuario con el negocio. Sucursales del negocio activo. Los cobros existentes conservan su sucursal. |
| CV-SUC-02 | Renombrar, deshabilitar y reactivar sucursales · comerciante | `/sucursales`. `A/sucursales/actions.ts`, `components/merchant/managed-entity-row.tsx` | SUC · `bbcde9c` para la extensión de gestión | Rechaza nombres duplicados y deshabilitar la última habilitada. Si se deshabilita la activa se selecciona otra disponible. |

### Cobros y pagos

| ID | Capacidad y actor | Acceso y evidencia de código | Documento | Dependencia, regla u observación |
|---|---|---|---|---|
| CV-COB-01 | Capturar importe por voz y corregirlo · comerciante | `/inicio` → `/cobro/confirmar`. `POST /api/voice/transcribe`. `components/charge/voice-capture.tsx`, `modules/voice/{service,parse-amount}.ts`, `adapters/speech/transcribe.ts` | BASE · UF-01/02/05 | MediaRecorder, transcripción OpenAI y parser. Tope de grabación en UI de 15 s. Requiere permiso y confirmación explícita. |
| CV-COB-02 | Capturar o confirmar importe, concepto y referencia · comerciante | `/cobro/confirmar`. `components/charge/confirm-amount-screen.tsx`, `modules/charges/{amount,schemas,service}.ts` | BASE · P02, `31a4f8b` y `200da69` | Centavos enteros y validación de servidor. Concepto opcional. Referencia numérica opcional para QR y notificación, con verificación de referencias vigentes. |
| CV-COB-03 | Emitir QR de importe fijo · comerciante/cliente | `POST /api/charges` → `/cobro/[id]`. `H/charges/route.ts`, `modules/charges/service.ts`, `adapters/pey/real.ts` | BASE, PEY | Instrumento CoDi con vigencia, idempotencia y estado incierto ante fallo de emisión. Importe bancario de un centavo en el piloto real. Caja reutiliza el flujo. |
| CV-COB-04 | Solicitar notificación CoDi · comerciante/cliente | Método de P02 y seguimiento en P03. `POST /api/charges`. `modules/charges/{phone,phone-hash,service}.ts`, `adapters/pey/real.ts` | BASE · nota posterior, PEY, `d2d10ec` | Celular válido y aprobación en banco. La ficha de cobro persiste hash y últimos cuatro dígitos. |
| CV-COB-05 | Generar y compartir enlace Pey · comerciante/cliente | P02/P03, `/enlace/pago-completado` y `/enlace/pago-cancelado`. `components/charge/payment-link-card.tsx`, `modules/charges/{service,return-urls}.ts` | BASE · nota posterior, PEY, `5f88bee` | Conserva instrumento y referencia. El retorno muestra el resultado del recorrido de navegación. La acreditación llega por evidencia del servidor. |
| CV-COB-06 | Consultar, recuperar y cerrar localmente un cobro · comerciante | `/inicio`, `/cobro/[id]`. `GET /api/charges/[id]`, `POST /api/charges/[id]/close` y `POST /api/charges/[id]/reconcile`. `components/charge/{charge-screen,charge-view}.tsx` | BASE · P03, UF-03/04/07 | Recuperación por ID y avisos de no confirmados. Cierre local idempotente. El instrumento puede recibir un pago válido posterior. |
| CV-COB-07 | Verificar webhook e imputar evidencia · Pey/sistema | `POST /api/webhooks/pey`. `lib/security/standard-webhooks.ts`, `modules/payments/{schema,service}.ts` | BASE · arquitectura, PEY | Firma sobre cuerpo crudo, validación del instrumento y de los campos aplicables al método. Incidencias ante discrepancias. Dedupe de entrega y transacción. |
| CV-COB-08 | Conciliar cobros por consulta y pasada programada · sistema/comerciante | `POST /api/charges/[id]/reconcile`, `GET /api/internal/reconcile`. `modules/payments/reconcile.ts`, `scripts/db/schedule-reconcile-cron.sql` | BASE · arquitectura, PEY | Consulta a Pey, límite e intervalo de reconsulta y tratamiento de vencidos recientes. Cron protegido y previsto cada cinco minutos. Instalación y ejecución desplegada sin verificar. |
| CV-COB-09 | Confirmar visualmente y anunciar pago verificado · comerciante | P03, `components/charge/{charge-screen,charge-view,speech-unlock}.tsx`, `adapters/speech/announce.ts` | BASE · UF-03 y RN de confirmación | Voz del navegador, preferencia del comercio y ventana abierta. Carga/reapertura recupera estado en servidor. |

### Modo fila

| ID | Capacidad y actor | Acceso y evidencia de código | Documento | Dependencia, regla u observación |
|---|---|---|---|---|
| CV-MF-01 | Emitir, recuperar e imprimir QR abierto de la sucursal · comerciante/cliente | `/mostrador`. `A/mostrador/page.tsx`, `modules/counter/service.ts`, `adapters/pey/real.ts` | MF, SUC, PEY, `1c8258f` | Un QR persistido por sucursal, `amount: 0` y `expiration: 0`. El cliente indica el importe. Emisión incierta queda sin reemisión automática. Hay impresión del navegador. |
| CV-MF-02 | Registrar pagos múltiples y avisarlos en cola · comerciante/sistema | `/mostrador`, `GET /api/counter-qr/payments` y webhook Pey. `components/counter/{counter-screen,payment-toast}.tsx`, `modules/payments/service.ts` | MF · MF-01–07, `2890f51` | Cuenta, referencia y QR atribuyen a su sucursal. Transacciones diferentes pueden tener igual importe. Lista reciente de cinco pagos, aviso visual y activación explícita del audio. |
| CV-MF-03 | Recuperar historial de terminal y eventos faltantes · comerciante/sistema | `/mostrador`, `GET /api/counter-qr/payments`. `modules/counter/service.ts`, `components/counter/counter-screen.tsx` | MF · recuperación | Reapertura y foco recuperan pagos persistidos. La carga inicial marca como vistos los pagos cargados. En la misma pestaña, la vuelta al foco puede anunciar pagos que aún no estaban en la lista anterior. Los errores de red en el polling no muestran un estado explícito de recuperación. En el handler de consulta y la pasada programada no se localizó una importación de transacciones faltantes del QR estático desde Pey. |
| CV-MF-04 | Simular pagos del mostrador · operador local | `POST /api/counter-qr/test-payment`. `modules/counter/{service,local-test}.ts` | PEY, MF · práctica de validación | Restringido a entorno local permitido y QR simulado. Pasa por servicios de registro de evidencia. |

### Catálogo, inventario y Caja

| ID | Capacidad y actor | Acceso y evidencia de código | Documento | Dependencia, regla u observación |
|---|---|---|---|---|
| CV-CAT-01 | Gestionar ficha, precio base, artículo o combo y archivo · comerciante | `/productos`, `/productos/nuevo`, `/productos/[id]`. `A/productos/actions.ts`, `components/catalog/product-form.tsx`, `modules/catalog/service.ts` | CA · catálogo, `5f93bc9` | Ficha compartida por negocio. Acción de restauración en ficha archivada, accesible por su ID. El combo es tipo de producto. |
| CV-CAT-02 | Crear y renombrar categorías reutilizables · comerciante | `/productos/categorias` y formulario de ficha. `A/productos/categorias/actions.ts`, `components/catalog/category-desk.tsx`, `drizzle/0020_product_categories.sql` | CA · categorías. Extensión en `docs/bugs.md` y `2bfabfa` | Catálogo por negocio. Formulario sugiere categorías y puede crear una al guardar. Especificación formal del incremento sin localizar. |
| CV-CAT-03 | Cargar y servir una foto compartida · comerciante/cliente | Ficha y menú. `GET /api/productos/[id]/foto` y `GET /api/m/[codigo]/foto/[productId]`. `A/productos/actions.ts`, `adapters/storage/product-photos.ts`, `modules/menu/service.ts` | CA · CA-01, `7b91d9c` y `230a58b` | Supabase Storage privado. Handler comercial verifica contexto. Handler público limita las imágenes a oferta públicamente elegible. |
| CV-CAT-04 | Asignar oferta, precio y disponibilidad por sucursal · comerciante | Ficha del producto. `A/productos/[id]/page.tsx`, `A/productos/actions.ts`, `modules/catalog/service.ts` | CA · CA-01, MP para visibilidad pública | Asignar o retirar de sucursal. Precio base u override, disponible/agotado y visible al público. |
| CV-CAT-05 | Activar conteo y ajustar existencias por sucursal · comerciante | Ficha → Sucursales → Contar unidades y Ajustar cantidad. `A/productos/[id]/page.tsx`, `A/productos/actions.ts`, `modules/catalog/service.ts` | CA · existencias y ajustes | Ajustes con motivo e historial. Se muestran unidades en mano y reservadas. El bug abierto puede referirse a otro punto del flujo. |
| CV-CAJ-01 | Armar, corregir y cancelar carrito previo al cobro · operador | `/caja`. `components/register/register-cart.tsx` | CA · CA-12/13 | Busca productos, modifica cantidades, calcula total y confirma descarte del carrito. Cancelar antes de cobrar no emite instrumento. |
| CV-CAJ-02 | Cobrar en Caja y conservar renglones y métricas · operador | `POST /api/caja/checkout` → P03 y detalle en Ventas. `modules/register/checkout.ts`, `adapters/db/schema/sales.ts` | CA · CA-02 y medición, `5f93bc9` y `7b91d9c` | Servidor valida precio, stock y sucursal. Guarda instantáneas, idempotencia, tiempo al QR y correcciones. Total comercial separado del centavo. |
| CV-CAJ-03 | Reservar, consumir o liberar inventario · sistema | Checkout Caja y Menú, webhook y cron. `modules/register/{checkout,reservation,review}.ts` | CA · CA-03–11, MP · MP-06/07 | Reserva de diez minutos para ítems con conteo. Salida transaccional, reconsulta antes de liberar. Respuesta incierta puede conservarla. Segundo pago y pago tardío quedan en revisión sin descontar otra vez. |

### Menú público, pedidos y Comandas

| ID | Capacidad y actor | Acceso y evidencia de código | Documento | Dependencia, regla u observación |
|---|---|---|---|---|
| CV-MEN-01 | Publicar, pausar y previsualizar por sucursal · comerciante | `/productos/menu`, `/productos/menu/vista`. `A/productos/menu/actions.ts`, `components/menu/menu-link-qr.tsx`, `modules/menu/service.ts` | MP · MP-01/05, `c132280` | Un enlace y QR del negocio. Tipo menú/catálogo, teléfono general, dirección y contacto por sucursal, con pausa independiente. |
| CV-MEN-02 | Navegar oferta y cambiar sucursal del carrito · cliente | `/m/[codigo]`. `components/menu/public-menu.tsx`, `modules/menu/service.ts` | MP · MP-01/05/06/11 | Sin cuenta. Cero sucursales muestra indisponibilidad, una abre directo, varias permiten elegir. Cambio con carrito pide confirmar vaciado. Oferta por sucursal y pausa limitan el checkout. |
| CV-PED-01 | Crear pedido con WhatsApp obligatorio y cobrar por enlace · cliente | `POST /api/m/[codigo]/pedido` → `/pedido/[token]` → Pey. `H/m/[codigo]/pedido/route.ts`, `modules/register/checkout.ts` | MP · MP-02/03/06/11/12 | Valida teléfono, sucursal publicada, precio y unidades. Crea folio y token antes de abrir el enlace. Un reintento con la clave retenida recupera el intento. La variante Menú genera enlace. |
| CV-PED-02 | Recuperar, compartir y seguir pedido · cliente | `/pedido/[token]`, «Ver mi último pedido» desde `/m/[codigo]`. `modules/menu/{tracking,whatsapp}.ts`, `components/menu/{order-status,order-poll,public-menu}.tsx` | MP · MP-04/08/09 | Token distinto del folio y guardado local del último pedido. Copia de enlace y WhatsApp prellenado tras pago al número de sucursal o general. La carga obtiene etapa vigente. El polling se detiene al quedar pagado. |
| CV-COM-01 | Abrir una comanda al conciliar el pedido y avanzar entrega · operador/sistema | `/comandas`, `POST /api/comandas`. `modules/menu/kitchen.ts`, `components/menu/kitchen-board.tsx` | MP · MP-02/03/04/05, `c132280` y `dbfb0a2` | Origen Menú y sucursal activa. Confirmado → En preparación o Listo → Entregado. La etapa es independiente del pago. Entregados se limitan al día comercial. |
| CV-COM-02 | Preparar aviso de pedido listo por WhatsApp · operador | `/comandas`. `components/menu/kitchen-board.tsx`, `modules/menu/whatsapp.ts` | MP · MP-10 | Usa el número del pedido. El operador abre el chat y decide el envío. CobraVoz no envía automáticamente. |
| CV-COM-03 | Aceptar pedido pagado tarde y volver a asignar stock · operador/sistema | `acceptReviewedMenuOrder` en `modules/menu/kitchen.ts`. Invocación en `modules/menu/menu-order.db.test.ts` | MP · MP-07 | Existe lógica que descuenta si hay unidades y pasa a Confirmado. No se localizó invocación desde UI, API o acción. El tablero ordinario excluye pendientes. |
| CV-COM-04 | Enviar una venta de Caja a preparación · operador | `/caja` y `/comandas` son los accesos previstos. `modules/menu/kitchen.ts` filtra origen `menu` | MP · Comandas y pedidos por sucursal, `docs/bugs.md` | Función documentada sin control de Caja, entrada al tablero ni recorrido localizado. |
| CV-PED-03 | Ofrecer QR y notificación como alternativas del pedido · cliente | `/m/[codigo]`, `POST /api/m/[codigo]/pedido` y `modules/register/checkout.ts` inspeccionados | MP · opciones a evaluar | Existen en el cobro general. En checkout público la elección de método queda restringida al enlace de Pey. |

### Ventas, configuración y capacidades adicionales

| ID | Capacidad y actor | Acceso y evidencia de código | Documento | Dependencia, regla u observación |
|---|---|---|---|---|
| CV-VEN-01 | Consultar total diario e historial con filtros · comerciante | `/inicio`, `/ventas`, `GET /api/sales` y `GET /api/sales/summary`. `modules/sales/{service,filter,business-day}.ts` | BASE · P01/P04, SUC | Total de pagos conciliados por día comercial. Listado con período, estado y paginación de diez. Pantalla alterna alcance de sucursal/negocio cuando aplica. Las APIs resumen y listan por negocio. |
| CV-VEN-02 | Consultar detalle de movimiento y datos del piloto · comerciante | `/ventas/[id]`. `A/ventas/[id]/page.tsx`, `modules/sales/service.ts` | BASE · A03, CA, MP | Identifica importe solicitado/recibido cuando aplica, referencias, origen y renglones. Datos de Caja y revisión quedan en historial. Detalle autorizado por negocio. |
| CV-CFG-01 | Gestionar nombre y preferencia de audio · comerciante | `/configuracion`. `PATCH /api/merchant`, `GET/PATCH /api/preferences`. `components/settings`, `modules/preferences/service.ts` | BASE · A02 | Preferencia persistida por negocio. Los accesos de gestión enlazan a negocios, sucursales, productos y categorías. |
| CV-PUB-01 | Descubrir el producto y entrar al piloto · visitante | `/`. `app/(landing)/page.tsx`, `components/landing/{landing-page,content,mobile-navigation,site-footer}.tsx` | LAND · ACC-01, PEND-01/02 | Landing con navegación, FAQ y CTA de acceso. También publica tarjeta social `app/opengraph-image.tsx`. Contacto y privacidad tienen pendientes documentales. |
| CV-PWA-01 | Instalar como PWA y mostrar aviso sin red · visitante/comerciante | `app/manifest.ts`, `components/pwa/service-worker-registration.tsx`, `public/{sw.js,offline.html}` | BASE · UX/arquitectura y PEY · README | El fallback informa que hace falta conexión. La operación de cobro depende de sesión, backend y proveedor. |

## 4. Matriz de estado de funcionalidades

**I** Implementada según inspección estática. **P** Parcial. **Pend.** Requisito sin implementación localizada. **F** Propuesta futura. **NV** Resultado no verificable con las fuentes disponibles. Los códigos **EV** remiten a la sección 8. «Prueba presente» significa que se leyó el código de la prueba, con independencia de su ejecución.

| ID | Documento/aprobación | Implementación | Evidencia de validación localizada |
|---|---|---|---|
| CV-ID-01 | BASE | I | EV-08, prueba presente. |
| CV-ID-02 | BASE, PEY | I | EV-08, prueba presente. |
| CV-ID-03 | BASE, NEG, SUC | I | EV-08, prueba presente. Cobertura por alcance explícito. |
| CV-NEG-01 | NEG | I | EV-08, prueba presente. |
| CV-NEG-02 | NEG y Git | I | EV-08, evidencia histórica de ejecución específica no localizada. |
| CV-SUC-01 | SUC | I | EV-04 recorrido de oferta entre dos sucursales, EV-08 pruebas presentes. |
| CV-SUC-02 | SUC y Git | I | EV-08, prueba presente. |
| CV-COB-01 | BASE | I | EV-13. Precisión en comercio ruidoso NV. |
| CV-COB-02 | BASE y Git | I | EV-13, pruebas presentes. |
| CV-COB-03 | BASE, PEY | I | EV-04 banco real de QR en Caja, EV-06 cobertura para cobro general. |
| CV-COB-04 | BASE, PEY | I | EV-03 liquidación real de notificación, EV-06 pruebas presentes. |
| CV-COB-05 | BASE, PEY | I | EV-03 llegada a banca y rechazo al aceptar, EV-06 confirmación simulada. Liquidación de esa prueba rechazada. |
| CV-COB-06 | BASE | I | EV-06, pruebas presentes de recuperación, cierre local y pago tardío. |
| CV-COB-07 | BASE, PEY | I | EV-07, pruebas presentes. Pagos reales documentados sin trazas crudas verificadas en este corte. |
| CV-COB-08 | BASE, PEY | I | EV-07; cron desplegado NV. |
| CV-COB-09 | BASE | I | EV-13, pruebas presentes. EV-01 corresponde a la cola de Mostrador. |
| CV-MF-01 | MF, SUC, PEY | I | EV-02, banco real con compatibilidad acotada. |
| CV-MF-02 | MF, Git | I | EV-01 simulado ejecutado, EV-02 recepción real reportada, EV-07 pruebas presentes. |
| CV-MF-03 | MF | P | EV-06/07. Recuperación de un webhook perdido del QR abierto NV. |
| CV-MF-04 | PEY, MF | I | EV-01 ejecución simulada reportada, EV-06 pruebas presentes. |
| CV-CAT-01 | CA | I | EV-04 recorrido parcial de fichas, EV-09 pruebas presentes. |
| CV-CAT-02 | CA parcial, registro de bug y Git | I | EV-09. Casilla local marcada, ejecución específica NV. |
| CV-CAT-03 | CA | I | EV-04 foto verificada en dos sucursales en local. |
| CV-CAT-04 | CA, MP | I | EV-04 oferta en sucursales y EV-09 pruebas presentes. |
| CV-CAT-05 | CA | I | EV-09 pruebas presentes y discrepancia con incidencia abierta. |
| CV-CAJ-01 | CA | I | EV-04 cancelación previa ejecutada en navegador. |
| CV-CAJ-02 | CA | I | EV-04 venta real de $130.00 liquidada por $0.01 y métricas documentadas. |
| CV-CAJ-03 | CA, MP | I | EV-05 base y proveedor simulado reportados. Concurrencia bancaria real NV. |
| CV-MEN-01 | MP | I | EV-10 pruebas presentes. |
| CV-MEN-02 | MP | I | EV-10 pruebas presentes. |
| CV-PED-01 | MP | I | EV-10 prueba de base con proveedor simulado. Liquidación bancaria de pedido NV. |
| CV-PED-02 | MP | P | EV-10 pruebas de interfaz y WhatsApp. Seguimiento postpago se actualiza al volver a consultar. |
| CV-PED-03 | MP | F | Evaluación bancaria pendiente. |
| CV-COM-01 | MP, Git | I | EV-10 pruebas presentes. Casilla de entregas previas marcada localmente. |
| CV-COM-02 | MP | I | EV-10 pruebas de generación de enlaces. Envío/recepción real NV. |
| CV-COM-03 | MP | P | EV-10 prueba llama directo al servicio. Recorrido autorizado de operador pendiente. |
| CV-COM-04 | MP, bugs | Pend. | Sin implementación ni evidencia funcional localizada. |
| CV-VEN-01 | BASE, SUC | I | EV-04 vista de venta real, EV-08 pruebas presentes. Alcance del API es el negocio. |
| CV-VEN-02 | BASE, CA, MP | I | EV-04 detalle real de Caja, EV-08 pruebas de base. |
| CV-CFG-01 | BASE | I | EV-08 pruebas presentes. |
| CV-PUB-01 | LAND | I | EV-11 pruebas presentes. Acciones de contacto y privacidad pendientes según LAND. |
| CV-PWA-01 | BASE, PEY | I | EV-11 pruebas presentes. Instalación y funcionamiento en dispositivos del piloto NV. |
| CV-FUT-01–08 | MF, CA, MP, LAND, bugs | Pend. o F | Véase sección 9. Se excluyen del conteo de capacidades de la sección 3. |


## 5. Inventario de pantallas y estados

`app/layout.tsx` provee la estructura raíz y el registro de la PWA. `app/(landing)/layout.tsx` contiene el área pública de marketing. `app/(aplicacion)/layout.tsx` monta el desbloqueo de síntesis de voz. La protección de datos se aplica en las páginas y Server Actions mediante guardas. `components/sales/app-nav.tsx` da acceso a Inicio, Comandas y Ventas donde se monta. P02 y P03 usan un recorrido de cobro dedicado. Los controles contextuales abren Negocios y Sucursales desde pantallas operativas.

Cada ruta de página se corresponde con su `page.tsx` bajo el segmento indicado. La tabla reúne las 26 rutas y las vistas funcionales adicionales que comparten ruta.

| Área y vista | Ruta / componente o archivo | Estados, vistas y controles identificados |
|---|---|---|
| Pública · landing | `/` · `app/(landing)/page.tsx` | Hero, Cómo funciona, Beneficios, Confianza, Pequeños negocios, FAQ plegable, CTA, footer, navegación móvil abierta/cerrada. |
| Pública · retorno de enlace | `/enlace/pago-completado` y `/enlace/pago-cancelado` · `app/enlace` | Dos retornos informativos. La página de seguimiento propia de un pedido tiene retorno distinto. |
| Autenticación · acceso | `/acceso` · `components/auth/login-form.tsx` | Inicio de sesión, enviando, credenciales inválidas, límite o conexión, sesión expirada, sin comercio, retorno a ruta privada válida. |
| Autenticación · alta | `/registro` · `components/auth/register-form.tsx` | Alta con nombre del negocio, correo y contraseña. Validación, envío, errores de registro y redirección a Inicio. |
| Comerciante · Inicio | `/inicio` · `A/inicio/page.tsx` | Carga, contexto de negocio/sucursal, cobro manual o por voz, accesos a Caja y Mostrador, resumen, recientes y avisos de cobros sin confirmar. La voz informa reposo, escucha, proceso, detección o fallo, permiso y falta de servicio. |
| Negocios · lista y alta | `/negocios` y `/negocios/nuevo` | Activo, disponible y deshabilitado. Cambio de contexto, edición en fila, alta con validación y confirmación de deshabilitar. |
| Sucursales · lista y alta | `/sucursales` y `/sucursales/nuevo` | Activa, inicial y deshabilitada. Cambio de contexto, edición en fila, alta con validación y confirmación de deshabilitar. |
| Cobros · P02 | `/cobro/confirmar` · `components/charge/confirm-amount-screen.tsx` | Captura o importe precargado, corrección, método QR/notificación/enlace, concepto y campos según método, envío, error, regreso. |
| Cobros · P03 | `/cobro/[id]` · `components/charge/{charge-screen,charge-view}.tsx` | Carga, no encontrado, generación, espera con instrumento y vigencia, pago confirmado, expiración, cierre local, emisión incierta e incidencia. Reconsulta, error de conexión y diálogo de cierre. |
| Modo fila · terminal | `/mostrador` · `components/counter/counter-screen.tsx` | Preparando, listo, sin configuración/cuenta o incierto, cambio de sucursal, sin pagos/pagos recientes, confirmación visual, activar sonido/sonido activado, impresión y simulación local con error. |
| Caja · carrito | `/caja` · `components/register/register-cart.tsx` | Sin productos, búsqueda, carrito vacío/con artículos, límite de unidades, total, corrección por datos desactualizados, procesando o error, confirmar cancelación y salto a P03. |
| Catálogo · lista | `/productos` | Carga, vacío, lista y acceso a alta, categorías y publicación. |
| Catálogo · alta y ficha | `/productos/nuevo` y `/productos/[id]` | Alta, edición, foto, tipo, categoría, precio, ofertas asignadas o no, disponible/agotado, activar conteo, stock reservado, ajuste e historial, archivar/restaurar y ficha inexistente. |
| Catálogo · categorías | `/productos/categorias` | Lista, vacío, alta, renombrado y fallos. |
| Publicación · configuración y vista previa | `/productos/menu` y `/productos/menu/vista` | Enlace y QR públicos, menú/catálogo, contactos, dirección, sucursal publicada/pausada, vista previa autenticada de la oferta y vista inexistente. |
| Pública · menú y carrito | `/m/[codigo]` · `components/menu/public-menu.tsx` | Código inexistente, indisponible sin sucursales publicadas, elección de sucursal, oferta activa o pausada, agotados, carrito vacío/con artículos, cambio de sucursal con diálogo, WhatsApp inválido, checkout en curso, oferta desactualizada y último pedido. |
| Pública · seguimiento | `/pedido/[token]` · `components/menu/{order-status,order-poll}.tsx` | Carga, token inexistente, pago pendiente/confirmado/en revisión, etapas de preparación y entrega, continuar al pago cuando hay enlace y falta confirmación, copiar y abrir WhatsApp cuando corresponde. Vencido y cerrado se presentan como «Pago pendiente». |
| Operación · Comandas/Pedidos | `/comandas` · `components/menu/kitchen-board.tsx` | Carga, columnas o pestañas, etapa vacía, tarjetas confirmadas/en preparación/listas/entregadas, error al avanzar y aviso manual de listo. |
| Ventas · resumen e historial | `/ventas` | Día comercial, filtro por alcance cuando aplica, período, corte de mes, estado, paginación, vacío y movimientos pendientes, pagados o con incidencias. |
| Ventas · detalle | `/ventas/[id]` | Carga, movimiento inexistente, estado, datos de cobro, referencia, importe solicitado y recibido, renglones y métricas según origen. |
| Configuración · negocio y preferencias | `/configuracion` | Carga, datos y nombre de negocio, edición, audio activado/desactivado y error de guardado, accesos de gestión y cerrar sesión. |
| PWA · fuera de línea | `/offline.html` · `public/sw.js` | Fallback informativo para navegación sin conexión. `/manifest.webmanifest` e íconos soportan la instalación. |

Los diálogos confirmatorios propios localizados son cierre local de cobro, cancelación de carrito, cambio de sucursal que vacía el carrito público y deshabilitación de negocio/sucursal. Se usa `components/ui/confirm-dialog.tsx`. Las páginas con `Suspense` declaran esqueletos de carga. La inspección no encontró convenciones `app/**/error.tsx` o `app/**/not-found.tsx` propias en HEAD. Hay llamadas a `notFound()` y estados vacíos específicos.

## 6. Dependencias funcionales y autorización

| Relación | Flujo y límites |
|---|---|
| Identidad → negocio → sucursal | Supabase Auth → `merchant_users` → `merchants` / `branches`. La membresía y selección activa resuelven el contexto. `modules/identity/api.ts` devuelve 401 o 403 y controla origen en mutaciones privadas. Páginas y acciones privadas resuelven contexto en servidor. |
| Separación de datos | `adapters/db/schema/{merchants,billing,catalog,sales}.ts` define claves y RLS. `drizzle/0001_revoke_public_api_access.sql` y migraciones de incrementos revocan accesos directos aplicables. La implementación usa filtros de negocio y, donde corresponde, sucursal. Configuración efectiva de privilegios en el despliegue NV. |
| Catálogo → stock → Caja y Menú | `products` y `product_categories` pertenecen al negocio. `branch_offers` contiene precio efectivo, disponibilidad, conteo y flags públicos. `stock_adjustments` registra motivos. Checkout recalcula precio, valida oferta y reserva con transacción. Foto compartida con entrega autenticada o pública filtrada. |
| Caja/Menú → cobro → conciliación → Ventas | `sale_orders` y `sale_lines` guardan renglones, origen, total y estado de reserva. El checkout llama `createCharge`, que vincula `charges` con `codi_qrs`, `codi_notifications` o `payment_links`. El servicio de pagos registra `payment_events`, `payments` e incidencias. `modules/sales/service.ts` cruza instrumentos y movimientos conciliados. |
| Mostrador → pagos por sucursal | `counter_qrs` se asocia a negocio/sucursal. El webhook aplica la vinculación persistida y crea un movimiento por transacción. Consulta de pantalla filtra por sucursal activa y detecta cambio de contexto. |
| Pedido público → Comandas y seguimiento | El código público resuelve negocio. El checkout comprueba que la sucursal enviada pertenezca al negocio, esté habilitada/publicada y acepte pedidos. `tracking.ts` carga por token aleatorio de 16 bytes generado en checkout. La proyección pública evita exponer el contacto del cliente y las referencias bancarias internas. Pago conciliado llama `openMenuComanda`. `POST /api/comandas` avanza por negocio/sucursal del contexto. |
| Cobro y detalle dentro del negocio | P03, API de cobro por ID y detalle de Ventas autorizan por negocio activo. Mostrador y Comandas usan sucursal activa. `/ventas` permite alcance de negocio en el contexto previsto y los GET de Ventas son de negocio. Estos límites reflejan alcances diferentes en código. |
| Integraciones y ejecución | Pey real/simulado para instrumentos y conciliación. Supabase Auth/Storage y PostgreSQL/Drizzle para identidad, archivos y datos. OpenAI para audio a texto y síntesis del navegador para avisos. WhatsApp mediante enlace prellenado. Supabase Cron previsto para conciliación automática y revisión de reservas. |

**Índice de APIs.** Los 18 Route Handlers cubren `POST /api/voice/transcribe`, `POST /api/charges`, `GET /api/charges/[id]`, `POST /api/charges/[id]/close`, `POST /api/charges/[id]/reconcile`, `GET /api/counter-qr/payments`, `POST /api/counter-qr/test-payment`, `POST /api/caja/checkout`, `GET /api/productos/[id]/foto`, `GET /api/m/[codigo]/foto/[productId]`, `POST /api/m/[codigo]/pedido`, `POST /api/comandas`, `GET /api/sales`, `GET /api/sales/summary`, `PATCH /api/merchant`, `GET/PATCH /api/preferences`, `POST /api/webhooks/pey` y `GET /api/internal/reconcile`. Publicación y gestión de catálogo usan Server Actions. `GET/PATCH /api/preferences` cuenta como un archivo. El webhook usa firma y el cron usa credencial de servicio, con independencia de la sesión de comerciante.

## 7. Diferencias entre documentación e implementación

| ID | Tipo | Hecho verificado y alcance |
|---|---|---|
| DIF-01 | Documentada e implementada | BASE, MF y CA se reflejan en cobros, QR abierto, Caja, stock y Ventas. NEG/SUC se reflejan en gestión y contexto aunque sus encabezados dicen «Propuesto». |
| DIF-02 | Documento operativo desfasado | ORDEN dice Menú y Comandas pendiente. `c132280` lo integra, `2cca507` modifica sesión de menú y `dbfb0a2` filtra entregas anteriores. Bank checkout de pedido sin acta localizada. |
| DIF-03 | Documentada y parcial | MF describe conciliación de eventos faltantes del QR abierto. `GET /api/counter-qr/payments` lista pagos persistidos y `reconcilePending` trabaja sobre cobros. No se localizó un recorrido para importar eventos omitidos de QR estático. |
| DIF-04 | Documentada y parcial | MP requiere tratar pago tardío con decisión de surtido. Existe `acceptReviewedMenuOrder` con prueba directa. Sin entrada de operador localizada. El estado en revisión sí tiene representación. |
| DIF-05 | Documentada y parcial | MP prevé que el cliente consulte el progreso. La carga de `/pedido/[token]` lee el estado vigente y el polling de cuatro segundos solo se activa durante estados de espera. Con la página ya pagada, la actualización automática de entrega carece de activación. |
| DIF-06 | Documentada, pendiente o propuesta | MP prevé entrada de Caja a preparación y evalúa QR/notificación para pedidos. Tablero y checkout de Menú implementan origen Menú y enlace. CA pospone el total comercial en el banco. |
| DIF-07 | Implementada con especificación incompleta | Catálogo reutilizable de categorías en `2bfabfa` y `drizzle/0020_product_categories.sql`. CA define la categoría de la ficha, con alcance de gestión independiente documentado en el registro de incidencias, el código y sus pruebas. |
| DIF-08 | Documentos potencialmente obsoletos | BASE mezcla importe autorizado y centavo. P02 enumera dos métodos en la tabla, con nota posterior de Enlace. Los planes NEG/SUC describen el punto de partida anterior a los incrementos. |
| DIF-09 | Incidencias potencialmente obsoletas | `docs/bugs.md` pide Standard Webhooks y cantidad de inventario. El handler ya aplica firma y la ficha tiene conteo/ajuste por sucursal. Falta aclarar si los pendientes apuntan a otro contrato o a otra ubicación del control. |
| DIF-10 | Validación distinta por instrumento | MP pide verificar cuenta o credencial autorizada, método, referencia e importe. En `modules/payments/service.ts`, QR/notificación comparan cuenta y referencia. Enlace se busca por ID de proveedor, compara importe/base con excepción de centavo y contrasta `chargeId` cuando viene informado. La consulta de enlace autenticada construye evidencia con `chargeId` nulo. La equivalencia de estas validaciones con todo el criterio MP requiere evidencia del contrato y del banco del piloto. |
| DIF-11 | Implementada sin evidencia bancaria localizada | Checkout de Menú, conciliación simulada y comanda única están en Git. No se localizó comprobante de liquidación bancaria del pedido ni evidencia de operación completa en un banco. |
| DIF-12 | Implementada con restricciones de presentación | El estado público etiqueta expirado/cerrado como pendiente. El servicio de seguimiento entrega el enlace de checkout solo en estado `waiting_payment`, por lo que esos estados no muestran la acción de continuar. MP-08 requiere verificar la recuperación del pedido y sus mensajes al reabrir. |

## 8. Evidencias de pruebas y validaciones

**Ejecuciones en esta auditoría: cero.** Se inspeccionaron 72 archivos versionados con sufijo de prueba/especificación, incluidos 15 de base de datos y 8 especificaciones E2E. `package.json` declara Vitest, una suite de BD y Playwright. `playwright.config.ts` define Chromium móvil y WebKit móvil opcional. Las pruebas de BD y E2E pueden crear o alterar fixtures, por lo que se limitaron a lectura. Los registros documentales son confirmación de lo que el equipo reportó haber ejecutado en aquel entorno.

| ID | Evidencia y referencia | Clasificación | Lectura del resultado |
|---|---|---|---|
| EV-01 | MF, «Registro de validación», líneas 44–50, `2890f51` | Manual local ejecutada, reportada | Dos pagos simulados del mismo importe sobre un QR. Dos anuncios completos en orden, sin traslape. Activación de sonido cambia la etiqueta y deshabilita el botón. |
| EV-02 | MF, líneas 48–50, `docs/bugs.md` y `5a5f134` | Bancaria real ejecutada, reportada | Pagos recibidos sobre QR estático. Santander funcionó. Banamex mostró el beneficiario y rechazó al confirmar $0.01 y $1.00. Mismo QR según bitácora. La causa y cobertura de otros bancos siguen abiertas. |
| EV-03 | `README.md`, «Así está el piloto», y `adapters/pey/README.md`, prueba del 19 nov 2026 | Bancaria real ejecutada, reportada | Enlace de $0.01 alcanzó Banamex en iPhone y fue rechazado al autorizar. Notificación CoDi directa por el mismo importe en la misma prueba sí liquidó. El enlace fallido queda esperando según el registro. |
| EV-04 | CA, «Verificación de la entrega», líneas 84–107, `221d750` | Manual local y bancaria real ejecutadas, reportadas | Cancelar carrito en navegador dejó $0.00 sin generar cobro. Foto de ficha compartida visible en Principal y Norte. El 9 dic, `CV-650DBE19` quedó pagada por QR CoDi con $130.00 solicitado, $0.01 recibido, dos renglones y 8 s al QR, con cero correcciones. |
| EV-05 | CA · CA-03–11 y `modules/register/register.db.test.ts` | Pruebas de BD simuladas reportadas, suite presente | Última unidad, reserva y liberación, reintento, pago tardío, segundo pago y carrera pago/vencimiento. El registro reporta reloj y consultas a Pey simulados. Falta ejecución bancaria para estas excepciones. |
| EV-06 | `e2e/{charges,charge-p03}.spec.ts`, `modules/charges/charges.db.test.ts`, `modules/counter/counter.db.test.ts`, `components/counter/counter-screen.test.tsx`, `adapters/pey/real.test.ts` | Pruebas presentes | Reintentos e idempotencia, cierre local y pago tardío, expiración, consulta, QR de prueba, atribución básica de terminal, simulación restringida y payloads de los tres métodos. Los tests del adaptador real usan transporte de prueba. |
| EV-07 | `e2e/webhook.spec.ts`, `lib/security/standard-webhooks.test.ts`, `modules/payments/{payments.db,reconcile.db,schema}.test.ts` | Pruebas presentes | Aviso firmado, repetición de webhook y transacción, concurrencia, discrepancias, conciliación consulta/webhook, dos movimientos legítimos de QR abierto y revisión de segundo pago. No se obtuvo traza de cron productivo ni conciliación de QR abierto por evento perdido. |
| EV-08 | `e2e/auth.spec.ts`, `e2e/sales.spec.ts`, `modules/identity/{identity.db,register.db,register}.test.ts`, `modules/branches/branches.db.test.ts`, `modules/{preferences/preferences,sales/sales}.db.test.ts` | Pruebas presentes | Sesión, guardas, mismo origen, identidad ajena, selección de contexto, aislamiento de comercio y selección de sucursales, preferencias y total diario. No hay certificación del aislamiento desplegado. |
| EV-09 | `modules/catalog/catalog.db.test.ts`, `components/catalog/product-form.test.tsx`, `modules/catalog/photo.test.ts`, `components/register/register-cart.test.tsx` | Pruebas presentes | Catálogo y ofertas, ajustes, categorías y aislamiento, validaciones de foto, carrito y correcciones. EV-04 aporta ejecución histórica para un subconjunto. |
| EV-10 | `modules/menu/{menu.db,menu-order.db,menu,whatsapp}.test.ts`, `components/menu/public-menu.test.tsx` | Pruebas presentes | Selección de sucursal, stock y WhatsApp, total $30.00 frente a $0.01, deduplicación de comanda, pausa, pago tardío, etapas y filtro de entregados. No se localizó acta de MP-02 con banco ni ejecución asociada a HEAD. |
| EV-11 | `components/landing/landing.test.tsx`, `e2e/{layout,pwa}.spec.ts` | Pruebas presentes | CTA y landing, dimensiones de layout, manifest y página sin conexión. |
| EV-12 | `test-results/.last-run.json`, ignorado por Git | Resultado local histórico parcial | Declara `passed` y cero fallos. Mtime observado del 1 dic 2026, anterior a HEAD. Carece de SHA, lista de casos aprobados y detalle de entorno. No acredita cobertura ni ejecución en esta auditoría. |
| EV-13 | `components/charge/{voice-capture,charge,charge-screen,speech-unlock}.test.tsx`, `modules/voice/{parse-amount,service}.test.ts`, `adapters/speech/{transcribe,announce}.test.ts`, `e2e/charge-amount.spec.ts` | Pruebas presentes | Captura/parseo, validación de importe, síntesis y condiciones de voz. Precisión de reconocimiento con ruido real y compatibilidad actual de navegadores por verificar. |

## 9. Funcionalidades pendientes o futuras

| ID | Capacidad | Situación y fuente |
|---|---|---|
| CV-FUT-01 | Cobrar el total comercial de Caja y Menú en el banco | Pendiente tras el piloto de un centavo. CA/MP, reglas de importes. El total comercial ya se conserva. |
| CV-FUT-02 | Rotar/revocar QR abierto y terminal dedicada o varias pantallas con un solo emisor | Propuesto en MF. El QR ya se puede imprimir. No se localizó un flujo de rotación ni un árbitro de audio entre pantallas. |
| CV-FUT-03 | Seguimiento interno accionable para pagos en revisión y recuperación por el comercio | Parcial por CV-COM-03 y Ventas. MP describe localizar pedidos y preparar los tardíos con stock. CA deja surtido/devolución fuera de su entrega. |
| CV-FUT-04 | Mandar Caja a preparación y evaluar QR/notificación para pedido | Pendiente / propuesto según CV-COM-04 y CV-PED-03. |
| CV-FUT-05 | Envío, mesas, impresión de cocina, estaciones y avisos automáticos | Propuestas en MP y `docs/bugs.md`. El aviso manual de WhatsApp y la impresión del QR de Mostrador son capacidades diferentes ya presentes. |
| CV-FUT-06 | Identificar banco emisor en el producto | Pendiente reportado en `docs/bugs.md`. No se localizó un flujo que traduzca los códigos bancarios en el detalle. |
| CV-FUT-07 | Activar contacto y privacidad de la landing | Pendiente en LAND, PEND-01/02. `components/landing/content.ts` mantiene destinos nulos. |
| CV-FUT-08 | Descuentos, calendarios de promociones y stock por componentes | Evolución descrita en CA. El combo existente se vende como un artículo con precio y disponibilidad propios. |

## 10. Riesgos e incertidumbres

| Prioridad | Hecho verificado | Inferencia o incertidumbre |
|---|---|---|
| Alta | Instrumentos fijos de Pey se emiten a $0.01, el comercio conserva el total y Ventas suma lo conciliado. `adapters/pey/real.ts`, `modules/payments/service.ts`, `modules/sales/service.ts`. | Cualquier proceso contable que use el total comercial como efectivo recibido distorsionaría la lectura del piloto. Falta acordar y validar el criterio de salida del centavo. |
| Alta | Menú usa enlace Pey. Se documentó rechazo de enlace en Banamex y liquidación de notificación directa. EV-03 y EV-10. | Aún no se puede afirmar que el flujo de pedido funcione de punta a punta con banca real. El comportamiento de otras combinaciones sigue abierto. |
| Alta | Conciliación de enlace, deduplicación y manejo de stock existen en código y pruebas. La aplicación del cron desplegado y las reglas de validación de Enlace comparadas con MP quedan por confirmar. DIF-10, EV-05/07/10. | Una caída de proveedor o evento faltante puede retrasar confirmación o mantener reservas. La duración observada en un entorno real sigue sin medir. |
| Alta | Mostrador recibe avisos firmados, registra por transacción y vuelve a cargar historial persistido. DIF-03. | Si falta un evento y nunca se persiste, reabrir Mostrador no acredita por sí solo que el pago se recuperará. |
| Alta | Una comanda tardía requiere la función de aceptación, sin invocación operativa localizada. DIF-04. | El comercio puede ver una incidencia en Ventas y carecer de una acción accesible para surtirla. |
| Media | Alcance de autorización por negocio en P03 y Ventas, por sucursal activa en Mostrador y Comandas. CV-ID-03, CV-VEN-01/02. | Falta validar si el producto pretende permisos restrictivos por operador y sucursal además de contexto operativo. El código inspeccionado acredita membresía, no la política efectiva del piloto. |
| Media | Seguimiento permite consultar etapa actual y deja de autoactualizar tras el pago. DIF-05. | Una persona que conserve la página abierta podría seguir viendo una etapa antigua hasta recargar o reabrir. |
| Media | La fotografía, la cancelación previa y dos pagos simulados tienen evidencia histórica. La lista local de resultados carece de SHA. | Alcance parcial para regresiones posteriores y diferencias de navegador o dispositivo. |
| Media | Abrir `/mostrador` puede emitir un QR si aún no existe. La lectura de algunos cobros puede aplicar vencimientos. | Un recorrido futuro de solo lectura sobre un entorno real requiere identificar previamente los puntos de acceso con efectos persistentes. |

## 11. Recomendaciones para las siguientes fases

1. Registrar por capacidad el SHA, entorno, fecha, escenario, resultado y evidencia de ejecución. Mantener referencia independiente a la revisión documental aprobada. Priorizar CV-PED-01, CV-COM-01 y las diferencias DIF-03/04/10.
2. Conciliar el estado de ORDEN con los commits de Menú y Comandas y vincular las aprobaciones conversacionales de CA/MP a la revisión exacta. Revisar si las casillas locales de categorías y entregas necesitan evidencia de regresión para su cierre.
3. En validación posterior autorizada, cubrir separadamente QR fijo, QR abierto, notificación y enlace. Registrar banco, app y dispositivo, importe solicitado y liquidado, instrumento, confirmación, conciliación y movimientos. Conservar como resultado separado el rechazo observado de Banamex.
4. Verificar con simulación y fixtures controlados el aislamiento por negocio/sucursal, el segundo pago de importe fijo, dos transacciones legítimas de igual importe en Mostrador, la pérdida de evento, la concurrencia por última unidad y el flujo de pago tardío. Revisar que el regreso del checkout conserve el pedido y que la evidencia bancaria sea la que avance el estado de pago.
5. Definir, antes de especificar los recorridos afectados, el criterio de salida del centavo, el contrato operativo de revisión de pagos tardíos y el comportamiento esperado cuando falta un webhook del QR abierto. Usar esta matriz como referencia para las revisiones futuras.

