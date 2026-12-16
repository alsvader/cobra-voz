# CobraVoz — Design System Evolution

**Fase 05 · v1.0 · Aprobado y congelado por el Product Owner · 15 diciembre 2026**

## 1. Alcance y fundamento
Dirección C Híbrida aprobada en VISUAL_DIRECTION.md, estrategia PRODUCT_BRAND_STRATEGY.md, alcance REDESIGN_SCOPE y auditoría Fase 02 (AUD-001–012). Evolución incremental del sistema de diseño, no rebranding ni implementación. Mantener DM Sans, Lucide, Next/React, Tailwind 4, shadcn/ui y componentes locales reutilizables. Respetar logo vigente, activos congelados y reglas de negocio. Los valores siguientes son especificaciones propuestas, no datos extraídos del mockup ni código actual. La auditoría observó 44 nombres de tokens pero no enumeró todos sus valores; reconciliar aliases exactos al handoff, sin borrar tokens usados por otras superficies. No introducir dark mode ni cambiar landing como parte de esta fase; preservar funcionalidades existentes.

## 2. Tokens: paleta y semántica (tema claro)
Valores hex de referencia sRGB. Alias semánticos propuestos, no nombres obligatorios del código; mapear a convenciones actuales y respetar compatibilidad de Tailwind 4.

| Semántica | Actual observado | Propuesto | Uso |
|---|---|---|---|
| canvas | #F6F8F5 | #F6F8F5 | Fondo general |
| surface | #FFFFFF | #FFFFFF | Tarjeta, diálogo, campo |
| surface-subtle | No inventariado literalmente | #EFF4F1 | Sección secundaria, selección suave |
| text-primary | #172D32 | #172D32 | Lectura, cifras |
| text-secondary | No inventariado literalmente | #456067 | Metadatos y etiquetas |
| primary | #107B75 | #107B75 | CTA primario |
| primary-hover | No inventariado literalmente | #0D6964 | Hover |
| primary-pressed | No inventariado literalmente | #095B57 | Active |
| on-primary | No inventariado literalmente | #FFFFFF | Texto e iconos |
| primary-soft | No inventariado literalmente | #E0F2EF | Estado seleccionado, acento tenue |
| financial-surface | Nuevo rol | #214D4B | Resumen financiero y foco de importe |
| on-financial | Nuevo rol | #FFFFFF | Texto e iconos sobre summary |
| border-subtle | #D7E3DE observado | #D7E3DE | Separador no esencial |
| border-interactive | Nuevo rol/valor | #667F79 | Límite necesario del control (no texto) |
| focus-ring | Contorno de 2 px | #107B75 | Foco visible; usar contraste alterno en superficies oscuras |
| disabled-surface | No inventariado literalmente | #E2E8E5 | Control deshabilitado |
| disabled-content | No inventariado literalmente | #456067 | Etiqueta legible, semántica disabled |

No usar acentos nuevos para representar el módulo como si fueran estados de pago. Teal primario para acción/selección; iconos neutros o teal por defecto. Acentos cálidos solo para jerarquía contextual con justificación; rojo/ámbar reservados a señales semánticas cuando se puedan confundir. Separar logo/brand assets, primitivos, semántica y aliases de componentes. Nunca llamar un estado solo por su color.

| Familia semántica | Tinta | Fondo suave | Ejemplos |
|---|---|---|---|
| Éxito | #14532D | #DCFCE7 | Confirmación verificada, operación exitosa no financiera |
| Espera/advertencia | #854D0E | #FEF3C7 | Esperando confirmación, atención requerida |
| Error | #991B1B | #FEE2E2 | Error, no completado, acción fallida |
| Información | #1E40AF | #DBEAFE | Instrucción o consulta en curso no equivale a pago |
| Neutral | #475569 | #E2E8F0 | Expirado, cerrado localmente o inactivo con texto específico |
| Incidencia/revisión | #854D0E | #FEF3C7 | Conciliar, verificar, incertidumbre; icono y texto distintos de espera |

Cálculo puntual sRGB: blanco/primario 5.11:1; blanco/financial 9.43:1; tinta/canvas 13.49:1; secundario/blanco 6.73:1; borde interactivo/blanco 4.31:1 (no usar de texto), borde/canvas 4.03:1; éxito 8.30:1, espera 6.15:1, error 6.80:1, información 7.15:1, neutral 6.15:1. Verificar todas las combinaciones reales, estados, foco y contraste en dispositivos; estos cálculos no son certificación. No usar borde sutil como único límite de control interactivo.

## 3. Tipografía
DM Sans (400,500,600,700), fallback system sans, cifras tabulares para importes, monoespaciada solo referencias técnicas donde aporte claridad. No introducir familias adicionales. Escala CSS px y line-height en px; aplicar rem/variables para zoom.

| Rol | Tamaño / altura | Peso |
|---|---:|---:|
| Display de importe | 40/48; 32/40 en compacto | 700 |
| KPI secundario | 28/36 | 700 |
| Título de página | 24/32 mobile; 28/36 amplio | 700 |
| Título de sección | 18/24 | 600 |
| Título de tarjeta | 16/24 | 600 |
| Texto principal | 16/24 | 400 |
| Texto auxiliar/label | 14/20 | 500 |
| Caption no crítica | 12/16 | 400 |
| Botón | 16/24; compacto 14/20 | 600 |

No truncar importes/referencias de forma irreversible. Moneda MXN explícita cuando proceda; separar valor y unidad mediante jerarquía, no ocultar centavos. Formatos es-MX; importes en centavos/método y formato existentes, sin conversiones implícitas. Mantener lectura por color y estructura, no exceso de mayúsculas.

## 4. Espaciado, forma, superficies
Escala 4,8,12,16,20,24,32,40,48,64. Padding mobile 16 (20 cuando ancho permita); tablet 24; desktop 24–32. Gap de controles 8–12, tarjetas 12–16, secciones 24–32. Radios 8 en chips pequeños; 12 campos y botones; 16 tarjetas; 20 modal/panel destacado; pill solo cuando semántica natural. El actual radio 14 de botón puede mantenerse como excepción durante migración si evita trabajo sin impacto. Borde 1 px, foco 2 px + separación 2 px. Elevación: 0 borde/contraste de fondo; 1 tarjeta destacada 0 2px 8px rgba(23,45,50,.06); 2 panel flotante 0 8px 24px rgba(23,45,50,.12). No aplicar sombra a cada elemento; no gradientes decorativos. Sobre fondo oscuro usar foco blanco contrastado y separación.
Iconos Lucide, stroke 1.75–2, 20 px estándar, 24 para atajos o CTA de voz; 16 auxiliares. Icono decorativo aria-hidden; icon-only con nombre accesible. Movimiento 120–180ms controles, 180–240ms overlays; respetar reduced-motion. No animar estados financieros de forma que sugiera verificación.

## 5. Layouts y responsive
Mapa inicial de A compartido, B adaptativo, C especializado de SCREEN_INVENTORY. Breakpoints propuestos: <640 mobile; 640–767 compacto amplio; 768–1023 tablet; >=1024 amplio; >=1440 escritorio grande. Son criterios de composición, no detección de hardware. Pruebas mínimas 320 px, 390x844, 768x1024, 1024x768, 1440x900; validar zoom/reflow, orientación, safe areas y teclado.
- AppShell: contenedor operativo fluido, mobile navegación compacta, tablet navegación adaptable, escritorio sidebar/header persistente según fase 06. Evitar límite global actual de 480 px. Pantallas focalizadas (acceso/cobro puntual/confirmación) conservan ancho legible objetivo 440–520 px. En gestión ancho principal hasta 1440 px o más cuando tabla/estación lo requiera, con margen y densidad controlados.
- CTA operativa mobile visible o sticky si no oculta contenido, considerar safe area. Contexto de negocio y sucursal explícito en superficies operativas.
- Mobile: una columna y listas; tablet: 2 paneles cuando espacio y tarea lo permitan; desktop: grid/paneles/tablas; sin perder función ni contexto por redimensionar. No imponer layout multitarea a tareas focalizadas.
- Caja: catálogo+carrito en ancho suficiente; mobile transición accesible y total persistente. Comandas: columnas con mínimo legible 240–280 px cuando haya espacio; tabs/scroll accesible en compacto; nunca comprimir tarjetas hasta colisión. Mostrador: QR suficientemente legible con espacio silencioso y panel de operador; probar hardware/distancia posteriormente.
- Navegación, estructura exacta, prioridades visuales por pantalla y rutas se congelan en Fase 06, no por este documento.

## 6. Catálogo de componentes y variantes
Preservar interfaces cuando posible; extender existentes antes de crear equivalentes. Nombres orientativos, agentes identificarán fuentes reales.

| Componente/patrón | Variantes y estados mínimos |
|---|---|
| Button existente | primary, secondary/outline, ghost, destructive; sm 36 para densidad con hit area suficiente, default 44, lg 48; normal, hover, pressed, focus-visible, disabled, loading; no doble submit |
| TextField existente / selects / textarea | default, focus, filled, error, disabled, readonly, prefix/suffix, helper; label persistente, error vinculado; inputmode apropiado, selección teclado |
| Switch / checkbox / radio | on/off, selected, hover, focus, disabled, error; roles nativos o accesibles; teclado y flechas para radio; texto de estado cuando relevante |
| Card / panel | flat, edged, emphasized, financial; agrupar contenido relacionado, evitar anidación ornamental |
| AppShell / PageHeader | compact, adaptive, workspace; título, contexto, acción, back coherente; navegación por Fase 06 |
| StatusBadge / Notice | success, waiting, error, info, neutral, review, texto+icono; alerta inline o banner persistente según impacto |
| EmptyState / Skeleton | vacío inicial, búsqueda sin resultado, sin permisos, carga, error; una salida directa si existe; skeleton sin simular importe confirmado |
| ConfirmDialog / sheet | informativo, confirmación reversible, acción destructiva; foco, escape/restauración, CTA explícita, no pérdida de importe |
| ListRow / tabla / filtros | títulos, contexto, métrica, estado, acciones; sortable/filtro si existente; loading, vacío, error; densidad por contexto |
| MoneyDisplay / FinancialSummary | commercial, requested, received, aggregate; MXN, referencia, periodo/contexto, cifras tabulares; no fusionar significados |
| PaymentStatusCard / QR / VoiceControl | estados definidos en sección 7; recuperación, instrucciones, alternativa manual; no promesas falsas |
| ActionTile / ContextSwitcher | icono, nombre, selección; normal, focus, active, disabled; cambiar contexto sin operar bajo sucursal equivocada |
| CartSummary / ProductTile / OrderTicket | cantidad, precio, disponibilidad, subtotal y estado de preparación; acciones contextualizadas y recuperación de errores |
| PublicCatalog / OrderTracking | identidad del comercio, rol de plataforma secundario; carrito, WhatsApp cuando existente, estados de pedido y pago por separado |

Todos los componentes interactivos: nombre/estado accesible, foco visible, manejo teclado/touch, carga y error cuando aplicable; usar affordance real, no acciones inertes. No incorporar funcionalidades no aprobadas por definir variante.

## 7. Contrato de comunicación financiera
La UI muestra estado verificado por servidor, no deducido de navegación, captura, solicitud o intento. Piloto fijo de $0.01: importe comercial, importe solicitado y monto recibido deben ser inequívocos, no atribuir valor comercial al banco. Mostrador de importe abierto es excepción. Mantener reconciliación y comportamiento aprobado; cualquier cambio funcional requiere autorización y validación. AUD-001 impide liberar recorrido afectado sin resolver discrepancia.

| Estado conceptual | Mensaje y visual | Acciones según capacidad existente |
|---|---|---|
| Escuchando / transcribiendo | «Escuchando…» / «Procesando voz…», info, micrófono | Cancelar/corregir o entrada manual según flujo |
| Importe detectado | «Revisa el importe», neutro | Editar, confirmar |
| Generando / esperando | «Generando código» / «Esperando confirmación del pago», info/ámbar | Consultar cuando esté habilitado, cerrar localmente con explicación |
| Confirmado | «Pago confirmado», verde, monto efectivamente recibido y referencia | Detalle, nuevo cobro; audio solo pago nuevo verificado, no duplicar |
| Expirado | «Código expirado», neutro | Explicar posible confirmación tardía y opciones existentes; no asumir que nunca se pagó |
| Cerrado localmente | «Cobro cerrado en esta aplicación» | Explicar que no cancela transacción bancaria; historial según flujo |
| Incidencia / incierto | «No hemos podido verificar el pago», ámbar/revisión | Consultar, recuperar o acceder a detalle cuando disponible; no presentar éxito/fallo definitivo |
| Error de red / offline | «Sin conexión» / «No pudimos consultar» | Preservar contexto, reintentar; no confirmar |
| Pedido | Estado de pago separado de preparación/entrega | Mostrar información y acciones por rol; no convertir pago en pedido entregado |

No inventar estados backend ni copiar literalmente términos de tabla si no reflejan modelo real. Conciliar mapeo al handoff. Usar audio solamente con evidencia y permisos según reglas existentes.

## 8. Siete familias de patrones
Transaccional (importe, confirmación, QR, voz), operación (Caja, Comandas, Mostrador), seguimiento (pedido, operación e incidencias), administración (negocios, sucursales, catálogo, inventario, configuración), consulta financiera (Ventas, resumen, detalle), comprador (menú/carrito/seguimiento con liderazgo del comercio), transversal (navegación, acceso, estado, error, offline, overlays). Un sistema, densidad y disposición por necesidad, estados semánticos compartidos. No crear sistemas cromáticos separados.

## 9. Accesibilidad y handoff
Objetivo WCAG 2.2 AA aplicable: texto normal >=4.5:1, texto grande y límites/iconos necesarios >=3:1; controles primarios 44–48 CSS px, compactos mínimo 24 CSS px con separación suficiente según criterio aplicable; preferir hit area 44. Verificar teclado, foco no oculto, lectura y anuncios, radio con flechas, zoom y reflow 320, reduced-motion, orientación. No color como único indicador. No declarar conformidad sin auditoría. 
Propuesta de actualización DESIGN.md (no editar repo ahora): incorporar principios y tokens semánticos; mapear aliases existentes a tabla anterior, documentar deprecaciones y excepciones; extender variantes CVA, mantener tokens compartidos y patrones específicos por dominio; eliminar max-width global únicamente en shells operativos; conservar landing intacta; actualizar estados monetarios y pruebas. Medir KPIs con denominadores aprobados, no confundir coincidencias textuales con adopción. Implementación y mapeo real corresponden a handoff.
## 10. Gate
DEC-0501: fundamentos, tokens, catálogo, layouts base, estados y reglas aprobados por el Product Owner el 15 de diciembre de 2026. Los mockups de Fase 06 concretarán patrones y podrán introducir ajustes versionados con aprobación. No se ha modificado código ni verificado implementación. Visual C es referencia estética, no un layout congelado. 
