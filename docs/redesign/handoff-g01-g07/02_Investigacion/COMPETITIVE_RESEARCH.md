# CobraVoz — Competitive Research

**Fase 01 | v1.0 | 15 diciembre 2026 | Aprobado y congelado**

## 1. Resumen ejecutivo
CobraVoz combina cobros, POS, catálogo, inventario, pedidos y gestión comercial. La oportunidad no consiste en igualar todas las funciones de plataformas maduras, sino en ofrecer un recorrido de adopción sencillo desde el cobro hasta la operación comercial. Square es un referente estratégico; Treinta, Kyte y Pulpos son referentes de mercado; Mercado Pago y Clip de pagos; SonoQR y Paytm de confirmación sonora. No se demuestra exclusividad, demanda ni ventaja competitiva estadística.

## 2. Evidencia y comparación
Investigación documental de páginas oficiales, guías y materiales públicos. Las capacidades se clasifican como documentadas cuando la fuente citada las describe; no se infiere ausencia si no aparecen. Las capturas promocionales y ejemplos visuales no sustituyen pruebas autenticadas. Disponibilidad por país, plan y proveedor no verificada exhaustivamente.

| Referente | Capacidad documentada | Patrón a estudiar | Fuente |
|---|---|---|---|
| Treinta | Ventas, inventario, reportes; app y web | Adopción y resumen comercial | [Funcionalidades](https://treinta.co/mx/funcionalidades/), [Inventario](https://www.treinta.co/software-inventario-ventas/) |
| Kyte | POS móvil, importe libre, catálogo, pedidos y stock | Cobro rápido y continuidad comprador-comerciante | [POS](https://www.kyteapp.com/es/punto-de-venta), [Funciones](https://www.kyteapp.com/es/funcionalidades), [Catálogo](https://docs.kyteapp.com/es/articles/12702900-como-activar-y-configurar-tu-catalogo-online) |
| Pulpos | POS, catálogo sincronizado, inventario | Gestión por sucursal y giro | [Tienda](https://pulpos.com/tienda-en-linea/), [Abarrotes](https://pulpos.com/tiendas-de-abarrotes/) |
| Square | POS con modos configurables | Experiencia adaptable y arquitectura de producto | [Modos](https://squareup.com/help/us/en/article/8458-use-modes-with-square-point-of-sale), [POS](https://squareup.com/us/en/point-of-sale) |
| Shopify POS | Cuadrícula configurable, inventario entre ubicaciones, hardware | Caja táctil, continuidad entre canales | [Funciones](https://www.shopify.com/pos/features) |
| Mercado Pago | Órdenes enviadas a terminal, notificación de resultado | Estados, conciliación e integración externa | [Point](https://www.mercadopago.com.mx/developers/es/docs/mp-point/overview), [Procesamiento](https://www.mercadopago.com.mx/developers/es/docs/mp-point/payment-processing) |
| Clip | API PinPad y SDK Terminal | Terminales de terceros | [Guías](https://developer.clip.mx/guides), [PinPad](https://developer.clip.mx/reference?page=cp-pdv-i) |
| Loyverse | KDS con tickets y prioridad temporal | Comandas especializadas | [KDS](https://loyverse.com/es/kitchen-display-system), [Guía](https://help.loyverse.com/es/help/kitchen-display-system) |
| Meniu | Menú QR, pedidos y WhatsApp | Catálogo público para restaurantes | [Producto](https://meniuapp.com/es) |
| Bold SonoQR | QR y anuncio de pago recibido | Mostrador pasivo | [Producto](https://bold.co/sono-qr), [Guía](https://bold.co/sono-qr-guia-uso) |
| Paytm | Confirmación audible del importe por QR | Verificación sin revisar teléfono | [Funcionamiento](https://business.paytm.com/support/how-does-the-soundbox-work) |

Referentes complementarios de la selección inicial: Yimi (giro comercial), Epos Now (estación POS), Stripe Terminal (integraciones), Pey (proveedor actual), PhonePe (ecosistema sonoro). No se les asigna puntuación ni se afirma viabilidad de integración en este informe.

## 3. Hallazgos accionables
| ID | Patrón / recomendación | Aplicación | Prioridad | Trazabilidad |
|---|---|---|---|---|
| R01 | Inicio operativo con acceso inmediato a cobros, tareas e información | Inicio y navegación | P0 | CR-11,14 |
| R02 | Importes y confirmaciones inequívocos; diferenciar orden de pago y resultado | Cobros, ventas, pedidos | P0 | CR-05,06,07 |
| R03 | Caja concentrada en móvil, catálogo y carrito simultáneos cuando proceda | Caja multidispositivo | P1 | CR-12,15 |
| R04 | Catálogo e inventario vinculados; contexto de sucursal explícito | Productos, Caja, menú | P1 | CR-09,16 |
| R05 | Comercio protagonista; plataforma como respaldo | Menú público, pedido | P1 | CR-17 |
| R06 | Tickets operativos y acciones de avance claras; separar pago de preparación | Comandas | P1 | CR-02,06,16 |
| R07 | QR visible, último pago verificado, estado de audio y recuperación | Mostrador | P0 | CR-04,06,08 |
| R08 | Marca que pueda abarcar software, pagos y hardware | Estrategia de marca | P0 | CR-20,21 |
| R09 | Adaptar la experiencia por necesidad, no imponer todos los módulos | Navegación y estrategia | P2 | CR-18 |
| R10 | Proveedores futuros fuera del alcance; estudiar interfaz de integración sin implementar | Roadmap | P2 | CR-21 |
| R11 | Resumen comercial y detalle de movimientos con definiciones explícitas | Ventas | P0 | CR-05,07,09 |
| R12 | Componentes semánticos compartidos, especialización por dominio y dispositivo | Sistema de diseño | P0 | CR-02,13,19 |

## 4. Implicaciones de UX y diseño
- Mobile: recorridos breves, acciones prioritarias y contexto persistente.
- Tablet: operación táctil simultánea cuando sea útil, especialmente Caja y Comandas.
- Desktop: aprovechar espacio para consulta, filtros y administración sin incorporar funciones no aprobadas.
- Confianza: distinguir importe comercial, solicitado y recibido (piloto de $0.01); no inferir pagos por redirecciones o capturas. Los estados financieros no son estados de preparación.
- Dirección visual candidata: híbrida comercial-financiera, jerarquía tipográfica, superficies diferenciadas, contraste, feedback y estados claros; no se aprueban colores, tipografía ni layouts en esta fase.
- Voz: diferenciador por reducción de fricción; no afirmar que otros productos carecen de voz o IA. Modo Fila: software como alternativa de entrada, con limitaciones de permisos, conectividad, audio y compatibilidad bancaria pendientes de validar.

## 5. Estrategia y evolución
Hipótesis: plataforma para pequeños y medianos comercios que acompaña desde cobros básicos hasta gestión integral. Payment-first y Business-first describen necesidades, no segmentos confirmados. Evaluar nombre CobraVoz sin ventaja automática; identidad independiente de CoDi, conservar voz y sonido como diferenciadores. Los modos de Square son evidencia de un patrón comercial existente, no validación de nuestra segmentación.

Mercado Pago documenta Orders API para terminales Point; Clip documenta integración PinPad y SDK. Esto justifica investigación futura, no una selección de proveedor. Elegibilidad, contratos, costos, compatibilidad, liquidación, conciliación y obligaciones regulatorias quedan pendientes. Tap to Pay y hardware propio permanecen fuera del rediseño.

## 6. Fase 02 — entrada accionable
Auditar la versión actual en las 26 rutas inventariadas y fallback offline; confirmar diferencias desde el commit de referencia. Capturar mobile 390x844, tablet 768x1024 / 1024x768 y desktop 1440x900 según relevancia; documentar estados, contexto y problemas, clasificar A/B/C. Priorizar Inicio, cobros, Mostrador, Caja, productos, menú/pedido, Comandas y Ventas. Inventariar navegación, tokens, componentes, accesibilidad y brechas financieras. No modificar código ni realizar cobros reales sin autorización. Entregar capturas y hallazgos con ruta, viewport, estado, severidad, evidencia y referencia a CR/KPI. Identificar faltantes de acceso o datos. Mantener línea base no medida cuando no haya evidencia.

## 7. Decisión de cierre aprobada
Adoptar los referentes y recomendaciones como insumos de auditoría, no como soluciones congeladas. No se selecciona navegación, nombre, paleta, layouts ni proveedor. Investigación pública suficiente para avanzar al siguiente bloque; pruebas autenticadas de competidores y entrevistas pendientes y no se presentan como realizadas. No se modifica el repositorio. Los activos previos permanecen congelados.


Aprobación del Product Owner registrada en conversación el 15 de diciembre de 2026.
