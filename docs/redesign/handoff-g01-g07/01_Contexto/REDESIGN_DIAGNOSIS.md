# CobraVoz — Redesign Diagnosis

**Fase 00 · Bloque 0.4 · v1.0 · Aprobado y congelado · 15 de diciembre de 2026**

## 1. Propósito y evidencia

Consolidación de las dimensiones 0.4.1–0.4.5 aprobadas en conversación y de la dimensión 0.4.6 aprobada en conversación. Se basa en la percepción del creador, el inventario funcional aprobado y la auditoría estática de Codex (main, dbfb0a227159cff0c3c527b8e384ac4d7eecec23, corte 14 diciembre 2026). No constituye investigación de usuarios, auditoría visual directa, validación de producción ni autorización de implementación.

## 2. Diagnóstico y decisiones de referencia

- 0.4.1: madurez percibida entre nivel 1 y 2; meta nivel 2 (MVP pulido). Problemas: profundidad, contraste, distribución, componentes básicos, apariencia genérica y feedback. Alcance percibido transversal. Referentes: Treinta, Pulpos, Kyte, Epos Now y Yimi; Behance Mobile POS y Dribbble Mobile/Tablet POS.
- 0.4.2: confianza visual baja. Atributos: seguridad, profesionalismo, innovación, facilidad de uso y modernidad. Personalidad híbrida fintech/comercial en equilibrio. Confianza transversal y verificable, sin promesas no respaldadas.
- 0.4.3: reevaluación integral de navegación y arquitectura de información. Inicio equilibrado entre cobros, operación e información. Prioridad de acceso: voz, manual, Caja, Ventas, Comandas, negocios/sucursales, productos/inventario. Experiencias específicas para smartphone, tablet y escritorio, sin triplicar diseños innecesariamente.
- 0.4.4: reevaluar todos los fundamentos del sistema de diseño; conservar, evolucionar o sustituir según evidencia. Sistema único con siete familias de patrones (transaccional, operación, seguimiento, administración, consulta financiera, comprador, transversal). Investigar adaptación por tipo de negocio. Lenguaje visual prácticamente igual entre comprador y comerciante.
- 0.4.5: visión integral e inteligente para pequeños y medianos comercios, desde cobros sencillos hasta gestión completa. Voz y confirmaciones sonoras como diferenciadores. Identidad independiente de CoDi y proveedores; apertura a reevaluar nombre y activos sin decidir rebranding. Marca del comercio protagonista en menú público con respaldo de la plataforma. Investigar terminales de terceros a corto/mediano plazo; Tap to Pay y terminales propias como evolución futura. Separar rediseño de roadmap funcional.

## 3. Problemas consolidados y prioridad aprobada

P0: condiciona el rediseño o la confianza en operaciones; P1: afecta calidad y operación; P2: investigación estratégica, no implementación inmediata. No son severidades técnicas ni orden de ejecución.

| ID | Problema | Prioridad | Origen |
|---|---|---|---|
| PD-01 | Madurez visual insuficiente | P1 | 0.4.1/0.4.2 |
| PD-02 | Diferenciación e identidad visual genérica | P1 | 0.4.1/0.4.2 |
| PD-03 | Claridad financiera insuficiente | P0 | 0.4.2 |
| PD-04 | Estados, confirmaciones e incidencias poco claros | P0 | 0.4.2 |
| PD-05 | Arquitectura de información desalineada | P0 | 0.4.3 |
| PD-06 | Navegación, jerarquía y recorridos mejorables | P1 | 0.4.3 |
| PD-07 | Adaptación multidispositivo insuficiente | P1 | 0.4.3/0.4.4 |
| PD-08 | Inconsistencia entre módulos | P1 | 0.4.4 |
| PD-09 | Especialización y escalabilidad del sistema de diseño insuficientes | P0 | 0.4.1/0.4.4 |
| PD-10 | Evaluar adaptación por tipo de comercio | P2 | 0.4.4/0.4.5 |
| PD-11 | Desalineación potencial de identidad y visión | P0 | 0.4.5 |
| PD-12 | Estrategia futura comercial y de pagos | P2 | 0.4.5 |

PD-01–09 son problemas percibidos actuales; PD-10–12 son necesidades estratégicas. La prioridad P0 de PD-11 corresponde a resolver la decisión de marca, no a cambiar el nombre obligatoriamente.

## 4. Criterios consolidados y trazabilidad

Los 54 criterios originales se conservan como referencia; la siguiente matriz agrupa los 54 sin eliminarlos. Los prefijos abreviados corresponden a CV-VIS, CV-TRUST, CV-UX, CV-COH y CV-STR.

| ID | Criterio consolidado | Referencias originales |
|---|---|---|
| CR-01 | Madurez, profundidad y composición visual | VIS-01, VIS-02, TRUST-01 |
| CR-02 | Componentes flexibles y especializados | VIS-03, COH-03, COH-04 |
| CR-03 | Identidad visual reconocible y unificada | VIS-04, TRUST-02, COH-01 |
| CR-04 | Feedback e interacciones predecibles | VIS-05, COH-06 |
| CR-05 | Claridad monetaria | TRUST-03 |
| CR-06 | Estados inequívocos y confirmación verificable | TRUST-04, TRUST-05, COH-05 |
| CR-07 | Trazabilidad de operaciones | TRUST-06 |
| CR-08 | Seguridad comunicada y recuperación | TRUST-07, TRUST-08 |
| CR-09 | Contexto de negocio y sucursal | TRUST-09 |
| CR-10 | Equilibrio financiero-comercial y coherencia estratégica | TRUST-10, STR-12 |
| CR-11 | Arquitectura, navegación y descubrimiento escalables | UX-01, UX-02, UX-03, UX-12 |
| CR-12 | Eficiencia, simplicidad y jerarquía | VIS-08, UX-04, UX-05, UX-06, UX-07 |
| CR-13 | Fundamentos, interacción y comunicación coherentes | VIS-06, UX-08, COH-02, COH-07 |
| CR-14 | Inicio equilibrado | UX-09 |
| CR-15 | Adaptación y densidad multidispositivo | VIS-07, UX-10, UX-11, COH-09 |
| CR-16 | Continuidad funcional entre módulos | COH-08 |
| CR-17 | Coherencia comprador-comerciante y protagonismo del comercio | COH-10, STR-08 |
| CR-18 | Adaptación comercial y acompañamiento del crecimiento | COH-11, STR-05, STR-06 |
| CR-19 | Escalabilidad del sistema de diseño | COH-12 |
| CR-20 | Marca representativa, extensible, diferenciada e independiente | STR-01, STR-02, STR-03, STR-04, STR-07 |
| CR-21 | Integraciones, viabilidad y evolución sostenible | STR-09, STR-10, STR-11 |

## 5. Separación de alcance

- Rediseño: arquitectura de información, navegación, composiciones, fundamentos, componentes, estados y comunicación de capacidades actuales. Preservar reglas de negocio y ausencia de regresiones.
- Evaluación funcional separada: BF-01–09 y sus evidencias en FEATURE_INVENTORY.md; faltantes de conciliación QR abierto, pedidos tardíos, seguimiento postpago, validación bancaria de menú, cron, mensajes de expiración, compatibilidad bancaria, autorización y voz en ruido. No ocultar limitaciones ni aprobar correcciones automáticamente. Evaluar bloqueantes y dependencias antes del alcance final.
- Estrategia: decisiones de nombre, identidad, segmentación, adaptación comercial, arquitectura de marca, independencia tecnológica. Activos congelados siguen vigentes hasta autorización específica, incluido Hero Desktop.
- Roadmap futuro: terminales de terceros, Tap to Pay, hardware propio, posibles modelos de participación en pagos y otras capacidades futuras. No implica proveedor elegido, permisos verificados, migración nativa ni inversión aprobada.

## 6. Dependencias y siguiente paso

Investigación y auditoría -> estrategia -> arquitectura de información y dirección visual -> sistema de diseño -> rediseño -> handoff, implementación y validación según el Plan Maestro. La confianza, accesibilidad y coherencia son transversales. No se altera la secuencia formal de fases.

El bloque 0.5 definirá objetivos e indicadores de éxito a partir de CR-01–21, con líneas base y métodos de validación por establecer. El bloque 0.6 definirá alcance, restricciones y recursos; 0.7 consolidará la fase.

## 7. Aprobación

Aprobación explícita del usuario del bloque 0.4 completo, incluida la dimensión 0.4.6 y las decisiones DEC-0401–DEC-0408. Congelado como v1.0 el 15 de diciembre de 2026. Este archivo es complementario al Plan Maestro y no modifica otros documentos congelados ni el repositorio. La aprobación congela el diagnóstico y sus orientaciones, no los resultados pendientes de investigación ni las decisiones de implementación.


## 8. Motivaciones aprobadas

| ID | Motivación |
|---|---|
| MOT-01 | Alcanzar la madurez visual de un MVP pulido. |
| MOT-02 | Incrementar la confianza y credibilidad financiera. |
| MOT-03 | Reorganizar la aplicación según su alcance funcional actual. |
| MOT-04 | Mejorar la facilidad de uso y eficiencia operativa. |
| MOT-05 | Ofrecer experiencias apropiadas para smartphone, tablet y escritorio. |
| MOT-06 | Construir un sistema de diseño unificado, especializado y escalable. |
| MOT-07 | Alinear la identidad y el posicionamiento con la visión futura. |
| MOT-08 | Preparar el producto para acompañar el crecimiento de los comercios. |

## 9. Principios rectores aprobados

| ID | Principio |
|---|---|
| PR-01 | La confianza financiera debe estar respaldada por el comportamiento real del producto. |
| PR-02 | La simplicidad operativa tiene prioridad sobre la complejidad estética. |
| PR-03 | El diseño debe responder a las necesidades del comerciante. |
| PR-04 | La estructura del producto debe permitir su crecimiento. |
| PR-05 | Cada dispositivo debe ofrecer una experiencia apropiada para su contexto. |
| PR-06 | La coherencia no implica que todas las pantallas sean iguales. |
| PR-07 | La identidad debe representar la visión del producto, no únicamente una funcionalidad. |
| PR-08 | Las decisiones deben fundamentarse en investigación y evidencia. |
| PR-09 | El rediseño no debe introducir regresiones funcionales. |
| PR-10 | Las oportunidades futuras no deben comprometer la entrega del producto actual. |

## 10. Registro de decisiones aprobadas

| ID | Decisión |
|---|---|
| DEC-0401 | Aprobar el diagnóstico general del producto. |
| DEC-0402 | Adoptar los 12 problemas consolidados. |
| DEC-0403 | Aprobar la clasificación de prioridades P0, P1 y P2. |
| DEC-0404 | Consolidar los 54 criterios originales en 21 criterios. |
| DEC-0405 | Separar las cuatro líneas de trabajo. |
| DEC-0406 | Aprobar las ocho motivaciones del rediseño. |
| DEC-0407 | Adoptar los diez principios rectores. |
| DEC-0408 | Incorporar REDESIGN_DIAGNOSIS.md a la documentación oficial. |
