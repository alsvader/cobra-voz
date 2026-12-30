# Revisión de productos: visual y accesibilidad

**Estado: aprobación parcial para cierre**, indicada por el usuario el 2026-12-30. Se aceptan los resultados realizados y se conservan expresamente como pendientes la prueba con VoiceOver real y las verificaciones adicionales del gate visual. Esta aceptación no certifica dichas pruebas ni autoriza un despliegue.

**Fecha:** 2026-12-30. **Base:** `a99a079`, rama `main` con los cambios de unificación y corrección sin confirmar. **Entorno:** build de producción local, Chromium de Playwright 1.65.1, axe-core 4.14.0 y comercios de prueba temporales. No se hicieron pagos reales ni se desplegó la aplicación.

Se revisaron listado poblado, alta sin conteo, alta con conteo y ficha con reservas en 320 × 800, 390 × 844, 768 × 1024, 1024 × 768 y 1440 × 900 píxeles. Se inspeccionaron capturas y se comprobaron el ancho del documento, la búsqueda, el foco de teclado, las casillas de sucursal y conteo, y el cambio de sucursal en la ficha. Axe ejecutó las reglas etiquetadas WCAG 2 A/AA y 2.1 A/AA sobre cada una de las cuatro pantallas o estados y los cinco tamaños; no informó infracciones en la ejecución final.

Hallazgos corregidos durante esta revisión:

- La columna de precio y existencias comprimía los nombres en la lista móvil. Ahora los datos se apilan y el nombre conserva espacio.
- El texto de navegación activa en escritorio no alcanzaba la relación de contraste 4.5:1 sobre su fondo. Se oscureció el texto del estado activo en la barra y el rail.
- La imagen de reemplazo de la ficha tenía un nombre ARIA sin rol compatible; ahora tiene rol de imagen.
- El selector de archivo para la foto no tenía nombre accesible; se etiquetó y se retiró del orden de tabulación duplicado, conservando el botón visible para abrirlo.

La evidencia representativa está en [evidencia-qa](evidencia-qa/). Las capturas se hicieron con datos temporales; el nombre del comercio y los productos son de prueba. En alta con conteo se muestra la parte del formulario alcanzada después de activar el control con el teclado.

`npm run build` usa webpack, con PostCSS para Tailwind y PDFKit externo; las fuentes DM Sans locales corresponden a los subconjuntos latino y latino extendido usados por la aplicación y están cubiertas por `brand/fonts/OFL.txt`. Esto elimina la descarga de fuentes durante el build. El cambio de empaquetador evita el fallo de Turbopack al abrir su puerto interno en el entorno de pruebas.

**Límites de la revisión inicial:** la realizó el mismo agente que implementó los cambios. No incluyó una sesión con lector de pantalla real ni una comparación exhaustiva contra las referencias anteriores. La revisión posterior por otro agente se describe a continuación. Las referencias históricas de listados deben interpretarse conforme al PRD de unificación. El [protocolo de QA visual](../redesign/hadoff-v2/11_QA/PROTOCOLO_QA_VISUAL.md) exige revisión independiente antes de marcar el gate como aprobado; este informe no lo aprueba.

## Revisión independiente posterior

Un segundo agente, distinto del implementador, revisó el build actualizado con comercios temporales en los cinco tamaños anteriores. Inspeccionó el listado vacío, producto sin asignar, final del alta con conteo, error de nombre duplicado y recuperación del borrador, ficha desplazada hasta ajuste e historial y búsqueda sin resultados. La comprobación independiente pasó en los cinco tamaños.

Detectó y se corrigieron dos diferencias: el precio de un producto sin oferta aparecía bajo el rótulo «Precio de sucursal» aunque se trataba del precio base; y el alta no indicaba que la existencia inicial es obligatoria ni explicaba que acepta enteros desde cero. El revisor volvió a examinar ambas correcciones. Hay capturas representativas en [revisión independiente](evidencia-qa/revision-independiente/).

**Alcance del dictamen:** no se observaron otros bloqueos en los estados examinados. No se hizo comparación antes/después con el mismo fixture, zoom, orientaciones adicionales ni revisión por una persona o por producto. Por ello no se marca el gate visual global como aprobado.

## Intento de lector de pantalla

Se intentó preparar una sesión con VoiceOver, Chrome y Safari. El control del equipo no fue aprobado para Chrome ni Safari y la herramienta no indicó un motivo adicional; la apertura de VoiceOver agotó el tiempo de espera y posteriormente no figuraba activo. No se obtuvieron ni escucharon anuncios reales de un lector de pantalla. Las comprobaciones automáticas de nombres, descripciones, `required`, alertas y teclado son complementarias: no sustituyen la prueba con VoiceOver. La prueba con lector real queda pendiente hasta disponer de acceso de control del equipo autorizado.
