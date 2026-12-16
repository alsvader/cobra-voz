# CobraVoz — Redesign Scope
**v0.1 · Propuesta de cierre 0.6 · 15 diciembre 2026**

## Alcance
Estrategia, posicionamiento, público, propuesta de valor, reevaluación de nombre e identidad, dirección visual, arquitectura de información y navegación, sistema de diseño, interfaces comerciales y públicas, estados e interacciones, accesibilidad y adaptación mobile/tablet/desktop. Revisar las 26 rutas de referencia (no obligación de conservar rutas ni diseñar 78 composiciones). Landing y activos se revisan por impacto de la estrategia; cambios a piezas congeladas requieren autorización expresa. Handoff técnico en fase 08 delegado a agentes.

## Exclusiones
Implementar terminales de terceros, Tap to Pay, hardware propio, infraestructura financiera, migración nativa, módulos nuevos no aprobados, refactorizaciones ajenas y monetización nueva. Investigar estas posibilidades sin comprometer su implementación. Mantener roadmap funcional separado.

## Restricciones
| ID | Regla |
|---|---|
| RES-01 | Preservar capacidades y reglas aprobadas. |
| RES-02 | Integridad financiera: estados, importes, autorización, idempotencia, conciliación y confirmación verificada. |
| RES-03 | Solo lectura durante auditorías; no modificar producción antes de implementación autorizada. |
| RES-04 | Mantener stack salvo cambio justificado y aprobado. |
| RES-05 | No alterar activos congelados sin autorización expresa. |
| RES-06 | Un sistema compartido; especialización por contexto justificada. |
| RES-07 | Accesibilidad aplicable WCAG 2.2 AA según objetivos aprobados. |
| RES-08 | Separar brechas funcionales; las críticas impiden liberar recorridos afectados. |
| RES-09 | No incorporar automáticamente funcionalidades futuras. |
| RES-10 | Especificaciones suficientes para agentes, sin improvisación de decisiones. |

## Recursos
Product Owner aprueba; ChatGPT apoya investigación, estrategia, visuales y documentación; Codex y otros agentes inspeccionan repositorio, generan evidencia y realizan handoff técnico/implementación autorizada. Repositorio y aplicación actual son fuentes operativas; documentos aprobados son referencia normativa. Participantes, dispositivos físicos, navegadores, presupuesto y especialistas no confirmados. No bloquear investigación por ello; registrar cobertura real y validaciones pendientes. Pruebas monetarias solo con autorización. Usar datos ficticios/entorno de prueba y no exponer secretos o datos personales. No afirmar cumplimiento sin evidencia.

## Ejecución ágil
Un entregable consolidado por fase cuando sea viable; aprobación por decisiones relevantes. Investigación paralelizable; auditoría delegada y de solo lectura. Fase 06 conserva revisión individual high-fidelity. No reabrir decisiones sin evidencia o solicitud de cambio. Las métricas aprobadas se utilizan como referencia, no como requisito de medir todo antes de diseñar. Fase 07 termina con paquete coherente y aprobado; agentes comienzan fase 08, no producción. Los gates financieros y de preservación no se flexibilizan.
