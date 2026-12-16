# Manifiesto de auditoría

**CobraVoz · Fase 02** · 15 de diciembre de 2026 · America/Mexico_City.

## Archivos y cobertura

| Entregable | Contenido |
|---|---|
| [PRODUCT_UX_AUDIT.md](PRODUCT_UX_AUDIT.md) | Informe consolidado, arquitectura, recorridos, diseño, finanzas, accesibilidad, indicadores y handoff. |
| [SCREEN_INVENTORY.md](SCREEN_INVENTORY.md) | 32 superficies y estados principales en las 26 rutas de página. |
| [EVIDENCE_INDEX.md](EVIDENCE_INDEX.md) | 12 hallazgos AUD, con 1 P0, 8 P1 y 3 P2. |
| [BROWSER_OBSERVATIONS.json](BROWSER_OBSERVATIONS.json) | Capturas, dimensiones, métricas geométricas, tiempos puntuales y verificaciones dirigidas. |
| `SCREENSHOTS/` | 87 PNG reales, organizados por módulo y viewport. 46 móvil, 9 tablet vertical, 10 tablet horizontal y 22 escritorio. |
| `COBRAVOZ_PHASE_02.zip` | Archivo de transferencia con este directorio y sus evidencias. |

## Herramientas y método

Node.js 24.21.0, Next.js 16.4.6, Playwright/Chromium, Vitest, Supabase local en Docker, Git, lectura de fuentes y cálculo de contraste sRGB. El navegador se cargó contra una copia temporal del checkout en loopback. Se mantuvo el acceso de la app al Supabase local. Pey se ejecutó en modo de simulación y se deshabilitó STT remoto. Chromium bloqueó navegaciones y recursos externos, incluido el host web del enlace simulado. Service workers bloqueados en esta pasada instrumentada. Las capturas muestran solo datos sintéticos, referencias de prueba y estados existentes.

El nombre describe módulo, tamaño y estado o método de obtención. Las capturas son del viewport, con una toma desplazada adrede para existencias. Se ocultó de la imagen el indicador de desarrollo de Next durante la toma. La landing se capturó con movimiento reducido. El acceso por URL directa a los retornos solo comprueba su contenido.

## Pruebas realizadas

| Prueba | Resultado |
|---|---|
| `npm test` desde copia temporal | **438/438 pruebas** en 49 archivos. Ejecución 3.85 s. |
| Auditoría dirigida Playwright | 26 rutas observadas; 87 capturas únicas en cuatro tamaños. Las primeras pasadas tuvieron errores del recolector, resueltos con nuevas capturas y comprobación dirigida. Se observó overflow de documento de 0 px en las tomas registradas; existen áreas internas con scroll. |
| Sesión y contexto | Acceso por formulario con usuario de prueba. Cambios de negocio y sucursal confirmados en encabezado de Inicio. |
| QR | Manual → esperar → recargar y comprobar identidad de operación. Cierre inspeccionado con foco inicial, Tab y Escape. Control de restitución de foco al botón de cierre positivo. |
| Estados financieros de prueba | $13.02 conciliado al consultar, $13.01 incierto por simulador, expiración por helper existente, fallo de consulta por bloqueo de red, carga provocada por demora de red y desconexión/reconexión con respuesta HTTP 200. |
| Mostrador | Invocación de la acción local «Simular un pago de $10.00» y aparición de feedback visual. |
| Caja | Selección, diálogo, cancelación con CTA deshabilitado y nuevo carrito que llegó a QR simulado. |
| Catálogo | Capturas de vacío, lista poblada, categorías, alta/edición, existencias por sucursal, publicación y vista previa. Los datos de oferta se prepararon con servicios existentes y un tenant local. |
| Comprador y Comandas | WhatsApp inválido, emisión HTTP 201, enlace externo bloqueado, seguimiento en espera, conciliación local del pedido y ticket pagado visible en Comandas. Se comprobó el error de menú no encontrado. |
| Accesibilidad | Geometría, idioma, encabezados y controles por automatización del DOM, contraste de pares por cálculo, revisión de semántica en fuente, Tab en acceso, selección de medio de cobro y foco/Escape en diálogo. La auditoría es parcial y no emite declaración de conformidad. |

## Indicadores locales medidos

| Indicador | Resultado |
|---|---|
| Entrar en sesión desde clic hasta Inicio disponible | 233 ms en la pasada principal y 224 ms en la complementaria. |
| Consultar un cobro simulado hasta confirmación visible | 102 ms en un caso. |
| Pago local de Mostrador desde clic hasta importe visible | 126 ms en un caso. |
| Caja desde clic Cobrar hasta QR visible | 177 ms en un caso. |
| Crear pedido desde clic hasta respuesta HTTP 201 | 83 ms y 124 ms en dos corridas. |
| Contenedor AppShell en 1440 CSS px | 480 px, un tercio del viewport. |

Muestras de ejecución automatizada en desarrollo, con caché y compilación variables. Los resultados corresponden a puntos terminales diferentes y no se agregan. Tiempo de decisión, escritura, lectura y acción humana sin medir.

## Límites y pruebas pendientes

- **Referencias congeladas ausentes.** Se buscaron en el repositorio, workspace, adjuntos locales, índices de archivos y Google Drive. El adjunto disponible contiene el encargo. No aparecieron `PRODUCT_EVOLUTION_AND_REDESIGN_MASTER_PLAN.md`, `PRODUCT_CONTEXT.md`, `SOURCE_OF_TRUTH.md`, `FEATURE_INVENTORY.md`, `REDESIGN_DIAGNOSIS.md`, `REDESIGN_OBJECTIVES.md`, `REDESIGN_SCOPE.md`, `PHASE_00_CONSOLIDATED.md` ni `COMPETITIVE_RESEARCH.md`. Quedan pendientes el delta contra la Fase 00 y el mapeo literal de CR, KPI y R01–R12. Las especificaciones históricas del repositorio son fuentes de contexto.
- **Voz y hardware.** Se capturó su indisponibilidad y la confirmación por parámetros documentados. Permiso de micrófono, grabación, transcripción, degradación por ruido, voz sintetizada y audio de banco físico quedan pendientes. La reproducción de PWA offline requiere una prueba con service worker habilitado.
- **Pago bancario.** Transferencias, avisos, aceptación/rechazo por banco, retorno generado por el proveedor, notificación a un teléfono real y conciliación de producción quedaron fuera. El uso de fixtures y simulación se identifica en los nombres y el índice.
- **Cobertura funcional adicional.** Alta completa por Registro, carga de imagen, edición persistida de producto y cambio de stock por UI, cierre efectivamente registrado, restauración con sesión expirada, múltiples pagos consecutivos en Mostrador, filtros de Ventas combinados, varios tickets y transiciones de cocina posteriores a la confirmación. Parte de estos comportamientos está cubierto por fuentes y pruebas existentes. El informe marca el alcance de las observaciones directas.
- **Accesibilidad y dispositivos.** Quedan pendientes lector de pantalla, zoom y reflow a 320 CSS px, espaciado de texto, cobertura automática formal con motor de reglas y muestreo en hardware táctil, Safari/iOS y otros navegadores. El set no contiene pruebas con usuarios ni métricas de satisfacción.

## Estado final

`main`, HEAD `dbfb0a227159cff0c3c527b8e384ac4d7eecec23`. `git status --porcelain=v1` mostró solamente ` M docs/bugs.md`, modificación existente al inicio. Los archivos de auditoría se escribieron en el workspace de Hackathon Mexico, fuera del repositorio. Sin cambios al código, estilos, dependencias, marca o reglas de negocio. Sin commits, pagos bancarios ni cambios a datos de producción. Se retiraron los comercios sintéticos y se verificó cero remanentes con la convención de nombres de esta auditoría en Supabase local.
