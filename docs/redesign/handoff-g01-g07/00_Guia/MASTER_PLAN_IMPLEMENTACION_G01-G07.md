# Plan maestro operativo — implementación parcial CobraVoz
**v1.0 · Propuesta de ejecución para agentes · 15 diciembre 2026**

## 1. Objetivo y límites
Convertir los grupos G01–G07 aprobados en UI funcional responsive del repositorio actual, sin reescribir el producto. El objetivo de madurez es MVP pulido, híbrido fintech/comercial, confiable y accesible. No iniciar rediseño de Ventas (G08), negocios/sucursales/configuración (G09), acceso/registro/offline (G10), landing (G11) ni rebranding. Sí conectar a rutas existentes y mantener su funcionamiento. El plan original de evolución (F00–F10) se conserva en 01_Contexto; este es un handoff parcial adelantado y no reemplaza las fases pendientes.

## 2. Autoridad
1. Requisitos, decisiones aprobadas y seguridad/arquitectura vigentes del repositorio, reglas y datos reales; resolver conflictos funcionales con Product Owner. No perpetuar error de comunicación AUD-001: conservar contratos pero corregir mapeo/etiquetas de importe; no cambiar importes ni comportamiento del banco.
2. SPEC v1.0 por grupo y DESIGN_SYSTEM_EVOLUTION v1.0. Las excepciones explícitas de SPEC mandan sobre conceptos y raster. Contexto/alcance y estrategia aprobados. 
3. PNG aprobados: autoridad de intención visual de su superficie, composición, jerarquía y densidad. No calcar datos, iconos incorrectos ni usar screenshots completos como UI. 
4. Conceptos, auditoría y benchmark: evidencia/contexto, no cambios de requisito. Archivo histórico y dirección A/B/C no son diseños aprobados de pantallas.

Si una referencia no muestra estado/variante existente, aplicar SPEC y sistema, no omitir funcionalidad. No rediseñar otra vez ni inventar funcionalidades. Documentar desviaciones de imagen justificadas por accesibilidad, estado/dato real, reglas o correcciones textuales. Ante conflicto no resoluble, reportar y bloquear solamente la parte afectada.

## 3. Organización y responsabilidades
- **Product Owner (Aarón)**: decide cambios de alcance y acepta release; no requiere aprobar cada microdecisión que ya está congelada.
- **Agente principal / Lead + integrador y revisor obligatorio**: lee todo el handoff; audita repo en solo lectura; define propietarios de archivos, dependencias y contratos; crea tareas/worktrees; implementa o asigna base común; revisa código, ejecuta aplicación y compara **visualmente en navegador** todas las referencias de cada grupo con capturas reales. Responsable del estado y pruebas integradas; no delega su aprobación final a los implementadores ni acepta solo texto de un subagente. Rechaza/reabre desviaciones y exige evidencia de corrección. Puede usar subagente QA independiente, pero debe reproducir y verificar la evidencia. 
- **Siete subagentes de grupo**: uno por G01…G07 cuando capacidad lo permita. Usar prompts específicos de 07_Prompts; no tocar módulos de otros ni aceptar su propio trabajo. Si no hay subagentes, ejecutar roles secuencialmente y mantener revisión separada; no fingir paralelismo.
- **QA independiente opcional**: sin edición; revisa diferencias visuales y regresión con prompt específico. Lead conserva la responsabilidad.

## 4. Preparación (gate P0)
Leer AGENTS.md y consignas del repo. git status, branch, SHA; comparar baseline sin reset ni checkout destructivo. Localizar rutas, componentes, providers, tokens, layout, activos, pruebas y contratos. Revisar scripts realmente disponibles y lockfile; setup local seguro (simulador Pey/no credenciales productivas). Capturar baseline actual y registrar diferencias de auditoría. Revisar datos y permisos; plan de propiedad con rutas concretas; documentar API/estado/contexto reutilizados y condiciones de aceptación. Si baseline no coincide, no reemplazar trabajo existente. Crear rama integradora y worktrees/ramas aisladas si Git/entorno lo permite, con paths externos/branch names compatibles; si no, serializar cambios. No publicar/deploy ni instalar servicios externos sin autorización. 

## 5. Dependencias y ejecución
| Ola | Tareas | Gate |
|---|---|---|
| 0 | Lead: preparación y contrato común; subagentes pueden mapear módulos y revisar imágenes en solo lectura | Rutas y ownership reconciliados; pruebas baseline ejecutadas o limitación explícita |
| 1 | G01 AppShell, navegación, Inicio, base tokens/componentes (lead asigna un único owner) | Capturas G01 y revisión lead; contrato común aprobado para integración |
| 2 | G02 cobro y retornos; G03 Mostrador; G05 Productos (paralelos si no comparten archivos) | G02/G03 contratos UI cobro; G05 ofertas e inventario; aprobación visual por grupo |
| 3 | G04 Caja depende de G01/G02/G05 (oferta/stock API existente); G06 Menú depende G02/G05; G07 Comandas depende contrato G06/G01 (lectura y trabajo aislado pueden adelantarse) | G04/G06/G07 validación cruzada y visual |
| 4 | Lead: integración, regresión y revisión holística parcial | 7/7 con evidencia, pendientes y reporte final |

No es obligatorio bloquear todo mientras se revisa G01: lectura, fixtures, análisis y tareas disjuntas se pueden preparar; no bifurcar el design system ni editar compartidos en paralelo. Las dependencias son de contrato/integración, no crear módulos de dominio nuevos. G01/G02/G05 fijan interfaces con los demás; lead arbitra. Si una corrección requiere cambiar compartidos, solicitar al dueño y sincronizar commits en lugar de duplicar componentes. Para tiempo limitado priorizar gates de seguridad y mapa de estados esenciales, no aprobar incompletos como terminados.

## 6. Propiedad y flujo Git
El lead genera tabla de archivos por tarea a partir de checkout (no adivinar paths). Un solo owner de tokens, AppShell y primitivas, un owner de flujo común de cobro, un owner de componentes de producto/stock; no editar archivos de migraciones/API por defecto. Permitido refactor UI acotado. Cada agente entrega commits pequeños en su rama, listado de archivos y pruebas; no push ni merge a main por cuenta propia. Lead compara diff, resuelve conflictos, integra incrementalmente conservando trabajo ajeno, vuelve a correr pruebas/capturas. No sobrescribir cambios locales. PRD/reglas de negocio no se cambian para ajustarse a imagen.

## 7. Protocolo de implementación por grupo
Antes de editar: leer prompt, SPEC, concepto, abrir todos los PNG originales al tamaño suficiente, revisar capturas de auditoría, rutas reales y tests; preparar mapa estado → pantalla → componente → prueba. Implementar usando componentes comunes y datos reales. Reproducir layouts mobile/tablet/desktop, tipografía, color, densidad y jerarquía; no usar sustituciones creativas. Implementar estados omitidos en raster según norma. Capturas reales con fixtures controlados (mismos textos, importes/métodos/etapas si compatibles), sin datos privados. Reporte comparativo y limitaciones; marcar READY_FOR_REVIEW. Lead verifica y solo entonces marca APPROVED_FOR_INTEGRATION. Cambios a shared tras aprobación reabren revisión de grupos afectados.

## 8. Gates no negociables
- Visual: autenticidad al diseño congelado en cada dispositivo, layout/orden, tokens, peso jerárquico, controles, iconos, espacios, navegación, estado. Capturas lado a lado con región de referencia; comparación humana/visión del lead. No autoaprobar por comparación genérica, screenshots del mockup ni porcentaje de similitud inventado.
- Funcional: conservar datos, sesiones, negocio/sucursal, permisos, validaciones, idempotencia, estados verificados, recuperación, audio y contratos. Usar simulador y fixtures; distinguir pruebas, código y operación real. Cualquier caso de falso pago confirmado/mezcla de importes o contexto P0 bloquea.
- Responsive y a11y: 320, 390, 768 portrait, 1024 landscape, 1440 desktop; zoom/teclado/foco/reflow/contraste; safe area. Los mockups no exigen copiar píxeles erróneos ni que todo quepa en una pantalla. 
- Calidad: scripts del repo (lint/typecheck/build/tests aplicables), pruebas E2E y manuales según disponibilidad. Reportar exacto comando/exit code y qué no se ejecutó. Sin credenciales, datos reales o QR ficticios en UI productiva.
- Integración: G01→G02, Caja→cobro directo G02, catálogo→Caja/menú→pedido→Comandas, Mostrador→pago verificado, cambios de contexto, rutas fuera de alcance intactas. G08 se conserva como está; si detecta problema de integridad en ruta no aprobada, registrar y consultar antes de ampliar alcance.

## 9. Registro y estado
Crear directorio privado de evidencia de implementación separado del handoff. Por grupo mantener estado: NOT_STARTED, IN_PROGRESS, BLOCKED, READY_FOR_REVIEW, CHANGES_REQUESTED, APPROVED_FOR_INTEGRATION, INTEGRATED_VERIFIED. Adjuntar captura real, referencia y ubicación, fixture, tamaño viewport (CSS), entorno, SHA, checklist, diferencias justificadas, test report y commits. Usar plantillas de 08_QA. Lead actualiza al cierre de cada tanda y comparte resumen P0/P1/P2. No confundir el tracker de diseño (7 grupos congelados) con avance de código (0 en este paquete). 

## 10. Entrega
Lead entrega reporte con 7 grupos, cambios, evidencias y resultados; comparación final del shell y patrones, riesgos pendientes, pasos para revisar localmente y lista de cambios fuera de alcance no realizados. Solo declara listo lo probado. No desplegar ni ejecutar pagos reales. Si el tiempo impide concluir, entregar ramas/commits seguros, estado por grupo y pasos reproducibles; no presentar prototipo como producción. 
