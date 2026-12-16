# CobraVoz — Auditoría documental

**Fase 00 · Bloque 0.2 · Corte del 14 de diciembre de 2026**

## Resumen ejecutivo

- **La línea base del MVP está identificada.** El PRD, la UX Specification y la Architecture Specification v1.0 se declaran aprobados y congelados. `DESIGN.md` fija criterios visuales por defecto y `IMPLEMENTATION_PLAN.md` ordena la ejecución. Landing y marca tienen referencias propias.
- **El principal desfase está en el estado de los incrementos.** El orden de implementación marca Menú público y Comandas como pendientes, aunque `main` contiene el incremento y correcciones posteriores. Los PRD de MultiNegocio, Sucursales, Caja y Menú conservan encabezados de propuesta o borrador. La incorporación a Git, la aprobación formal y la validación en producción requieren evidencias propias.
- **La versión del Plan Maestro queda por confirmar.** El encargo cita la v1.0. La copia localizada en Library se declara v0.1, borrador para revisión. No se localizó la v1.0 en el árbol ni en el historial Git local consultado.
- **La integridad de los activos principales es verificable.** Coinciden los hashes de los 16 PNG de la landing y las 23 entradas del inventario de marca. El paquete de marca conserva una revisión visual final pendiente en su documentación.

## Rama y commit analizados

| Campo | Resultado |
|---|---|
| Checkout | `/Users/alsvader/Documents/Github/cobra-voz` |
| Rama | `main` |
| HEAD | `dbfb0a227159cff0c3c527b8e384ac4d7eecec23` |
| Commit | `fix: quitar de Comandas las entregas de días anteriores` |
| Fecha del commit | 12 de diciembre de 2026, 22:37:12, UTC−06:00 |
| Copia de trabajo | `docs/bugs.md` tenía una modificación local. Las referencias al documento se basan en HEAD. |
| Verificación | Árbol e historial Git local, textos, rutas de recursos y hashes. La ejecución de pruebas y el recorrido visual o funcional quedaron fuera de este bloque. |

## Estructura documental del repositorio

| Ubicación | Contenido |
|---|---|
| Raíz | `README.md` como entrada técnica y de producto. `AGENTS.md` como guía de trabajo. |
| `docs/` | 16 Markdown repartidos entre especificaciones base, incrementos, landing y bugs. |
| `docs/caja_menu/` | PRD 01 Caja y Catálogo, PRD 02 Menú público, PRD 03 Modo fila y orden de implementación. |
| `docs/landing/` | Handoff, decisiones y referencias gráficas. |
| `docs/readme/` | Capturas y recorrido ilustrativo del README. |
| `brand/` | Logo Master, exportaciones, tipografías, QA e integridad. |
| `adapters/`, `modules/` | Documentación técnica local. Pey y Drizzle tienen guías específicas. |
| `e2e/` y pruebas junto a módulos | 72 archivos versionados con sufijo de prueba o especificación, incluidos 8 E2E y 15 de base de datos. Su ejecución queda sin verificar en este corte. |
| `marketing/v1/` | Archivo histórico del video de lanzamiento y de su composición. |

Quedaron fuera dependencias, catálogos de herramientas y archivos de entorno. `open-ai.md` y `test-results/` están ignorados por Git y quedan fuera de la línea base de HEAD.

## Inventario de documentos

**Estado declarado** recoge lo expresado por cada archivo. **Sin declarar** indica que el archivo carece de una etiqueta formal. Las rutas y líneas corresponden a HEAD, salvo la fila de Library.

| Nombre | Ruta relativa | Categoría | Versión | Estado declarado | Propósito | Observaciones |
|---|---|---|---|---|---|---|
| CobraVoz README | `README.md` | Producto y operación | Sin declarar | Describe el piloto | Presentar capacidades, recorrido, ejecución y documentación | Prueba bancaria en «Así está el piloto». Índice de fuentes desde L251. |
| AGENTS | `AGENTS.md` | Gobernanza | Sin declarar | Instrucciones del repositorio | Fijar convenciones y remitir a Engram y Plane | El contenido de esas fuentes externas a Git queda sin verificar. |
| Guía de adaptadores | `adapters/README.md` | Arquitectura | Sin declarar | Sin declarar | Explicar los límites de integraciones externas | Complemento técnico local. |
| Guía de módulos | `modules/README.md` | Arquitectura | Sin declarar | Sin declarar | Explicar la organización del dominio | Complemento técnico local. |
| Guía de base de datos | `adapters/db/README.md` | Datos y pruebas | Sin declarar | Sin declarar | Documentar esquema, migraciones, estados y pruebas | Declara la autoridad de Drizzle y sus migraciones, L9–32. |
| Contrato del adaptador Pey | `adapters/pey/README.md` | Pagos y pruebas | Sin declarar | Contrato cotejado con OpenAPI de Pey | Documentar simulador, cliente real, mostrador, notificación y enlace | El cotejo con Pey se declara en L45. |
| PRD del MVP | `docs/CobraVoz_PRD_v1.0.md` | Requerimientos | 1.0 | Aprobado y congelado | Definir alcance, RN-01–RN-20 y aceptación | Cambios fechados sobre notificación y enlace y nota del 3 de diciembre, L9–19. |
| UX Specification | `docs/CobraVoz_UX_Specification_v1.0.md` | UX | 1.0 | Aprobado y congelado | Definir UF-01–UF-07, pantallas, acciones y estados | Cambios de métodos de cobro y paginación de Ventas, L11–13 y L296. |
| Architecture Specification | `docs/CobraVoz_Architecture_Specification_v1.0.md` | Arquitectura y ADR | 1.0 | Aprobado y congelado | Definir stack, datos, voz, pagos, conciliación y seguridad | ADR-01 a ADR-14 en §1. Dos formulaciones del importe del QR en §7. |
| DESIGN | `docs/DESIGN.md` | Sistema de diseño | 1.0 | Default de implementación | Definir tokens, tipografía, layouts, componentes y estados | §13 declara precedencia. Referencia de implementación de tokens en `app/globals.css`. |
| Plan de implementación del MVP | `docs/IMPLEMENTATION_PLAN.md` | Implementación y QA | 1.0 | Plan operativo derivado | Ordenar hitos, pruebas y criterios de lanzamiento | Contraste del 3 de diciembre y checklist abierto. Prompt inicial de bootstrap en L262. |
| PRD MultiNegocio | `docs/CobraVoz_PRD_MultiNegocio_v1.0.md` | Requerimientos | 1.0 | Propuesto | Permitir varios negocios por usuario y elegir el activo | Sustitución acotada del alcance base en L156. Incorporación en `f41890b`. |
| Plan MultiNegocio | `docs/CobraVoz_IMPLEMENTATION_PLAN_MultiNegocio_v1.0.md` | Implementación y QA | 1.0 | Plan operativo derivado | Definir migración, selección, aislamiento y aceptación | «Estado actual» describe la situación previa al incremento. |
| PRD Sucursales | `docs/CobraVoz_PRD_Sucursales_v1.0.md` | Requerimientos | 1.0 | Propuesto | Operar cobros y consultar ventas por sucursal y negocio | Incorporación en `0390df2` y cambios posteriores en `bbcde9c`. |
| Plan Sucursales | `docs/CobraVoz_IMPLEMENTATION_PLAN_Sucursales_v1.0.md` | Implementación y QA | 1.0 | Plan operativo derivado | Definir migración, sucursal activa, cobros y aceptación | L53 describe la base anterior a la creación de sucursales. |
| PRD 01 · Catálogo y Venta en Caja | `docs/caja_menu/CobraVoz_PRD_01_Catalogo_y_Venta_en_Caja_v0.1.md` | Requerimientos y validación | 0.1 | Borrador para revisión | Definir catálogo, disponibilidad, carrito, cancelación y reservas | Prueba bancaria del 9 de diciembre en «Verificación de la entrega». Total del carrito e importe liquidado separados. |
| PRD 02 · Menú público, Pedidos y Comandas | `docs/caja_menu/CobraVoz_PRD_02_Menu_Publico_Pedidos_y_Comandas_v0.1.md` | Requerimientos y aceptación | 0.1 | Borrador para revisión | Definir publicación por sucursal, pedido, pago, seguimiento y preparación | Contiene criterios MP. Incorporación a `main` en `c132280`. |
| PRD 03 · Modo fila | `docs/caja_menu/CobraVoz_PRD_03_Modo_Fila_v0.1.md` | Requerimientos y validación | 0.1 | Aprobado y congelado | Definir QR abierto, atribución de pagos y cola audible | L44–50 registra dos anuncios simulados, recepción con CoDi real y compatibilidad observada con Santander y Banamex. |
| Orden de implementación | `docs/caja_menu/CobraVoz_Orden_de_Implementacion_v0.1.md` | Secuencia y estado | 0.1 | Plan de implementación vigente | Ordenar incrementos y registrar pruebas del piloto | L21–25 marca Modo fila cerrado, Catálogo en `main`, Caja verificada y Menú pendiente. Este último estado quedó desfasado. |
| Handoff de landing | `docs/landing/CobraVoz_Landing_Design_Development_Handoff_v1.0.md` | Landing y handoff | 1.0 | Especificación consolidada con línea base Desktop y Mobile cerrada | Fijar diseño, copy, interacciones, criterios y activos | §2 fija precedencia. §11 registra excepciones. Anexo A identifica cada PNG y su hash. |
| Decisiones de landing | `docs/landing/DECISIONS.md` | Registro de decisiones | Landing v1.0 | Registro de implementación | Registrar excepciones, pendientes y acceso a la app | `ACC-01` para `/acceso`. `PEND-01` y `PEND-02` para contacto y privacidad. |
| Bugs encontrados | `docs/bugs.md` | Incidencias | Sin declarar | Casillas por incidencia | Registrar hallazgos del piloto | Hay observaciones abiertas con commits relacionados. Las casillas carecen por sí solas de evidencia de cierre o reproducción vigente. |
| Brand Assets | `brand/README.md` | Identidad y distribución | 1.0 | Compilación verificada, aprobación visual pendiente | Identificar master, variantes y usos | Declara la autoridad del Logo Master y la procedencia de las exportaciones. |
| Informe de QA de marca | `brand/QA_REPORT.md` | QA gráfico | Paso 2 · Bloque 2.3 | Pruebas técnicas aprobadas, revisión visual pendiente | Registrar identidad vectorial, reducción y zona segura maskable | Distingue resultado técnico y aprobación visual. |
| Manifiesto de QA | `brand/QA_MANIFEST.json` | Evidencia de marca | Sin versión documental independiente | Sin declarar | Registrar datos de control del paquete | Complemento del informe de QA. |
| Inventario SHA-256 | `brand/FILES_SHA256.txt` | Integridad | Sin versión documental independiente | Sin declarar | Verificar los archivos enumerados | 23 de 23 entradas coincidieron. |
| Licencia de DM Sans | `brand/fonts/OFL.txt` | Licencia de recurso | OFL 1.1 | Licencia incluida | Documentar los términos de distribución | Licencia de tercero del paquete de marca. |
| Marketing v1 | `marketing/v1/README.md` | Archivo histórico | v1 | Video de lanzamiento de noviembre, descrito como histórico | Contextualizar la composición de lanzamiento | El directorio versionado conserva artefactos de composición. |
| Product Evolution & Redesign Master Plan | Fuera de Git · `PRODUCT_EVOLUTION_AND_REDESIGN_MASTER_PLAN.md` | Plan Maestro | 0.1 en la copia localizada | Borrador para revisión | Definir fases, entregables y control de cambios | §4 enumera fuentes por verificar. La v1.0 queda sin localizar. [PRODUCT_EVOLUTION_AND_REDESIGN_MASTER_PLAN.md](https://chatgpt.com/library?file_id=libfile_f8b3f8902fe48191aa5b770b6d2c4caf&account_id=personal) |

## Inventario de recursos gráficos

| Recurso | Ubicación | Evidencia y condición |
|---|---|---|
| Logo Master horizontal | `brand/source-master/CobraVoz_LogoMaster_RutaA_Equilibrada_v1.0_Revision.svg` | Ruta A, VoicePay Symbol, composición A Equilibrada. `brand/README.md` lo identifica como master congelado. |
| Variantes vectoriales | `brand/logos/` | `cobravoz-logo-primary.svg`, `cobravoz-logo-mono-dark.svg`, `cobravoz-logo-inverse-white.svg`, `cobravoz-isotipo-primary.svg` y `cobravoz-wordmark-primary.svg`. Son derivados del paquete v1.0. |
| Iconos de marca e instalación | `brand/icons/`, `public/icons/`, `public/favicon.ico`, `app/icon.svg`, `app/apple-icon.png` | Favicon, Apple Touch y PWA de 192 y 512 px con variantes maskable. `app/manifest.ts` es la referencia de integración. |
| Tipografía | `brand/fonts/` | DM Sans Regular y Bold en WOFF, con licencia. |
| Referencias de QA | `brand/review/` | `favicon-reduction-QA.png`, `logo-variants-reference.png` y `pwa-apple-maskable-QA.png`. |
| Landing Desktop y Mobile | `docs/landing/assets/` | Ocho secciones por formato. El Anexo A del handoff, L748–767, identifica las 16 rutas, dimensiones y hashes. Coincidieron los 16 hashes. Hero Desktop en `docs/landing/assets/cobravoz_cobra_con_tu_voz.png`. |
| Open Graph | `app/opengraph-image.tsx` | Product Hero Social Card, 1200 × 630, introducida en `c5b6148`. La equivalencia visual con el material de referencia queda sin evaluar. [CobraVoz_OG_Image_v1.0_Render_Preview.png](https://chatgpt.com/library?file_id=libfile_428e72f5b2988191a902b5acc61b3a74&account_id=personal) |
| Capturas de producto | `docs/readme/` | Nueve PNG y `recorrido.gif`. Material ilustrativo sin declaración de vigencia como referencia UX. |
| Capturas de lanzamiento | `marketing/v1/videos/launch/composition/.hyperframes/artifacts/snapshots/` | Hoja de contacto y ocho cuadros de la composición histórica. |

## Fuentes de verdad declaradas

| Materia | Fuente declarada y evidencia |
|---|---|
| Alcance y aceptación del MVP | PRD base, L9 y L273. Se identifica junto con UX y Arquitectura como línea base congelada. |
| Flujos, pantallas y estados UX | UX Specification. Autoridad recogida en §1 del plan MVP y §13 de `DESIGN.md`. |
| Arquitectura, datos, pagos y seguridad | Architecture Specification, L7, §1 y L286. L59 identifica PostgreSQL como fuente operativa de estado y evidencia financiera. `adapters/db/README.md`, L9–32, declara autoridad del esquema y migraciones Drizzle. |
| Tokens y representación visual | `docs/DESIGN.md`, §13. Sus ejemplos visuales se subordinan a las especificaciones congeladas cuando hay conflicto. |
| Marca | `brand/README.md`, L5. Logo Master v1.0, Ruta A, composición A Equilibrada. |
| Landing pública | Handoff §2.1. Las aprobaciones Desktop y Mobile gobiernan composición y copy. Los PNG respaldan proporciones e intención. §11 y `DECISIONS.md` registran excepciones. |
| Incrementos | Los planes de MultiNegocio y Sucursales remiten en §1 a sus PRD para el alcance. El orden de Caja, Menú y Modo fila remite a sus tres PRD. Modo fila declara aprobación y congelamiento en su encabezado. |

## Duplicidades y versiones anteriores

- **Duplicidad exacta del logotipo principal.** El SVG del master, `brand/logos/cobravoz-logo-primary.svg` y `public/brand/logos/cobravoz-logo-primary.svg` tienen el mismo SHA-256. También coinciden el favicon ICO y los cuatro PNG PWA entre `brand/icons/` y `public/`. Su uso documentado apunta a copias de distribución deliberadas.
- **Las dos copias externas del PRD base comparten texto.** El PRD de HEAD conserva la etiqueta v1.0 e incorpora cambios posteriores de registro, notificación y enlace. El handoff cita la copia `v1.0(1)` y el adjunto `DESIGN(1).md`. La equivalencia del adjunto de diseño con `docs/DESIGN.md` queda sin determinar. [CobraVoz_PRD_v1.0.md](https://chatgpt.com/library?file_id=libfile_6ce645589b348191ac70b04b2798a6c0&account_id=personal) · [CobraVoz_PRD_v1.0(1).md](https://chatgpt.com/library?file_id=libfile_5f3dfdb5fde481919a84b7f6789d4bec&account_id=personal)
- **Caja y Menú tienen pares con la misma versión y distinto contenido.** El orden de Library presenta Catálogo como siguiente y Caja como pendiente. HEAD recoge la prueba bancaria de Caja del 9 de diciembre. El PRD 02 también difiere en el párrafo de importes y la descripción de la fase de prueba. Ambos pares conservan v0.1. [CobraVoz_Orden_de_Implementacion_v0.1.md](https://chatgpt.com/library?file_id=libfile_d7fb8117d8888191a845ef2dd8100abd&account_id=personal) · [CobraVoz_PRD_02_Menu_Publico_Pedidos_y_Comandas_v0.1.md](https://chatgpt.com/library?file_id=libfile_beeaae9db1e481919f1dc0b9e2e4eb71&account_id=personal)
- **Vigencia parcial de los planes operativos.** «Estado actual» de MultiNegocio y Sucursales conserva la situación previa a cada incremento. El prompt de bootstrap del plan MVP es histórico. Marketing v1 declara su carácter histórico.

## Conflictos documentales

| Tema | Hechos verificables | Alcance de la discrepancia |
|---|---|---|
| Plan Maestro y bloque 0.2 | El encargo cita v1.0. La copia externa declara v0.1 y pide aprobar v1.0 antes de iniciar Fase 00. | Versión aprobada y numeración exacta sin respaldo localizado. |
| Importe del QR dinámico | Arquitectura §7 indica `amount` igual al valor autorizado y después fija `0.01` para el QR real. PRD §3 lo vincula al importe confirmado y sus notas iniciales describen el piloto de un centavo. | Los textos alternan entre total capturado y monto bancario sin distinguirlos en todos los pasajes. El QR abierto de Modo fila tiene reglas propias. |
| Métodos de cobro | PRD y UX incluyen la nota fechada de Enlace. La tabla P02 del PRD, L211, enumera QR y Notificación. | El resumen de P02 quedó desfasado frente al cambio documentado. |
| Menú público y Comandas | El orden «vigente» lo marca pendiente en L25. `c132280` incorpora el incremento y HEAD corrige el tablero después. | El estado quedó desfasado respecto de Git. Sigue sin localizarse el cierre de la prueba bancaria de Menú. |
| Aprobación de incrementos | Los PRD de negocios y sucursales dicen «Propuesto» y los de Caja y Menú dicen «Borrador». El historial contiene sus incrementos y el PRD 01 registra una prueba real. | Los registros de implementación y aprobación tienen estados distintos. |
| Acceso desde la landing | El handoff, L341, dirige «Conoce el piloto» a `#contacto`. `DECISIONS.md`, `ACC-01`, lo dirige a `/acceso`. | La decisión posterior está registrada y ambos textos coexisten. |
| PNG de landing frente a especificación | El handoff §11 registra diferencias en layout móvil de pasos, gráfica de Ventas, espacio del footer, tonos del Hero Desktop y copy de casos de uso. | Son diferencias conocidas con precedencia registrada. Los PNG conservan su integridad. |
| Estado de bugs | `docs/bugs.md` en HEAD conserva abiertas categorías y comandas de días anteriores. `2bfabfa` y `dbfb0a2` registran cambios relacionados. | El registro y el historial tienen estados distintos de actualización. La verificación de cierre queda pendiente. |

## Documentación faltante

| Elemento | Resultado de búsqueda o vigencia |
|---|---|
| Plan Maestro v1.0 aprobado | Sin localizar en árbol, historial Git local o búsqueda por título en Library. La copia localizada declara v0.1. |
| Entregables de Fase 00 | Sin localizar en Git `PROJECT_BASELINE.md`, `SOURCE_REGISTER.md`, `FEATURE_STATUS_MATRIX.md`, `PROGRESS.md` ni `DECISION_LOG.md`, previstos en el Plan Maestro disponible. |
| OpenSpec | Sin evidencia de `openspec/` ni de artefactos OpenSpec en el árbol e historial local consultados. OpenAPI de Pey corresponde al contrato del proveedor. |
| ADR y trazabilidad de incrementos | Arquitectura §1 incluye los 14 ADR del MVP. No se localizaron ADR independientes ni un registro consolidado que vincule decisiones posteriores, aprobaciones, PRD y commits. Git contiene decisiones parciales de landing y referencias a Engram y Plane. |
| Validación consolidada | Sin localizar un cierre verificable de pago bancario desde Menú, webhook y cron alojados, compatibilidad Android/iOS y demo integral. Caja y Modo fila tienen pruebas reales documentadas para sus propios recorridos. |
| Aprobaciones de marca y publicación | El QA de marca declara revisión visual final pendiente. `DECISIONS.md` deja pendientes los destinos de contacto y privacidad. Su estado fuera de Git queda indeterminado. |
| Especificación autónoma de enlace y planes por incremento | El enlace se documenta en PRD, UX, Arquitectura y el adaptador Pey. No se localizó un PRD autónomo ni planes independientes para Caja, Menú y Modo fila. El orden compartido y sus PRD son las referencias disponibles. |

## Recomendaciones

1. **Identificar la revisión aprobada del Plan Maestro** y registrar su ubicación exacta junto al SHA de esta línea base.
2. **Vincular cada incremento a cuatro evidencias** en el registro de fuentes y en la matriz funcional. Conservar el estado del PRD, la aprobación registrada, el commit y la prueba.
3. **Priorizar las discrepancias de importes, métodos de cobro y estado de Menú** antes de especificar pantallas. Registrar ambas formulaciones y vincular la decisión cuando pueda verificarse.
4. **Identificar copias históricas por revisión y procedencia.** Empezar por los pares Git–Library con igual versión y distinto contenido, y vincular activos oficiales con su hash y aprobación.
5. **Vincular las pruebas bancarias y de compatibilidad a casos reproducibles.** Registrar fecha, entorno, método, banco, dispositivo, resultado esperado y observado, con referencias a evidencia y sin datos sensibles.
