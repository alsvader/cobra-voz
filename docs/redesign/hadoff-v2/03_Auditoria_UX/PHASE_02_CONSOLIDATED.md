# CobraVoz — Fase 02: cierre de auditoría de producto y UX

**v1.0 · 15 diciembre 2026 · Aprobado y congelado por el Product Owner**

## 1. Fuentes y alcance

- COBRAVOZ_PHASE_02.zip: PRODUCT_UX_AUDIT.md, SCREEN_INVENTORY.md, EVIDENCE_INDEX.md, AUDIT_MANIFEST.md, BROWSER_OBSERVATIONS.json y SCREENSHOTS/. Preservar los originales.
- CobraVoz_Fase_00.zip: FEATURE_INVENTORY, REDESIGN_DIAGNOSIS, REDESIGN_OBJECTIVES, REDESIGN_SCOPE, SOURCE_OF_TRUTH y consolidado.
- COMPETITIVE_RESEARCH.md v1.0 aprobado; PRODUCT_EVOLUTION_AND_REDESIGN_MASTER_PLAN.md.
- Revisión independiente del ZIP: integridad de compresión, conteo de PNG, lectura de informes, contraste documental y muestra visual de ocho capturas. No se volvió a ejecutar la aplicación ni las pruebas.

La auditoría de Codex declara main / dbfb0a227159cff0c3c527b8e384ac4d7eecec23, igual a Fase 00, con modificación preexistente de docs/bugs.md. 26 rutas, 32 superficies, 87 capturas (46 móvil, 9 tablet vertical, 10 horizontal, 22 escritorio), 438/438 pruebas ejecutadas según su manifiesto, 12 hallazgos (1 P0, 8 P1, 3 P2). Entorno local, datos sintéticos, Pey simulado, STT remoto deshabilitado. No constituye auditoría de seguridad, cumplimiento, producción o experiencia de usuarios.

## 2. Conciliación con la Fase 00

El alcance de rutas coincide (26 páginas); los 32 IDs S desglosan superficies y estados, no nuevas funcionalidades. Se mantiene la matriz original de 42 capacidades (37 I, 3 P, 1 pendiente, 1 futura); no se recalifican como validadas por observar una pantalla o pasar pruebas de suite. Evidencia complementaria por familia:

| Capacidades (prefijo CV-) | Superficies / observación nueva | Límites |
|---|---|---|
| ID-01–03 | S02–03: acceso y error, sesión local | Registro completo, aislamiento desplegado y sesión expirada pendientes |
| NEG-01–02, SUC-01–02 | S25–28, S04: selección, contexto y altas visualizadas | Renombrar/deshabilitar/reactivar y persistencia de altas no comprobados de extremo a extremo |
| COB-01–09 | S04–09, S24, S30–32: confirmación manual, QR, espera, recarga, consulta, estados, retorno directo y cierre modal | Voz real, notificación, enlace bancario, webhook y cron de producción no comprobados; AUD-001 |
| MF-01–04 | S10: QR fijo de prueba, simulación y feedback visual | Audio físico, concurrencia, recuperación evento perdido y compatibilidad real pendientes; MF-03 sigue parcial |
| CAT-01–05 | S12–16: catálogo, categorías, edición, oferta y stock por sucursal | Persistencia por UI y carga de imágenes no comprobadas; stock visible confirma capacidad ya inventariada |
| CAJ-01–03 | S11, S08: carrito, cancelación, emisión de QR simulado | Reserva/consumo/liberación y concurrencia no revalidados integralmente |
| MEN-01–02, PED-01–03 | S17–21,30–31: publicación, vista previa, oferta, validación WhatsApp, pedido y seguimiento simulado | PED-02 parcial, PED-03 futuro, continuidad tras pagar por validar; banco no probado |
| COM-01–04 | S22: tablero vacío y pedido pagado | Transiciones, avisos enviados y aceptación tardía no revalidados; COM-03 parcial, COM-04 pendiente |
| VEN-01–02 | S23–24: totales, filtros, detalle y referencias | Filtros combinados, semántica de importe y método/contexto por resolver |
| CFG-01, PUB-01, PWA-01 | S29, S01, S32: preferencias, landing y offline en Chromium | Service worker bloqueado, no prueba PWA offline real; preservar landing congelada |

No hay delta de commit. La auditoría aporta evidencia de ejecución que faltaba en Fase 00, sin acreditar incorporación o eliminación de capacidades. Nota de stock en docs/bugs.md requiere reproducir caso original: la interfaz de ajuste existe, no prueba resolución de la incidencia. DIF-03–12 conservan su estado hasta evidencia específica. En particular, confirmar seguimiento pospago, revisión de pagos tardíos, conciliación y QR abierto; no incorporar automáticamente Caja a cocina o nuevos métodos de pedido.

## 3. Hallazgos y trazabilidad CR / R / KPI

Cruce analítico incorporado por esta revisión a partir de los documentos congelados; no es medición ni modifica los IDs de origen.

| AUD | Prioridad | Hallazgo / naturaleza | CR | R fase 01 | KPI relacionados |
|---|---|---|---|---|---|
| 001 | P0 | Comunicación de importe comercial como pago bancario, producto/implementación | 05,06,07,08 | R02,R11 | 04,05 |
| 002 | P1 | Inicio, descubrimiento y contexto, UX/IA | 09,11,12,14,15,18 | R01,R09 | 04,06–10 |
| 003 | P1 | Caja sin adaptación espacial suficiente, UX/UI | 01,12,15,16 | R03,R12 | 02,06,08,10,11 |
| 004 | P2 | Caja vacía sin salida directa, UX | 08,11,12,16 | R03,R04 | 06,07,08 |
| 005 | P1 | Inventario disperso por ficha, UX/IA | 09,11,12,15,16 | R04 | 06,07,08,10 |
| 006 | P1 | Continuidad del comprador, errores y retorno, UX/producto | 04,06,08,16,17 | R02,R05 | 02,04,05,06,14,18 |
| 007 | P1 | Tablero comprimido, colisión y selección no programática, UI/UX/accesibilidad | 02,04,12,13,15,16 | R06,R12 | 02,10,11,12,15 |
| 008 | P1 | Mostrador compartido comprador/operador, UX/producto | 04,06,08,09,15 | R07 | 04,05,10,11 |
| 009 | P2 | Patrones y adopción de tokens, sistema de diseño | 01,02,03,10,13,17,19 | R05,R12 | 01,02,13,14,15 |
| 010 | P1 | Método y contexto financiero, UX/producto | 05,06,07,08,09 | R02,R11 | 04,05 |
| 011 | P1 | Teclado en selector de cobro, accesibilidad | 04,13 | R12 | 11,12,15 |
| 012 | P2 | Contraste de límites y objetivos pequeños, UI/accesibilidad | 01,04,12,13,15 | R12 | 01,02,10,12 |

R08 (marca extensible) y R10 (proveedores externos) son insumos estratégicos de Fase 03, no defectos de interfaz observados. CR-20/21 quedan abiertos para estrategia y viabilidad, sin selección de marca/proveedor. R09 es hipótesis de adaptación, no segmentación confirmada. La auditoría respalda relevancia de dichos patrones, no su eficacia estadística.

## 4. Línea base de KPIs

Se mantienen metas oficiales de REDESIGN_OBJECTIVES.md. NM = no medido formalmente. Observaciones parciales no equivalen al cumplimiento global.

| KPI | Línea base / evidencia |
|---|---|
| 01–03 | NM rúbricas y confianza percibida; PNG muestran carencias de composición/jerarquía, sin puntuación inventada |
| 04 | NM comprensión con usuarios; AUD-001/010 identifican problemas objetivos |
| 05 | Brecha crítica AUD-001 en código/adaptador real; no cumple condición de comunicación monetaria inequívoca; no inferir tasa de falsas confirmaciones |
| 06–07 | NM éxito, descubrimiento y primer clic con usuarios; recorridos dirigidos y mapa disponibles |
| 08 | NM tiempo e interacciones humanas comparables; latencias locales de eventos no constituyen baseline de mediana de tarea |
| 09 | NM SEQ/SUS y cobertura formal |
| 10 | 26/26 rutas inventariadas y clasificadas mediante 32 superficies; rúbricas, formatos y aceptación por dispositivo NM |
| 11 | Colisión observada en Comandas a 1440; shell de 480 px; 0 px de overflow de documento no descarta solapamientos internos. Restantes escenarios NM |
| 12 | Evidencia parcial de contraste, foco, teclado y semántica; AUD-007/011/012; no declarar conformidad WCAG |
| 13 | Muestreo estático 62/100 TSX con coincidencia de tokens; no usar como porcentaje de adopción elegible o reutilización; NM metas oficiales |
| 14–15 | NM rúbricas y cobertura de documentación/patrones; inventario de componentes y variantes disponible |
| 16–18 | NM validación estratégica, percepción y naming; Fase 03 y pruebas de concepto |

## 5. Prioridades y condiciones de avance

1. P0 AUD-001: contrato conceptual de importes comercial, solicitado y recibido, verificaciones y mensajes. En piloto fijo de $0.01 no atribuir al banco el importe comercial. Mostrador de importe abierto es excepción. No cambiar reglas ni ejecutar pago real en esta fase. Resolver discrepancia crítica antes de liberar cualquier recorrido afectado.
2. P1: arquitectura de navegación y contexto persistente; layouts especializados de Caja, Comandas y Mostrador; Ventas/Detalle, inventario y continuidad del comprador. No decidir navegación definitiva por auditoría.
3. P2: integrar mejora de estados vacíos, tokens, controles y accesibilidad a Fases 05–06; P2 no exime accesibilidad aplicable.
4. Mantener niveles A/B/C del inventario como hipótesis de diseño: A composición compartida para tareas focalizadas; B layouts adaptativos para gestión/listas; C experiencias especializadas Caja, Comandas, Mostrador. Probar densidad y escenarios poblados.
5. Mantener pendientes registrados de voz y audio en hardware, bancos, PWA con service worker, estados reales, múltiples tickets/pagos, seguimiento, lectores de pantalla, reflow 320 px, zoom, Safari/iOS, pruebas con usuarios y KPIs sin baseline. No son requisito de repetir toda la auditoría para iniciar estrategia; sí condiciones de evidencia antes de aceptación/liberación aplicable.

## 6. Gate de Fase 02 y próximo paso

- Inventario reconciliado con Fase 00: sí a nivel documental, con límites por capacidad.
- Evidencia trazable y hallazgos priorizados: sí.
- Referentes y CR/KPI reconciliados: sí mediante este complemento, no se declaran metas satisfechas.
- Sin modificaciones de código: conforme al manifiesto del agente; no revalidado con Git independiente.
- Prioridades aprobadas explícitamente por el Product Owner el 15 de diciembre de 2026.
- Entregables equivalentes a inventario, auditoría de producto, registro de problemas, auditoría DS y capturas previstos en plan maestro. Conservar ZIP original junto a este documento para handoff.

**Decisión: Fase 02 aprobada y congelada como línea base limitada, sin repetir la auditoría.** No equivale a certificar aplicación, cerrar bugs o autorizar implementación. Se autoriza iniciar Fase 03 Product & Brand Strategy, reutilizando respuestas estratégicas de Fase 00 y concentrando preguntas nuevas en decisiones que realmente faltan: segmento inicial, propuesta de valor, posicionamiento, perfiles operativos, alcance de identidad, naming, arquitectura y voz de marca, modelo comercial y evolución. Conservar la aprobación independiente de identidad si procede cambiarla. No diseñar pantallas finales ni implementar todavía.
