# CobraVoz — Holistic Design Review
**Fase 07 · v1.0 · Aprobado y congelado por Product Owner · 16 diciembre 2026**

## 1. Alcance y resultado
F06 cerrada: 10/10 grupos aprobados y congelados por Product Owner, 29 láminas PNG vigentes (archivos verificados como PNG legibles), 31 superficies S02–S32 rediseñadas y S01 landing preservada: 32 superficies y 26 rutas del inventario. No incluye INICIO_MOBILE_V1_SUPERSEDED.png ni propuestas G02 posteriores rechazadas. Las láminas cubren familias y estados, no equivalen a 31 capturas individuales ni prototipos ejecutables. F07 no modifica imágenes, código, lógica de negocio o marca; rebranding posterior al Hackathon permanece pendiente.

Fuentes: PRODUCT_EVOLUTION_AND_REDESIGN_MASTER_PLAN, PHASE_02_CONSOLIDATED, SCREEN_INVENTORY, PRODUCT_UX_AUDIT, DESIGN_SYSTEM_EVOLUTION v1.0, SCREEN_REDESIGN_TRACKER v1.0, diez especificaciones G01–G10, CROSS_MODULE_FLOWS.md. Se cotejaron grupos y estados entre especificaciones, auditoría y una revisión visual conjunta de las 29 imágenes. Regla: contrato/datos reales y decisiones explícitas del propietario > sistema y SPEC congelados > raster. Los conceptos/prompts dan contexto pero no prevalecen sobre SPEC. Cualquier conflicto real no resuelto se escala; no reinterpretar el high fidelity ni introducir funcionalidades.

## 2. Evaluación transversal (inspección documental y visual)
| Dimensión | Resultado de diseño | Control pendiente en implementación |
|---|---|---|
| Navegación | Coherente: AppShell G01, mobile nav inferior, tablet rail y desktop sidebar; tareas enfocadas sin navegación privada innecesaria. | Único activo, destinos reales, regreso y permisos. |
| Jerarquía visual | Coherente: resumen primero en Inicio mobile y acción de cobro visible; operación, finanzas y administración especializadas. | Comparar proporciones, densidad, scroll y tipografía contra cada PNG/SPEC. |
| Identidad | Coherente: dirección C, identidad vigente, marca comercio protagonista en comprador. | Logo oficial no reconstruido desde raster; no alterar landing. |
| Consistencia | Coherente con correcciones normativas: tokens, radios, estados y componentes compartidos. | Aliases reales, contraste, iconos y foco; no inferir gradientes/colores de raster. |
| Finanzas | Diseño define comercial/solicitado/recibido, estados verificables, incertidumbre y cierre local. | AUD-001 P0 sigue abierto en producto hasta verificar corrección real. |
| Comercio | Caja directa QR, catálogo, publicación, carrito y comandas conectados con contratos existentes. | Validar cambios de precio/stock, token, transiciones y emisión única. |
| Responsive | Patrones A/B/C adecuados a tareas; soluciones específicas en Caja/Mostrador/Comandas. | Pruebas 320/390/768/1024/1440, portrait/landscape, zoom y teclado virtual. |
| Accesibilidad | Reglas definidas: labels, foco, roles, texto + icono, objetivos táctiles, contraste de tokens. | Verificar DOM, interacción, lectores y contraste real; sin certificación. |
| Recuperación | G02/G06/G07/G08/G10 distinguen error de confirmación y fallo del pago. | Simular fallos, reintentos, conciliación tardía, sesión y reconexión. |

## 3. Flujos y resultado de revisión
CROSS_MODULE_FLOWS.md contiene los siete mapas completos con condiciones y salidas de error.
| Flujo | Resultado documental |
|---|---|
| F01 Voz/manual → cobro → ventas | Coherente; teléfono condicional textual y método original; AUD-001 pendiente técnica. |
| F02 Mostrador → pago → audio/ventas | Coherente; importe abierto y anuncio solo nuevo evento verificado. |
| F03 Caja → QR directo → resultado | Coherente con opción A; no segundo paso ni nuevos métodos. |
| F04 Productos → menú → carrito → pedido | Coherente; vista previa no transaccional, enlace y token real. |
| F05 Seguimiento ↔ comandas | Coherente con etapas reales; no prometer actualización en tiempo real. |
| F06 Administración → contexto → finanzas | Coherente; ámbito explícito y contexto de operación histórica inmutable. |
| F07 Acceso/sesión/red | Coherente; no flujo financiero offline, no nuevas rutas de auth. |

## 4. Lista de correcciones y controles normativos
No se solicitan nuevas láminas ni reabrir aprobaciones. Las siguientes correcciones están ya definidas en SPEC congelados y deben hacerse en la implementación, no en imágenes. Identificadores HR para rastrear aceptación.
| ID | Prioridad | Grupos | Corrección / criterio |
|---|---|---|---|
| HR-01 | P0 | G01–G04/G06/G08/G10 | AUD-001: mostrar y agregar únicamente el importe recibido conciliado cuando rotulado recibido; comercial, solicitado y recibido explícitos cuando corresponda, piloto por dato real, Mostrador abierto excepción. No deducir tarifas ni confundir $0.01 con venta. |
| HR-02 | P1 | G02/G06/G08/G10 | Estado enviado/retorno, error de consulta y desconexión no equivalen a pago. Verde solo confirmación verificada, expiración/cierre local no implican cancelación bancaria; recuperación conserva referencia y vigencia legítima. |
| HR-03 | P1 | G01/G02 | Resumen primero mobile; radios circulares originales, campo teléfono obligatorio solo Notificación, referencia numérica hasta 7 dígitos, CTA #107B75. Rechazar imágenes posteriores descartadas. |
| HR-04 | P1 | G03/G04 | QR de ejemplo jamás operativo; audio nuevo evento conciliado sin duplicados, preferencia distinta del desbloqueo. Caja directo QR, conservar cancelación previa y guardas de contexto. |
| HR-05 | P1 | G04/G05/G06 | Cantidad, unitario, subtotal y total coherentes; catálogo/oferta/stock reales y fallback, preview sin emisión, un selector legítimo, checkout G06 por enlace y WhatsApp válido. |
| HR-06 | P1 | G06/G07 | Folio distinto de token, seguimiento de sucursal fija, estado pago separado de etapa, acción Entregado no es botón; acceso a 4 etapas en todos los tamaños. Sin promesa realtime o WhatsApp automático. |
| HR-07 | P1 | G08/G09 | No CTA Ver ventas en Ventas, restaurar título/rótulo recibido/Movimientos y ámbito; mantener filtros reales y paginación existente; canal y origen separados; detalle sin selector. Distinguir habilitado/en uso y guardas de última entidad. |
| HR-08 | P1 | G10 | Formularios independientes; logo real, validación/auth existente, no nuevas credenciales persistidas. Offline no elimina controles de cobro vigentes, no genera pago ni nueva caché privada. |
| HR-09 | P2 | Todos | Un activo de navegación, tokens exactos sin gradientes accidentales, iconografía Lucide, tipografía DM Sans, límites interactivos #667F79; jerarquía, tamaño y espaciado de SPEC prevalecen ante escalas de raster. |
| HR-10 | P1 | Todos | Validar acceso/ámbito/estados vacíos y error, focus, lectores, targets, reflow, contraste, scroll, y no perder contexto ni información en cambios de dispositivo. |

## 5. Pruebas y limitaciones
**Ejecutado en F07:** revisión documental de siete recorridos y nueve dimensiones de consistencia; verificación de integridad de apertura de 29 PNG y revisión conjunta de sus composiciones. Comprobación aritmética de ejemplos normativos: 2 × 55 + 45 = 155; 125 + 0.01 = 125.01 (solo pagos confirmados de ese ejemplo). Estos importes no son datos productivos. Las diferencias detectadas en imágenes se resuelven mediante especificaciones ya aprobadas; no se generó un nuevo diseño. Los cálculos de contraste de la F05 son referencia, no certificación de UI.

**No ejecutado en F07:** pruebas de usabilidad con comerciantes, prototipo navegable, ejecuciones en navegador de implementación nueva, tests automáticos del código, auditoría accesible del DOM, pruebas bancarias reales ni validación en producción. La evidencia de la auditoría F02 (incluyendo fixtures y simuladores) no demuestra funcionamiento del rediseño. No hay mediciones de tiempos, tasa de éxito o satisfacción.

**Bloqueadores de release, no declaraciones de fallo nuevo:** AUD-001 P0 de integridad monetaria exige corrección y regresión en mapeo de G02/G08 y todos los lectores financieros antes de considerar producción; revisar evento de pago tardío, idempotencia, audio, permisos y aislamiento de contextos, recuperación de G06 y PWA; verificar contratos de acciones existentes. El diseño de comunicación financiera está definido, la corrección técnica no está validada. Cualquier comportamiento no auditado (p. ej. aceptación de pedido en revisión sin UI o polling posterior al pago) no debe presentarse como existente. No se da por cerrada la incidencia a nivel código.

## 6. Gate y siguiente fase
Conclusión aprobada por Product Owner: coherencia del diseño suficiente para cerrar F07 sin reabrir G01–G10; aprobación no equivale a validación empírica ni autorización de producción. F08 consolida Developer Handoff, orden/dependencias, matriz de aceptación, assets, prompts por grupo, coordinador de QA visual y contrato de comparación con high fidelity. F09 implementación, no iniciada por esta revisión. Conservar handoff parcial G01–G07 como histórico; preparar versión integral G01–G10 y excluir PNG descartadas de referencias normativas.

## 7. Gate previo al Developer Handoff
El Product Owner aprobó F07 y solicitó revisar la implementación anterior G01–G07 en el repositorio antes de F08. Auditar documentación y capturas de docs/redesign e implementacion contra referencias congeladas, detectar desviaciones y sus causas con evidencia, y entregar recomendaciones de control visual; no modificar la aplicación ni reabrir el diseño. F08 queda pendiente de recibir y revisar el informe de Codex.
