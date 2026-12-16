# CobraVoz — Redesign Objectives

**Fase 00 · Bloque 0.5 · v0.1 · Consolidación pendiente de aprobación · 15 diciembre 2026**

## 1. Propósito y estado

Transformar CobraVoz en un MVP comercial pulido, profesional, confiable y fácil de usar, con arquitectura de información acorde con sus capacidades, adaptación multidispositivo e identidad alineada con su visión, sin regresiones ni incorporación automática del roadmap futuro. Fuente: REDESIGN_DIAGNOSIS.md v1.0, CR-01–21; dimensiones 0.5.1–0.5.6 aprobadas en conversación. Los valores son metas, no resultados. La consolidación no deroga ningún requisito aprobado.

## 2. Objetivos principales y trazabilidad

| Objetivo | Resultado | Criterios CR | Objetivos originales |
|---|---|---|---|
| OBJ-01 | Madurez visual | 01,02,03,04,12 | VIS-01–06 |
| OBJ-02 | Confianza financiera | 03,05,06,07,08,09,10 | TRUST-01–08 |
| OBJ-03 | Usabilidad y eficiencia | 08,11,12,13,14,16 | UX-01–10 |
| OBJ-04 | Experiencia multidispositivo | 01,04,11,12,13,15,16 | DEV-01–09 |
| OBJ-05 | Sistema de diseño coherente | 01,02,03,04,06,12,13,15,16,17,18,19 | DS-01–12 |
| OBJ-06 | Estrategia e identidad | 03,10,17,18,20,21 | STR-01–12 |

Prefijos de objetivos originales: OBJ-. Total 57 objetivos y 69 indicadores de referencia. Los 21 CR quedan cubiertos.

## 3. Tablero ejecutivo: 18 KPIs

Cada fila agrupa indicadores relacionados; las submedidas se reportan por separado, sin promediar incumplimientos. Prefijo de referencias: IND-. Todos los resultados actuales: no medidos (NM).

| KPI | Objetivo | Meta | Referencias | Evidencia |
|---|---|---|---|---|
| KPI-01 | OBJ-01 | Calidad visual ≥4/5; cada dimensión ≥3 | VIS-01 | Rúbrica |
| KPI-02 | OBJ-01 | 100% pantallas, jerarquía y feedback crítico; fidelidad sin desviaciones relevantes no autorizadas | VIS-02,03,04,06 | Auditoría visual |
| KPI-03 | OBJ-02 | Confianza percibida ≥4/5; cada dimensión de rúbrica ≥3 | TRUST-01 | Encuesta y rúbrica |
| KPI-04 | OBJ-02 | Comprensión de importes, estados y contexto ≥95% cada uno; recuperación ≥90% | TRUST-02,03,07,08 | Pruebas usuarios |
| KPI-05 | OBJ-02 | Cero confirmaciones falsas, afirmaciones sin respaldo y discrepancias críticas; trazabilidad y estados 100% | TRUST-04,05,06,09,10; DS-07 | Pruebas integración |
| KPI-06 | OBJ-03 | Éxito prioritario ≥95%; general ≥90%; recuperación ≥90% | UX-01,02,08; DEV-05 | Pruebas de tareas |
| KPI-07 | OBJ-03 | Descubrimiento ≥90%; primer clic ≥85% | UX-03,04 | Tree/first-click testing |
| KPI-08 | OBJ-03 | Reducción de tiempo mediano e interacciones innecesarias ≥20% cada una en tareas optimizables | UX-05,06 | Comparativa |
| KPI-09 | OBJ-03 | SEQ ≥6/7; SUS ≥80/100; cobertura prioritaria 100% | UX-09,10,11; DEV-06 | Cuestionarios y registro |
| KPI-10 | OBJ-04 | Calidad ≥4/5 por formato, ninguna dimensión <3; clasificación, formatos, funciones compatibles e interacción 100% | DEV-01,02,03,07,09,11 | Matriz y rúbrica |
| KPI-11 | OBJ-04 | Cero bloqueos de layout, pérdidas de estado, errores críticos o regresiones bloqueantes | DEV-04,10,12; UX-07,12 | Pruebas funcionales |
| KPI-12 | OBJ-05 | Accesibilidad aplicable WCAG 2.2 AA; 100% de requisitos aplicables | VIS-05; DEV-08; DS-10 | Auditoría manual y automatizada |
| KPI-13 | OBJ-05 | Tokens ≥95%; reutilización ≥90%; duplicidades injustificadas y excepciones indocumentadas 0 | DS-02,03,08,13 | Auditoría repositorio |
| KPI-14 | OBJ-05 | Calidad DS y coherencia comprador/comerciante ≥4/5 cada una, dimensiones ≥3 | DS-09,11 | Rúbricas |
| KPI-15 | OBJ-05 | Fundamentos, documentación, variantes, adaptación y fidelidad obligatoria 100%; familias 7/7 | DS-01,04,05,06,12,14 | Inventario y handoff |
| KPI-16 | OBJ-06 | Comprensión valor ≥90%, propósito ≥85%; relevancia y diferenciación ≥4/5 | STR-02,03,04,05 | Pruebas de concepto |
| KPI-17 | OBJ-06 | Nombre, identidad, personalidad y extensibilidad ≥4/5 cada uno; independencia y viabilidad 100% | STR-06,07,08,09,10,13 | Rúbricas y verificaciones |
| KPI-18 | OBJ-06 | Visión, cobertura perfiles, decisiones y separación roadmap 100%; comprensión comercio/plataforma ≥90% | STR-01,11,12,14,15 | Investigación y actas |

## 4. Registro completo de indicadores originales

| ID | Indicador | Meta |
|---|---|---|
| IND-VIS-01 | Calidad visual | ≥4/5 |
| IND-VIS-02 | Cobertura pantallas | 100% |
| IND-VIS-03 | Jerarquía visual | 100% |
| IND-VIS-04 | Feedback crítico | 100% |
| IND-VIS-05 | Accesibilidad visual | WCAG 2.2 AA aplicable |
| IND-VIS-06 | Fidelidad | Sin desviaciones relevantes no autorizadas |
| IND-TRUST-01 | Confianza percibida | ≥4/5 |
| IND-TRUST-02 | Comprensión importes | ≥95% |
| IND-TRUST-03 | Comprensión estados | ≥95% |
| IND-TRUST-04 | Confirmaciones sin evidencia | 0 |
| IND-TRUST-05 | Trazabilidad | 100% |
| IND-TRUST-06 | Afirmaciones seguridad sin respaldo | 0 |
| IND-TRUST-07 | Comprensión acciones ante incidencia | ≥90% |
| IND-TRUST-08 | Identificación contexto | ≥95% |
| IND-TRUST-09 | Discrepancias críticas | 0 |
| IND-TRUST-10 | Cobertura estados | 100% |
| IND-UX-01 | Éxito prioritario | ≥95% |
| IND-UX-02 | Éxito general | ≥90% |
| IND-UX-03 | Descubrimiento sin ayuda | ≥90% |
| IND-UX-04 | Primer clic | ≥85% |
| IND-UX-05 | Reducción tiempo mediano optimizable | ≥20% |
| IND-UX-06 | Reducción interacciones innecesarias optimizables | ≥20% |
| IND-UX-07 | Errores críticos en aceptación | 0 |
| IND-UX-08 | Recuperación exitosa | ≥90% |
| IND-UX-09 | SEQ por tarea | ≥6/7 |
| IND-UX-10 | SUS | ≥80/100 |
| IND-UX-11 | Cobertura recorridos prioritarios | 100% |
| IND-UX-12 | Regresiones bloqueantes nuevas | 0 |
| IND-DEV-01 | Rutas clasificadas | 100% |
| IND-DEV-02 | Formatos requeridos diseñados | 100% |
| IND-DEV-03 | Funciones compatibles | 100% |
| IND-DEV-04 | Bloqueos layout | 0 |
| IND-DEV-05 | Éxito prioritario por formato | ≥95% |
| IND-DEV-06 | SEQ por formato | ≥6/7 |
| IND-DEV-07 | Calidad multidispositivo | ≥4/5 |
| IND-DEV-08 | Accesibilidad aplicable | 100% |
| IND-DEV-09 | Interacción táctil/teclado aplicable | 100% |
| IND-DEV-10 | Pérdida estado por tamaño/orientación | 0 en pruebas |
| IND-DEV-11 | Layouts adaptativos aprobados | 100% |
| IND-DEV-12 | Regresiones bloqueantes por formato | 0 |
| IND-DS-01 | Fundamentos evaluados | 100% |
| IND-DS-02 | Adopción tokens elegibles | ≥95% |
| IND-DS-03 | Reutilización elegible | ≥90% |
| IND-DS-04 | Documentación componentes | 100% |
| IND-DS-05 | Variantes y estados | 100% |
| IND-DS-06 | Familias con patrones | 7/7 |
| IND-DS-07 | Semántica financiera | 100% |
| IND-DS-08 | Duplicidades injustificadas | 0 |
| IND-DS-09 | Calidad DS | ≥4/5 |
| IND-DS-10 | Accesibilidad aplicable | 100% |
| IND-DS-11 | Coherencia comerciante/comprador | ≥4/5 |
| IND-DS-12 | Correspondencia criterios obligatorios | 100% |
| IND-DS-13 | Excepciones indocumentadas | 0 |
| IND-DS-14 | Comportamientos adaptativos documentados | 100% |
| IND-STR-01 | Visión aprobada | 100% |
| IND-STR-02 | Comprensión valor | ≥90% |
| IND-STR-03 | Comprensión propósito | ≥85% |
| IND-STR-04 | Relevancia | ≥4/5 |
| IND-STR-05 | Diferenciación | ≥4/5 |
| IND-STR-06 | Adecuación nombre | ≥4/5 |
| IND-STR-07 | Identidad | ≥4/5 |
| IND-STR-08 | Personalidad | ≥4/5 |
| IND-STR-09 | Escalabilidad marca | ≥4/5 |
| IND-STR-10 | Independencia tecnológica de identidad | 100% aplicable |
| IND-STR-11 | Comprensión comercio/plataforma | ≥90% |
| IND-STR-12 | Cobertura perfiles prioritarios | 100% |
| IND-STR-13 | Verificaciones naming | 100% |
| IND-STR-14 | Decisiones respaldadas | 100% |
| IND-STR-15 | Separación oportunidades futuras | 100% |

Total: 69 indicadores.

## 5. Reglas de medición y aceptación

- Línea base durante Fase 02; mismos recorridos, datos, condiciones, perfil y dispositivo para comparación. Separar latencia de proveedor y tiempo humano. Reducción = (base − nuevo)/base ×100; no aplicar a base cero ni recorridos sin oportunidad justificada.
- Tasas = éxitos/intentos elegibles ×100; reportar numerador, denominador, perfil, dispositivo, versión, entorno y limitaciones. No inferir representatividad estadística de muestras pequeñas. SEQ por tarea y formato; SUS por perfil/superficie pertinente (no es porcentaje). Registrar abandonos y errores, no excluir fracasos de la tasa de éxito.
- Rúbricas: promedio ponderado ≥4/5 y ninguna dimensión <3/5 donde aprobado. Evaluar por formato y superficie, no compensar resultados deficientes. Adopción tokens = propiedades gobernadas que usan tokens aprobados / propiedades elegibles; reutilización = instancias aprobadas / instancias elegibles. Definir elegibilidad antes de medir.
- Estados de evidencia: NM (no medido), cumple, no cumple, no aplicable justificado, bloqueado. Ausencia de evidencia no equivale a cumplimiento. Metas de cero errores se limitan a escenarios ejecutados, no garantizan ausencia en producción.
- Grupos de aceptación heredados: VIS 10 criterios; TRUST 10 gates; UX 12 gates; DEV 14 gates; DS 15 gates; STR 16 gates. Total 77 registros antes de deduplicación. Conservar IDs y textos originales de las dimensiones aprobadas; este consolidado resume, no reemplaza sus listas completas.
- Condiciones no compensables: confirmaciones verificadas (visual y audio), separación importes piloto/comercial/bancario, contexto correcto y autorización, estados y conciliación sin regresión, accesibilidad aplicable, ausencia de bloqueos nuevos, comunicación sin promesas falsas y cambios de activos congelados únicamente con autorización. Una brecha preexistente crítica debe registrarse y resolverse antes de liberar el recorrido afectado; no queda autorizada su implementación por este documento.
- Metas auxiliares aprobadas: Inicio contexto ≥95%, acceso cobro ≥95%, descubrimiento, resumen y acceso Caja/Comandas/Ventas ≥90%, propósito ≥4/5; menú público identificación comercio ≥95%, papel plataforma ≥90%, coherencia ≥4/5 y cero confusiones críticas. Propuesta de valor, naming e identidad: rúbricas ≥4/5, dimensiones ≥3; comparar cuatro escenarios de marca sin ganador anticipado.

## 6. Instrumentos y cobertura heredados

- VIS: rúbrica pesos 20/15/15/15/10/10/10/5 (composición, jerarquía, componentes, identidad, profundidad, tipografía, feedback, detalle); checklist de 10.
- TRUST: pesos 15/15/15/20/10/10/10/5 (profesionalismo, seguridad percibida, importes, estados, transparencia, trazabilidad, recuperación, equilibrio). 12 escenarios: QR sin pago, verificado, pendiente, expirado, tardío, sin conexión, reapertura, webhook duplicado, dos pagos legítimos iguales, cambio de contexto, importe piloto distinto, retorno bancario. Pruebas reales solo autorizadas.
- UX: 22 tareas TASK-01–22 (15 comerciante, 7 comprador); card sorting, tree testing, first click, SEQ, SUS y comparación. Tareas: voz, manual, confirmación, Mostrador, Caja, cancelar preventa, ventas día, detalle, crear producto, editar precio/disponibilidad, existencias, cambiar contexto, publicar menú, comanda, recuperar incidencia, acceder menú, seleccionar sucursal, agregar productos, confirmar pedido, pagar, consultar estado, recuperar pedido.
- DEV: niveles A responsive, B adaptativo, C especializado; 26 rutas de referencia a clasificar; 42 combinaciones iniciales de recorridos y formatos. Viewports CSS 320×568, 390×844, 430×932, 768×1024, 1024×768, 1280×800, 1440×900, 1920×1080 (no breakpoints definitivos). Rúbrica pesos 25/20/20/15/10/10 (espacio, contexto, navegación, interacción, densidad, coherencia).
- DS: cuatro niveles, siete familias, 12 requisitos documentales DOC-DS-01–12; rúbrica pesos 15/15/15/15/10/10/10/10 (fundamentos, modularidad, variantes, coherencia, adaptación, accesibilidad, documentación, escalabilidad). Coherencia superficies pesos 25/20/20/15/10/10 (lenguaje, componentes, semántica, interacción, marca, madurez).
- STR: propuesta valor pesos 25/25/20/15/15 (claridad, relevancia, diferenciación, credibilidad, alcance); naming 20/15/15/15/10/10/10/5 (visión, escalabilidad, diferenciación, memoria, pronunciación, afinidad, confianza, independencia); identidad 20/20/15/15/15/10/5 (visión, confianza, personalidad, memoria, versatilidad, afinidad, dispositivos); escenarios marca 25/20/20/10/15/10 (alineación, diferenciación, escalabilidad, activos, transición, viabilidad). NAME-01–08: marcas México, conflictos fonéticos/conceptuales, clases, dominios, redes, aplicaciones similares, significados, extensibilidad. Verificación preliminar no equivale a autorización legal.

## 7. Registro de evidencia

Cada resultado incluirá KPI/indicador/gate, versión/commit, alcance, fecha, evaluador, método, evidencia, numerador/denominador o rúbrica, línea base, meta, resultado, estado y acción pendiente. Responsable propuesto: propietario aprueba; ChatGPT apoya estrategia/diseño y análisis; Codex inspecciona y ejecuta pruebas autorizadas; usuarios aportan evidencia de percepción y usabilidad. Recursos y responsables definitivos en 0.6.

## 8. Hitos y cierre

Fase 01 investigación; 02 línea base y auditoría; 03 decisión estratégica; 04 dirección visual; 05 sistema de diseño; 06 evaluación por pantalla y recorrido; 07 revisión transversal; 08 handoff con aceptación; 09 implementación y pruebas; 10 comparación final. El cierre requiere evidencia de cada meta aplicable y cumplimiento de gates, o decisión explícita sobre desviaciones no críticas; ninguna excepción puede declarar cumplido un requisito crítico fallido. No hay puntuación global que compense fallos.

## 9. Decisiones propuestas

DEC-0501 adoptar seis objetivos; DEC-0502 adoptar 18 KPIs agrupados; DEC-0503 mantener 57 objetivos y 69 indicadores de referencia; DEC-0504 preservar seis grupos de aceptación; DEC-0505 adoptar protocolo de medición y registro; DEC-0506 exigir validación no compensable; DEC-0507 incorporar este documento y cerrar 0.5 tras aprobación. Pendientes: línea base, muestras, dispositivos, presupuesto, auditoría técnica, evidencia real, sincronización con repositorio. No se ha modificado código ni decidido identidad.
