# CobraVoz — Prompt para Codex: auditoría de fidelidad de implementación G01–G07

## Rol y situación

Actúa como Staff Frontend Engineer, Design QA Lead y auditor independiente de la primera ronda de implementación del rediseño de CobraVoz. El Product Owner ha aprobado el diseño y la revisión integral (Fase 07), pero reportó que las pantallas implementadas hasta G07 no son fidedignas a las propuestas high-fidelity aprobadas. Antes del Developer Handoff definitivo (Fase 08), necesitamos entender objetivamente qué se implementó, qué se desvió, por qué y cómo evitar que vuelva a ocurrir.

**Esta tarea es exclusivamente de auditoría, no de implementación.** No rediseñes, no corrijas código, no regeneres propuestas, no cambies documentación congelada, no reescribas historial ni hagas commits/push/deploy. No reviertas avances existentes. Puedes crear únicamente los entregables de auditoría en la carpeta indicada al final. No hagas pagos reales, ni uses credenciales o datos sensibles en evidencias.

## 1. Reconocimiento y fuentes de verdad

1. Lee AGENTS.md e instrucciones del repositorio. Registra rama, HEAD, estado de working tree, último commit relacionado con rediseño y alcance de cambios (git log, git diff, git show de solo lectura). No asumas que todo cambio pertenece a la misma ronda. Verifica si las capturas provienen del mismo SHA o de una versión anterior; si no se puede conocer, indica procedencia desconocida.
2. Inspecciona recursivamente `docs/redesign/` y localiza la carpeta `implementacion` (incluyendo posibles variantes de mayúsculas, acentos o subdirectorios; no asumas una ruta si no existe). Identifica todos los .md, prompts, decisiones, trackers, imágenes high-fidelity, screenshots reales, reportes QA, pruebas y planes usados en G01–G07.
3. Identifica el paquete original (si está presente, `CobraVoz_Handoff_G01-G07`), particularmente `00_Guia`, `05_Sistema_Diseno/DESIGN_SYSTEM_EVOLUTION.md`, `06_Grupos`, `07_Prompts` y `08_QA`. Busca los equivalentes si fueron reorganizados. Lee el plan master original, specs, decisiones del PO y fuentes funcionales originales. Si falta una referencia, regístrala y no sustituyas por otra imagen.
4. Inventaría por separado referencias congeladas, capturas de auditoría previa y capturas reales de implementación. No uses las capturas de la implementación como objetivo visual ni el archivo histórico `INICIO_MOBILE_V1_SUPERSEDED.png` ni las nuevas propuestas G02 descartadas. La referencia aprobada de G01 mobile es la que tiene el resumen de cobros primero. La lámina de tres direcciones estéticas no es una pantalla final. Verifica nombres y hashes SHA-256 de referencias si existe manifiesto; reporta discrepancias, sin sobrescribir archivos.
5. Jerarquía normativa: reglas/contratos reales y decisiones explícitas del PO; sistema de diseño y SPEC aprobados; imágenes aprobadas como objetivo de composición visual. Una excepción textual en SPEC prevalece sobre el raster (p. ej., campo teléfono, texto o datos ilustrativos), pero no justifica alterar arbitrariamente diseño, jerarquía, distribución, componentes ni colores. Los prompts y conceptos son secundarios. Distingue incumplimiento de una corrección normativa legítima. No interpretes “usar como inspiración” ni “adaptar a componentes disponibles” como autorización de rediseñar.

## 2. Alcance obligatorio y cobertura

Revisa cada superficie, cada lámina pertinente y cada dispositivo representado en la ronda anterior, no solo Inicio o un screenshot por grupo. Usa esta matriz de navegación y confirma contra inventario real.

| Grupo | Superficies | Referencias vigentes esperadas |
|---|---|---|
| G01 Inicio y AppShell | S04–05; Inicio, navegación, voz | INICIO_MOBILE.png, INICIO_TABLET.png, INICIO_DESKTOP.png |
| G02 Cobros | S06–09, S30–31; captura, confirmación, espera, resultado y retorno por enlace | COBROS_FLUJO_PRINCIPAL.png, COBROS_ESTADOS.png |
| G03 Mostrador / Modo Fila | S10 | MOSTRADOR_MOBILE.png, MOSTRADOR_TABLET.png, MOSTRADOR_DESKTOP.png |
| G04 Caja | S11; catálogo, venta y cancelación | CAJA_MOBILE.png, CAJA_TABLET.png, CAJA_DESKTOP.png |
| G05 Productos e inventario | S12–18; listado, categoría, alta, ficha, stock, gestión y vista previa | PRODUCTOS_LISTADOS.png, PRODUCTOS_FICHA.png, PRODUCTOS_MOBILE.png, PRODUCTOS_MENU.png |
| G06 Menú público | S19–21; menú, carrito y seguimiento | MENU_PUBLICO_MOBILE.png, MENU_PUBLICO_AMPLIO.png, MENU_PUBLICO_SEGUIMIENTO.png |
| G07 Comandas | S22; tablet, desktop y mobile | COMANDAS_DESKTOP.png, COMANDAS_ADAPTATIVO.png |

Son 20 láminas esperadas; algunas contienen múltiples pantallas/estados. Cuenta cada región comparable y registra faltantes. G08–G10 no pertenecen a la implementación anterior objeto de auditoría; no audites su fidelidad ni las implementes. Landing congelada fuera del alcance, salvo regresiones evidentes de base compartida.

## 3. Comparativa visual efectiva

**Abre y examina todas las referencias PNG y todas las capturas pertinentes de implementacion con capacidad visual real.** No te limites a leer nombres de archivo, OCR, informes previos o descripciones textuales. Si herramientas no permiten ver imágenes, detente y marca la auditoría visual bloqueada; no simules resultados.

- Para cada región/pantalla, crea un panel comparativo lado a lado con high-fidelity a la izquierda y captura de implementación a la derecha. Encabezado externo: grupo, superficie, ruta, dispositivo/viewport, estado, ruta de ambos originales y SHA de captura si se conoce. Conserva proporciones, sin recortes que oculten diferencias, sin estirar screenshots. Usa recortes de detalle y anotaciones en copias derivadas, conserva originales intactos.
- Etiqueta los screenshots aportados como históricos. Si hay diferencias de datos, fecha, viewport, zoom, orientación, DPR o estados, discrimínalas de las diferencias visuales. No asignes porcentaje de similitud visual arbitrario, no midas CSS desde una lámina generada como si fuera un diseño vectorial. Puedes medir proporciones, alineaciones y computed styles de la app con evidencia; identifica incertidumbre.
- Si navegador y ambiente local seguro están disponibles, captura de nuevo las rutas reales en los mismos estados/fixtures y viewports 390/768/1024/1440, además de reflow 320, donde corresponda. Usar exclusivamente entorno local, simulador y fixtures seguros. No cambies lógica o datos para disimular problemas, ni realices pagos reales. Registra comando, viewport, DPR, estado, SHA y limitaciones. Si no es viable, utiliza evidencia histórica y marca lo no verificable.
- Contrasta composición general y la distribución contra cada región high-fidelity: orden, jerarquía, anchos y columnas, proporciones, espacio negativo, agrupación, alineación, densidad, bordes, radios, sombras, tipografía DM Sans/escala/pesos/cifras, tokens concretos, iconos Lucide, variantes, CTA, inputs, controles, tablas, tarjetas, estados y contexto, navegación y responsive específico. Revisa también contenido que falta o sobra, etiquetas, accesibilidad y feedback. No es suficiente que la paleta sea similar.
- Por cada diferencia describe ubicación exacta, esperado, observado, efecto en UX/fidelidad, severidad, evidencia (ruta + región de PNG y screenshot; archivo:línea o computed style cuando determinado) y corrección recomendada para la próxima ronda. Identifica también zonas que sí coinciden y conviene conservar. No hagas la corrección ahora.

## 4. Controles específicos del diseño congelado

- G01: AppShell coherente: mobile nav inferior y resumen de cobros hoy primero, tablet rail, desktop sidebar con grupos; voz/manual y accesos a operación. Respeta proporciones, cubre contexto y estados reales.
- G02: diseño enfocado; radio buttons circulares originales QR/Notificación/Enlace, teléfono obligatorio condicional de Notificación, referencia numérica hasta 7 dígitos, CTA teal aprobado; confirmado y espera no son equivalentes. Distingue comercial, solicitado y recibido (AUD-001); cierre local no implica cancelación bancaria. No confundir captura ilustrativa con dato bancario.
- G03: QR abierto real, tarjeta de último pago recibido y recientes, anuncios nuevos verificados, habilitación de audio distinta de preferencia.
- G04: experiencia mobile catálogo/venta, tablet y desktop dos paneles; total, cantidades, cancelar, botón Cobrar emite QR directo (opción A) sin paso de confirmación extra ni nuevos métodos.
- G05: listados, ficha/oferta/inventario por sucursal, menú/preview con contexto; no perder funciones o inventar stock.
- G06: marca del comercio, menú/carrito adaptados, cantidades coherentes, WhatsApp obligatorio, checkout por enlace, seguimiento por token, etapas separadas de pago. Powered by CobraVoz. No agregar QR o login comprador.
- G07: cuatro etapas reales, Kanban ancho, tablet navegable, mobile selector/lista, transiciones válidas, estado de pago independiente y sin aviso automático inventado.
- En todos: tokens del sistema aprobados, por ejemplo #F6F8F5 canvas, #FFFFFF surface, #107B75 CTA, #214D4B financial y #172D32 text, sin divergencias de estilo arbitrarias. Las especificaciones completas gobiernan, no este resumen aislado.

## 5. Diagnóstico de causa raíz

Examina código y git diff de los componentes que producen las pantallas, en modo lectura. Identifica el origen de desviaciones repetidas: layout base, primitivas/variants, CSS/tokens, hardcodes, medias queries, decisiones locales, componentes incorrectos, especificación no aplicada, errores de datos/fixture, dependencias o integración. Para cada causa, cita archivos y líneas/commits concretos si existen. Distingue:
- Confirmada por código/evidencia.
- Hipótesis razonable que requiere verificación.
- No determinable con los artefactos disponibles.

Audita además el proceso anterior: prompts de agentes, pruebas, reportes, protocolo QA, gates de coordinación y criterios de aceptación. Contrasta las declaraciones de aprobación contra las capturas y evidencias. No afirmes que un agente omitió un paso si no hay historial; reporta ausencia de evidencia. Identifica qué controles existían pero no se demostraron o no previnieron las diferencias. Examina si los problemas están en base compartida (reparar primero), módulos aislados o integración; no atribuyas causas por intuición.

## 6. Evaluación y plan de recuperación para el nuevo handoff

Por región y grupo, clasifica:
- **CONFORME**: captura y SPEC sustentan fidelidad sin desviación no autorizada.
- **PARCIAL**: cumple parte del diseño, precisa cambios concretos.
- **NO CONFORME**: se desvían estructura, jerarquía, estilo o comportamiento fundamentales.
- **NO VERIFICADO**: evidencia insuficiente. Nunca tratar como conforme.

Severidad: P0 integridad financiera/seguridad/pérdida de datos/flujo esencial; P1 desviaciones visuales claras, composición, responsive, funcionalidad perdida, accesibilidad bloqueante; P2 detalle menor. Cualquier P0/P1 o desviación no autorizada bloquea aprobación. Una ausencia de screenshot para superficie obligatoria bloquea QA visual de esa superficie.

Distingue componentes/código que conservar, refactorizar, replantear o evaluar; no recomiendes rehacer todo ni preservar todo sin evidencia. Ordena acciones por dependencias: base/tokens/AppShell, módulos, integración. Incluye riesgos de regresión y criterios concretos de reutilización.

Propón gates obligatorios para la siguiente ronda:
1. Lead registra la referencia exacta, región y criterios antes de asignar.
2. Subagente revisa de forma visual referencia y SPEC, construye, prueba y aporta screenshot/resultado.
3. Lead (no el autor) realiza inspección visual efectiva, comparativa y verifica cada diferencia en UI y computed styles/contratos.
4. P0/P1, desviaciones no autorizadas o evidencia ausente bloquean cierre e integración; corregir y recapturar mismo estado/viewport.
5. QA posintegración de base y flujos cruzados. Sin aprobar con tests unitarios, build exitoso o afirmación textual como única evidencia. Cambios deliberados de diseño requieren PO, no autorización unilateral.
6. Las capturas deben mostrar aplicación real, no imágenes generadas ni mockups montados como UI. No usar screenshots aprobados como fondo de aplicación.
7. Mantener trazabilidad de referencia/estado, screenshot inicial, hallazgo, commit correctivo, screenshot final y aprobación independiente.

## 7. Entregables

Crea un directorio NUEVO `docs/redesign/auditoria-implementacion-g01-g07/` (si existe, no sobrescribas: usa sufijo versionado). Solo escribe allí; deja intacta la implementación y documentos existentes.

- `AUDITORIA_IMPLEMENTACION_G01-G07.md`: resumen ejecutivo, rama/SHA, alcance, fuentes, metodología, resultados por grupo y superficie, causas confirmadas/hipótesis, evaluación del QA anterior, riesgos y recomendaciones.
- `INVENTARIO_EVIDENCIAS.md`: índice de originales (ruta relativa, tipo, hash, grupo, superficie, dispositivo/estado, origen/SHA si conocido), cobertura y faltantes. Enlaza paneles.
- `MATRIZ_DESVIACIONES.csv`: ID único, grupo, superficie, ruta, dispositivo, estado, referencia/region, captura/region, esperado, observado, prioridad, impacto, causa/certeza, código, recomendación, criterio de aceptación, estado. Una fila por divergencia, no una fila vaga por grupo. Registro de conformidades y no verificados en informe.
- `PLAN_RECUPERACION_Y_GATES.md`: qué conservar/corregir/replantear, base compartida, orden y dependencias, cambios al proceso de agentes y gates concretos que alimentarán la Fase 08. No es autorización de implementación.
- `comparativas/G01/…G07/`: PNG lado a lado y crops/anotaciones por estado y viewport, nombres trazables; evidencias originales/copias pertinentes, sin datos privados.
- `capturas-actuales/` (si se ejecutó navegador) y `RESULTADOS_VERIFICACION.md`: comandos de solo lectura y verificaciones, evidencia de correspondencias, limitaciones y si el estado del repo final es igual al inicial salvo nuevos archivos de auditoría.

Empaqueta todos los entregables y comparativas en `CobraVoz_Auditoria_Implementacion_G01-G07.zip` dentro del nuevo directorio, excluyendo el propio ZIP, secretos, .git, node_modules y datos privados. Incluye los originales aprobados y capturas históricas pertinentes que sean necesarias para reproducir las comparaciones, si son seguros y están disponibles. Si algún original no puede exportarse, enlaza ruta y explica. Revisa integridad y apertura del ZIP. No empaquetes todo el repositorio.

## 8. Cierre obligatorio

Entrega ruta del ZIP, estado de cada grupo, cantidad real de regiones verificadas con sus denominadores, P0/P1/P2 y no verificadas, tres a cinco causas principales respaldadas, recomendaciones para la Fase 08 y limitaciones. Señala qué parte fue confirmada por inspección real y qué no. No inventes evidencia ni porcentajes. Detente tras la auditoría; espera nuestra revisión. No inicies la siguiente ronda de implementación ni el handoff final.
