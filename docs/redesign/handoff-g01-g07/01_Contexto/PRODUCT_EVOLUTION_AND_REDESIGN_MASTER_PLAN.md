# CobraVoz — Product Evolution & Redesign Master Plan

**Versión:** v1.0 · **Estado:** Aprobado en conversación · **Fecha de sincronización:** 15 de diciembre de 2026

## 1. Contexto y justificación

CobraVoz nació como un asistente de cobros por voz para pequeños comerciantes, con QR CoDi y confirmación audible de pagos verificados. La aplicación ya cuenta con un avance de implementación y una identidad visual definida. Sin embargo, su interfaz se percibe plana, sencilla y poco diferenciada para un producto que debe transmitir confianza financiera.

La evolución del producto incorpora propuestas de enlaces de pago, catálogo y ventas, tienda en línea y pedidos, y modo fila con QR de mostrador y anuncios de pagos. Estas capacidades justifican revisar la visión, posicionamiento, arquitectura de marca y experiencia integral antes de rediseñar pantallas.

Este plan no presupone un cambio de nombre, logo, arquitectura o alcance funcional. La premisa es evolucionar, no reemplazar por defecto.

## 2. Objetivos

- Elevar la confianza, claridad, profesionalismo y madurez visual de CobraVoz.
- Comprender el mercado y las necesidades de comerciantes mediante evidencia.
- Validar visión, propuesta de valor, posicionamiento y capacidad de expansión.
- Evaluar la marca actual y decidir si conservarla, evolucionarla o sustituirla.
- Mejorar jerarquías, navegación, componentes y estados sin añadir fricción a los cobros.
- Generar referencias high-fidelity y especificaciones verificables antes de implementar.
- Mantener trazabilidad entre decisiones de producto, diseño y código.

## 3. Alcance y restricciones

Incluye la aplicación existente, sus módulos, navegación, pantallas, estados, responsive, accesibilidad, lenguaje, sistema de diseño y evaluación de marca. Incluye análisis de funcionalidades aprobadas pendientes, separadas de las implementadas. Si se aprueba una nueva identidad, se evaluará su impacto en landing, dominio, redes, PWA, Open Graph y documentación.

No incluye automáticamente nuevas funcionalidades, migraciones de arquitectura, cambio de proveedor de pagos, cambio de marca ni modificación de la landing aprobada. Cualquier ampliación requiere solicitud de cambio y aprobación. Los mockups no constituyen evidencia de funcionamiento ni sustituyen las especificaciones.

## 4. Fuentes de verdad y verificación inicial

Inventariar en fase 00: PRD v1.0, UX Specification v1.0, Architecture Specification v1.0, DESIGN.md, identidad y Logo Master v1.0, landing y handoff aprobados, Open Graph aprobado, repositorio actual, y PRD recientes de enlaces de pago, catálogo/ventas, tienda/pedidos y modo fila, junto con el documento de orden de implementación. Confirmar títulos, versiones, rutas, estado y alcance exactos con el repositorio; esta versión no afirma haber inspeccionado esos archivos.

Registrar cada requisito como implementado y comprobado, implementado sin comprobar, aprobado pendiente, propuesta o descartado. En conflictos, no sobrescribir decisiones: documentar discrepancia y solicitar resolución. Las reglas de confirmación verificada, idempotencia, privacidad y seguridad vigentes se preservan salvo cambio formal.

## 5. Principios rectores

- Confianza basada en información verificable, no en adornos o sellos sin respaldo.
- Simplicidad funcional y riqueza visual con propósito.
- Mobile-first, con adaptación al contexto de caja, escritorio y terminal cuando proceda.
- Accesibilidad, contraste, interacción táctil, legibilidad y alternativas a la voz.
- Coherencia de componentes, lenguaje y estados entre módulos.
- Preservar la rapidez de cobro y evitar cambios regresivos.
- Evidencia antes de preferencias; distinguir hallazgos, hipótesis y decisiones.
- No confundir pago creado, pendiente, confirmado, expirado o con incidencia.

## 6. Metodología y responsabilidades

ChatGPT: investigación pública, síntesis, estrategia, análisis UX, dirección visual, generación de imágenes, especificaciones y revisión de propuestas. Codex: inventario técnico de rutas y componentes, captura de aplicación real, auditoría de tokens, implementación y pruebas. El propietario del producto aprueba decisiones y desbloquea fases. Las herramientas no sustituyen validación con usuarios reales.

Ciclo de trabajo: preparar evidencia → analizar → plantear alternativas y recomendaciones → discutir → aprobar → registrar y congelar → avanzar. No modificar código de producción durante las fases de exploración; se permiten inspecciones de solo lectura y prototipos aislados autorizados. No declarar una fase terminada si faltan sus criterios; registrar excepciones explícitamente.

## 7. Hoja de ruta

### Fase 00 — Preparación y contexto
**Objetivo:** establecer la línea base y las condiciones del proyecto.

**Dependencia:** aprobación del presente plan.

**Actividades:** recopilar fuentes de verdad; inventariar funcionalidades y versiones; definir alcance, actores, dispositivos y restricciones; establecer repositorio de evidencias y matriz de trazabilidad; capturar métricas disponibles y señalar datos ausentes.

**Entregables:** `PRODUCT_CONTEXT.md`, `SOURCE_OF_TRUTH.md`, `FEATURE_INVENTORY.md`, `REDESIGN_DIAGNOSIS.md`, `REDESIGN_OBJECTIVES.md`, `REDESIGN_SCOPE.md`, `PHASE_00_CONSOLIDATED.md`, `PROGRESS.md`, `DECISION_LOG.md`.

**Criterio de aceptación:** inventario validado por el propietario; discrepancias y pendientes identificados; alcance y reglas de trabajo aprobados. No exigir métricas inexistentes: definir cómo obtenerlas.

### Fase 01 — Market & Competitive Research
**Objetivo:** entender patrones de mercado, confianza financiera y oportunidades de diferenciación.

**Dependencia:** fase 00 aprobada.

**Actividades:** seleccionar competidores directos en México, soluciones de cobro QR, terminales, POS y referentes fintech internacionales; analizar onboarding, inicio, cobro, confirmación, ventas, catálogo, pedidos y navegación según aplique; comparar densidad, jerarquía, colores, componentes, mensajes y estados; documentar fuentes, fecha, país y versión visible; distinguir observación de inferencia. Investigar necesidades de usuarios mediante evidencia disponible y, si es posible, entrevistas con comerciantes. No inferir eficacia a partir de estética.

**Entregables:** `MARKET_RESEARCH.md`, `COMPETITIVE_MATRIX.md`, `REFERENCE_LIBRARY.md`, `UX_PATTERN_LIBRARY.md`, `RESEARCH_INSIGHTS.md`.

**Criterio de aceptación:** referencias verificables, comparaciones homogéneas, patrones aprovechables, antipatrones, oportunidades y preguntas abiertas priorizadas. Sin copiar identidades de terceros.

### Fase 02 — Product & UX Audit
**Objetivo:** entender la aplicación real antes de proponer cambios.

**Dependencias:** fases 00 y 01.

**Actividades:** Codex inventaría rutas, pantallas, componentes, tokens y estados; obtener capturas reales en tamaños representativos; recorrer flujos de cobro por voz y manual, QR, ventas, recuperación y módulos adicionales según estado; auditar navegación, accesibilidad, consistencia, tiempos, errores y confianza; clasificar problemas por severidad, evidencia e impacto. Separar problemas de UI, UX, implementación y producto.

**Entregables:** `SCREEN_INVENTORY.md`, `PRODUCT_AUDIT.md`, `UX_ISSUE_REGISTER.md`, `DESIGN_SYSTEM_AUDIT.md`, capturas de línea base.

**Criterio de aceptación:** inventario reconciliado con la matriz funcional; problemas trazables a evidencia; prioridades acordadas; ninguna modificación de código por defecto.

### Fase 03 — Product & Brand Strategy
**Objetivo:** definir hacia dónde evoluciona el producto y si su marca sigue siendo adecuada.

**Dependencias:** investigación y auditoría aprobadas.

**Actividades:** desarrollar los diez bloques del apartado 8 individualmente, incorporando evidencia y preguntas adicionales. Evaluar modelo comercial, adopción, confianza y límites del servicio sin convertir hipótesis en compromisos de implementación.

**Entregables:** documentos estratégicos del apartado 8 y `PRODUCT_BRAND_STRATEGY.md` consolidado.

**Criterio de aceptación:** visión, público, valor, posicionamiento, personalidad, arquitectura de marca, voz y ruta de identidad aprobados; impactos de cambios y dudas pendientes explícitos. Si procede cambiar nombre o logo, validar alternativas y aprobar activos antes de congelar la fase; una búsqueda preliminar de marca no equivale a autorización legal.

### Fase 04 — Visual Direction
**Objetivo:** traducir estrategia aprobada en una dirección estética y de interacción.

**Dependencia:** fase 03 aprobada.

**Actividades:** elaborar moodboards y rutas visuales diferenciadas; explorar superficies, profundidad, contraste, iconografía, tipografía, lenguaje visual y composición; comparar alternativas en una muestra representativa de interfaz, sin congelar todavía pantallas definitivas; justificar cada ruta frente a confianza y facilidad de uso.

**Entregables:** `VISUAL_DIRECTION.md`, referencias y estudios visuales, criterios de evaluación.

**Criterio de aceptación:** una dirección seleccionada con razones, elementos a conservar, evitar y explorar; coherencia con marca y necesidades del comerciante.

### Fase 05 — Design System Evolution
**Objetivo:** construir la base reusable del rediseño.

**Dependencia:** fase 04 aprobada.

**Actividades:** revisar paleta semántica, tipografía, espaciado, grid, radios, elevaciones, bordes, iconos, movimiento y componentes; definir variantes, interacción, estados, responsive y accesibilidad; mapear tokens actuales a propuestos; definir tratamiento visual y textual de estados financieros. Conservar tokens y componentes válidos; documentar cambios incompatibles.

**Entregables:** `DESIGN_SYSTEM_EVOLUTION.md`, catálogo de componentes y variantes, matriz de tokens, reglas de accesibilidad y propuesta de actualización de `DESIGN.md`.

**Criterio de aceptación:** sistema coherente, componentes reutilizables, contraste y estados definidos; cambios justificados y aprobados antes de implementarlos. Los nuevos patrones surgidos en fase 06 se incorporan mediante cambios versionados.

### Fase 06 — Screen-by-Screen Redesign
**Objetivo:** rediseñar cada pantalla y estado con aprobación individual.

**Dependencia:** fase 05 aprobada e inventario vigente.

**Actividades:** priorizar pantallas por dependencia e impacto; aplicar el protocolo del apartado 9; generar mockups high-fidelity únicamente después de discutir la propuesta conceptual; revisar estados alternos y variantes responsive; congelar cada pantalla antes de continuar.

**Entregables:** carpeta por pantalla con captura actual, análisis, propuesta, imágenes, especificaciones y aprobación; `SCREEN_REDESIGN_TRACKER.md`.

**Criterio de aceptación:** todas las pantallas dentro del alcance aprobadas; estados, interacciones y relaciones con otras vistas documentados; discrepancias o mejoras sistémicas gestionadas formalmente.

### Fase 07 — Holistic Design Review
**Objetivo:** validar que las pantallas funcionan como un producto único.

**Dependencia:** fase 06 completada.

**Actividades:** revisar flujos de punta a punta, consistencia de navegación, acciones, textos, confirmaciones, accesibilidad, responsive y confianza; crear secuencias o prototipos si se autorizan; realizar pruebas de usabilidad con comerciantes cuando sea viable; registrar hallazgos y solicitar cambios puntuales a piezas congeladas.

**Entregables:** `HOLISTIC_DESIGN_REVIEW.md`, mapas de flujos, resultados de pruebas, lista de correcciones.

**Criterio de aceptación:** problemas críticos resueltos; flujos coherentes; limitaciones de validación documentadas. Si no se realizaron pruebas con usuarios, indicar que la aprobación no equivale a validación empírica.

### Fase 08 — Developer Handoff
**Objetivo:** entregar especificaciones suficientes para implementar con fidelidad.

**Dependencia:** fase 07 aprobada.

**Actividades:** consolidar imágenes congeladas, tokens, medidas, componentes, layouts, estados, interacciones, assets, requisitos de accesibilidad y referencias a requisitos funcionales; mapear rutas y componentes reales; definir orden de implementación, pruebas y dependencias con PRD pendientes; entregar instrucciones a Codex.

**Entregables:** `DEVELOPER_HANDOFF.md`, `IMPLEMENTATION_ORDER.md`, `ACCEPTANCE_TEST_MATRIX.md`, recursos visuales y especificaciones finales.

**Criterio de aceptación:** Codex puede elaborar un plan de implementación sin inventar decisiones de diseño; referencias versionadas y criterios verificables; no hay ambigüedades críticas sin resolver.

### Fase 09 — Implementation
**Objetivo:** llevar el diseño aprobado al código con riesgo controlado.

**Dependencia:** handoff aprobado y plan técnico revisado.

**Actividades:** implementar en ramas o cambios acotados; actualizar primero las bases compartidas según dependencias; implementar por módulos; ejecutar pruebas unitarias, integración y regresión; obtener capturas comparables; revisar cambios con el propietario. Evitar cambios colaterales de lógica financiera y mantener capacidad de reversión.

**Entregables:** planes técnicos por lote, cambios de código, resultados de pruebas, capturas y `IMPLEMENTATION_LOG.md`.

**Criterio de aceptación:** cambios trazables a especificaciones; pruebas satisfactorias; incidencias críticas resueltas; desviaciones visuales o funcionales aprobadas explícitamente.

### Fase 10 — Final Validation
**Objetivo:** comprobar fidelidad, calidad funcional y preparación para liberar.

**Dependencia:** implementación completa.

**Actividades:** contrastar implementación y referencias en dispositivos relevantes; validar accesibilidad, permisos, redes inestables, recuperación, errores y flujos financieros; revisar regresiones y rendimiento; comprobar que el audio de confirmación solo se emite en pagos nuevos verificados conforme a requisitos vigentes; validar recursos de marca si cambiaron; definir checklist de lanzamiento y reversión.

**Entregables:** `FINAL_VALIDATION_REPORT.md`, `RELEASE_CHECKLIST.md`, evidencias, incidencias pendientes y recomendaciones posteriores.

**Criterio de aceptación:** criterios del handoff satisfechos; sin defectos críticos abiertos; limitaciones y riesgos residuales aceptados; autorización expresa de lanzamiento. El despliegue no es automático.

## 8. Banco de preguntas estratégicas — Fase 03

Cada bloque se trabaja por separado: presentar evidencia, discutir preguntas, explorar alternativas, recomendar, decidir, documentar y congelar. Las preguntas son abiertas; pueden ampliarse durante las fases 01 y 02. Registrar respuesta, evidencia, incertidumbre, decisión e implicaciones.

### 3.1 Visión y evolución — PRODUCT_VISION.md
- ¿Qué es CobraVoz hoy y qué queremos que sea en uno, tres y cinco años?
- ¿Asistente de cobros, plataforma de pagos o herramienta de gestión comercial?
- ¿La voz es el núcleo de la propuesta o una modalidad de interacción entre varias?
- ¿Cómo encajan enlaces, catálogo, tienda, pedidos y modo fila en una misma visión?
- ¿Qué capacidades futuras tienen sentido y cuáles quedan explícitamente fuera?
- ¿Debe ser independiente de CoDi a largo plazo? ¿Qué dependencias limitan esa posibilidad?
- ¿Cómo mediremos el éxito: adopción, recurrencia, tiempo de cobro, errores, retención u otros indicadores?
- ¿Qué hipótesis de modelo comercial, costos y sostenibilidad necesitan validación?

### 3.2 Mercado y público — TARGET_AUDIENCE.md
- ¿Quién es el cliente ideal inicial y quién queda fuera del segmento prioritario?
- ¿Negocios formales, informales o ambos? ¿Qué sectores y tamaños presentan mayor necesidad?
- ¿Quién contrata, configura, cobra y consulta las ventas? ¿Qué roles requieren distintos permisos?
- ¿Qué nivel de conocimiento tecnológico y financiero tienen los usuarios?
- ¿Cuáles son sus barreras de adopción, temores, hábitos de efectivo y expectativas de soporte?
- ¿Cómo cambian las necesidades entre un puesto, una cafetería y un negocio con sucursales?
- ¿Qué necesidades tiene el comprador que escanea el QR o realiza un pedido?
- ¿Cómo afectan ruido, conectividad, iluminación, dispositivos compartidos y filas al uso?

### 3.3 Propuesta de valor — VALUE_PROPOSITION.md
- ¿Qué problema principal resolvemos y con qué frecuencia ocurre?
- ¿Por qué elegirnos frente al efectivo, una app bancaria, un POS u otra solución de cobros?
- ¿Qué valor aportamos más allá del procesamiento o confirmación del pago?
- ¿La voz es una ventaja sostenible? ¿Qué otras ventajas pueden ser difíciles de replicar?
- ¿Priorizamos rapidez, facilidad, accesibilidad, costo, confianza o gestión integral?
- ¿Qué resultados concretos puede obtener un comerciante y cómo los comprobaríamos?
- ¿Qué expectativas o promesas no podemos respaldar todavía?

### 3.4 Posicionamiento — BRAND_STRATEGY.md (parte 1)
- ¿En qué categoría queremos competir y con cuáles productos queremos ser comparados?
- ¿Qué términos describen fielmente nuestro papel y cuáles podrían confundirnos con una institución financiera regulada?
- ¿Qué lugar ocupan innovación, accesibilidad, profesionalismo y precio en nuestro posicionamiento?
- ¿Cómo explicaríamos el producto en una frase sin enumerar todas sus funciones?
- ¿Qué queremos que recuerde un comerciante después de conocerlo?
- ¿Cuál es nuestro mercado inicial y qué condiciones justificarían expandirnos?

### 3.5 Personalidad y percepción — BRAND_STRATEGY.md (parte 2)
- ¿Qué emociones y atributos debe transmitir la marca?
- ¿Cómo expresar seguridad sin parecer un banco tradicional, e innovación sin intimidar?
- ¿Qué percepción queremos generar en los primeros segundos de uso?
- ¿Qué estilos visuales, metáforas y mensajes debemos evitar?
- ¿Dónde ubicarnos en los espectros tradicional–innovadora, institucional–cercana, minimalista–expresiva, popular–premium, conservadora–audaz, financiera–tecnológica y formal–conversacional?
- ¿Qué evidencia permitiría validar que esa personalidad es apropiada para el público?

### 3.6 Naming — NAMING_EVALUATION.md
- ¿CobraVoz representa el producto actual y su evolución?
- ¿Limita la percepción a cobros por voz? ¿Es fácil de pronunciar, recordar, escribir y recomendar?
- ¿Transmite confianza y funciona lingüísticamente en México y posibles mercados latinoamericanos?
- ¿Puede ser marca principal de una familia de servicios?
- ¿Conviene un nombre descriptivo, conceptual, abstracto o inventado?
- ¿Qué impacto comercial, técnico y operativo tendría cambiarlo?
- Si procede explorar alternativas: definir criterios, generar candidatos, evaluar asociaciones y pronunciación, comprobar preliminarmente dominios, redes y conflictos marcarios; documentar la necesidad de revisión legal antes de adopción definitiva.

### 3.7 Identidad visual — BRAND_IDENTITY_AUDIT.md
- ¿Logo e isotipo representan la personalidad y los atributos buscados?
- ¿Su asociación con voz, pagos y tecnología sigue siendo pertinente?
- ¿Paleta y tipografía transmiten confianza, diferenciación y madurez?
- ¿Funciona la identidad a tamaños pequeños, en PWA, QR, terminales y materiales físicos?
- ¿Qué activos conservan valor y cuáles presentan problemas verificables?
- ¿Basta una evolución o existe justificación para una nueva identidad?
- Si procede: explorar rutas, validar legibilidad y reproducción, aprobar variantes y preparar inventario de migración.

### 3.8 Arquitectura de marca y escalabilidad — BRAND_ARCHITECTURE.md
- ¿Una marca única, submarcas o una familia de productos?
- ¿Cómo se relacionan cobros, terminal, ventas, tienda y futuros servicios?
- ¿Qué convenciones de naming aplicar a módulos y funcionalidades?
- ¿Puede crecer la marca hacia otros tipos de comercio o mercados sin perder claridad?
- ¿Debe funcionar independientemente de la tecnología de pago utilizada?
- ¿Qué estructura evita fragmentar la experiencia o añadir complejidad innecesaria?

### 3.9 Comunicación y confianza — BRAND_VOICE.md
- ¿Cómo hablamos a comerciantes y compradores? ¿Qué términos financieros requieren explicación?
- ¿Cómo comunicamos pagos pendientes, verificados, expirados, errores e incidencias sin inducir a error?
- ¿Qué información necesita el usuario para entender quién recibe el pago y qué hacer ante un problema?
- ¿Cómo comunicar privacidad, seguridad, soporte y límites reales del servicio sin promesas infundadas?
- ¿Qué voz y tono emplear en app, landing, mensajes, audio y materiales comerciales?
- ¿Cómo mantener claridad bajo presión, ruido o falta de conexión?

### 3.10 Consolidación — PRODUCT_BRAND_STRATEGY.md

Comparar cuatro rutas: A conservar marca; B evolucionar identidad manteniendo nombre; C cambiar nombre conservando parte de la identidad; D rebranding completo. Evaluar alineación estratégica, confianza, diferenciación, escalabilidad, esfuerzo, riesgos y costo de migración. No utilizar una puntuación como sustituto del juicio: documentar pesos y evidencias si se emplea una matriz.

Consolidar decisiones, hipótesis no validadas, alcance de marca, activos afectados, dependencias y acciones posteriores. Aprobar una ruta explícitamente. Si no se decide cambiar, la identidad actual permanece vigente. Cualquier nuevo nombre o logotipo será aprobado por separado.

## 9. Protocolo de rediseño individual

1. Identificar pantalla, ruta, módulo, requisitos y estados.
2. Adjuntar captura real y contexto de uso.
3. Analizar propósito, acciones principales, jerarquía, problemas y evidencia.
4. Relacionar oportunidades con referentes y sistema de diseño aprobado.
5. Proponer estructura y alternativas; discutir antes de generar imágenes.
6. Aprobar dirección conceptual.
7. Generar mockup high-fidelity; identificarlo como referencia, no interfaz ejecutable.
8. Iterar puntualmente sin modificar elementos congelados ajenos al alcance.
9. Especificar layout, medidas, tokens, componentes, copy, comportamiento, navegación y responsive.
10. Cubrir estados pertinentes: inicial, vacío, carga, éxito, pendiente, error, expiración, desconexión, permisos, recuperación, deshabilitado y confirmaciones.
11. Revisar contraste, foco, lectura, objetivos táctiles, alternativa manual y consistencia de estados financieros.
12. Aprobar y congelar imagen y especificación; actualizar tracker y continuar.

Orden de pantallas: se definirá tras la auditoría, priorizando patrones compartidos y flujos críticos. No asumir que la aplicación conserva únicamente las pantallas del MVP original.

Plantilla por pantalla: ID / ruta / versión / estado de aprobación / captura base / propósito / requisitos / problemas / referentes / propuesta / mockups / especificación / estados / responsive / criterios de aceptación / decisión y fecha.

## 10. Gestión documental y control de versiones

```text
redesign/
├── PRODUCT_EVOLUTION_AND_REDESIGN_MASTER_PLAN.md
├── PROGRESS.md
├── DECISION_LOG.md
├── CHANGE_LOG.md
├── 00-preparation/
├── 01-research/
├── 02-product-audit/
├── 03-product-brand-strategy/
├── 04-visual-direction/
├── 05-design-system/
├── 06-screen-redesign/
├── 07-design-review/
├── 08-developer-handoff/
├── 09-implementation/
└── 10-validation/
```

La estructura es propuesta; verificar convenciones del repositorio en fase 00. Mantener una copia canónica versionada y referencias relativas. No incluir secretos, credenciales ni datos reales sensibles en capturas o prompts.

Versiones v0.x para borradores; v1.0 para primera aprobación; revisiones posteriores con incremento según alcance e historial. Mantener referencias visuales originales aprobadas, sin reemplazarlas silenciosamente. Registrar fecha, autor/responsable, alcance y motivo de cada cambio.

## 11. Aprobación, congelamiento y gestión de cambios

Estados de entregable: pendiente, en curso, en revisión, aprobado/congelado, bloqueado o requiere revisión. La aprobación explícita del propietario es necesaria para congelar; el silencio no constituye aprobación.

Cada cierre incluye objetivo, entregables, verificación de criterios, pendientes, riesgos, decisiones, dependencias y solicitud de aprobación. Solo después se abre la fase siguiente. Se pueden realizar revisiones internas sin cerrar fases.

Para reabrir una decisión: registrar solicitud con ID, justificación, evidencia, elementos afectados, opciones, impacto en requisitos/diseño/código, riesgos y nueva versión. El propietario aprueba o rechaza. Actualizar documentos dependientes solo tras aprobación. No modificar la landing ni el Logo Master congelados por una decisión implícita.

## 12. Seguimiento inicial

| Fase | Estado |
|---|---|
| 00 Preparación y contexto | Pendiente |
| 01 Market & Competitive Research | Pendiente |
| 02 Product & UX Audit | Pendiente |
| 03 Product & Brand Strategy | Pendiente |
| 04 Visual Direction | Pendiente |
| 05 Design System Evolution | Pendiente |
| 06 Screen-by-Screen Redesign | Pendiente |
| 07 Holistic Design Review | Pendiente |
| 08 Developer Handoff | Pendiente |
| 09 Implementation | Pendiente |
| 10 Final Validation | Pendiente |

Avance de ejecución: 0/11 fases. La planificación preliminar está consolidada en este borrador, aún no aprobado. No se han iniciado investigaciones, auditorías ni rediseños bajo este plan.

## 13. Riesgos y asuntos abiertos

| Riesgo / asunto | Tratamiento |
|---|---|
| Alcance funcional cambiante | Inventario de PRD y matriz de estado; control de cambios |
| Desalineación entre mockup y código | Especificaciones verificables y capturas comparables |
| Rebranding prematuro | Evaluación estratégica previa a dirección visual |
| Inconsistencia entre pantallas | Sistema compartido y revisión integral |
| Regresión de cobros o confirmaciones | Pruebas de estados y preservación de reglas financieras |
| Investigación sin usuarios reales | Identificar hipótesis y límites; buscar validación directa |
| Referencias competitivas desactualizadas | Registrar fechas, mercados, versiones y fuentes |
| Dependencia de documentación no verificada | Confirmar fuentes y resolver discrepancias en fase 00 |

## 14. Próximo paso

Versión v1.0 aprobada en conversación; fase 00 desarrollada. Véase PHASE_00_CONSOLIDATED.md para su estado de cierre. No se aprueba por este documento ninguna modificación de nombre, logotipo, código, funcionalidad o identidad.

## Anexo de ejecución ágil — 15 diciembre 2026

Conservar las fases y requisitos. Agrupar investigación y auditoría; una aprobación por entregable o decisión relevante; eliminar cuestionarios repetidos; mantener aprobación individual de pantallas en fase 06. Meta de transferencia: fase 07 aprobada, agentes comienzan fase 08. No adelantar implementación. Los detalles de alcance del cierre se proponen en REDESIGN_SCOPE.md.
