# CobraVoz — Handoff de rediseño G01–G07
**v1.0 · 15 de diciembre de 2026 · Corte parcial aprobado para implementación**

Este paquete es la entrega autosuficiente del trabajo de rediseño realizado en ChatGPT hasta G07. No contiene el código fuente de CobraVoz ni credenciales. Se utiliza junto al repositorio real. **No afirma que la Fase 06, revisión global ni implementación estén concluidas.** Se adelanta el handoff e implementación de los siete grupos aprobados por el plazo del Hackathon; G08–G10 quedan pendientes de diseño final. G11 (landing) y marca vigente permanecen congeladas. La estrategia prevé rebranding posterior, no ahora.

## Inicio rápido
1. Descomprimir junto al repositorio o en una carpeta local como `docs/redesign/handoff-g01-g07/` (sin sobrescribir archivos existentes). No subir imágenes, fixtures ni evidencias a producción; mantener originales privados.
2. Iniciar **un agente principal de implementación y revisión visual** con acceso al repositorio, herramientas de ejecución, navegador local y capacidad de leer imágenes. Pasarle el texto íntegro de [PROMPT_MASTER.md](07_Prompts/PROMPT_MASTER.md) e indicar la ruta absoluta de este paquete y del repo. No enviar únicamente capturas o prompts aislados.
3. El principal valida los contratos y baseline, crea un plan de tareas, prepara la base común G01, asigna los grupos por prompts individuales y revisa cada entrega. Los subagentes no se autoaprueban.
4. Antes de integrar, comparar capturas reales con los PNG originales y con las especificaciones. Resolver discrepancias, probar estados y flujos, conservar evidencia. Revisión final conjunta; entrega al Product Owner con pendientes.

## Mapa
| Carpeta | Contenido |
|---|---|
| 00_Guia | Plan maestro operativo, índice de fuentes, decisiones de cierre, tracker original, matriz de referencias/cobertura |
| 01_Contexto | Fase 00 consolidada, diagnóstico, alcance, inventario, master plan v1.0, auditorías documental y funcional originales |
| 02_Investigacion | Investigación competitiva aprobada |
| 03_Auditoria_UX | Fase 02 completa: auditoría, inventario de pantallas, evidencias, JSON, 87 capturas originales y cierre |
| 04_Estrategia | Estrategia producto/marca, naming, dirección C y comparativa original A/B/C (solo estética) |
| 05_Sistema_Diseno | Design System Evolution v1.0, fuente normativa de tokens, composición y componentes |
| 06_Grupos | G01–G07: conceptos, especificaciones congeladas, 20 láminas high-fidelity originales |
| 07_Prompts | Master, preparación, 7 prompts individuales, revisión independiente, integración |
| 08_QA | protocolo de revisión visual, criterios funcionales, matriz de pruebas y plantillas de evidencias |
| 09_Archivo_Historico | ZIP originales, versión vieja de Inicio y copias documentales históricas; **NO fuentes visuales activas** |
| 10_PRD | PRD Caja, Menú/Comandas, Modo Fila y orden de implementación anteriores (copias Library). Contrastar con versión vigente del repo. |

El [índice de referencias](00_Guia/REFERENCIAS_Y_COBERTURA.md) indica qué PNG corresponde a cada grupo. Las láminas son ilustraciones ficticias, **no imágenes de la aplicación funcionando**, no fondos de pantalla ni activos de producción. Los fallos de raster están documentados en cada SPEC; no reproducirlos.

### Dependencias exteriores expresas
El agente debe leer los archivos originales del repositorio listados en `01_Contexto/SOURCE_OF_TRUTH.md` y los archivos actuales `AGENTS.md`, `README.md`, `docs/`, `brand/`, `public/brand/`, `app/globals.css` y contratos de integración/dominio. El código, los PRD/UX/arquitectura base y activos oficiales del repositorio no están en este espacio y no se sustituyen por reconstrucciones; se obtienen del checkout del usuario. Los PRD incrementales disponibles sí están incluidos. La auditoría fija main/dbfb0a227159cff0c3c527b8e384ac4d7eecec23 como referencia documental; usar HEAD actual y reconciliar diferencias. Validar entorno local con simulador/fixtures, nunca generar cobros reales sin autorización. Si alguna fuente esencial no existe, identificarlo en el reporte inicial y no implementar esa porción a ciegas.

Verificar integridad desde la raíz del paquete con `sha256sum -c MANIFEST_SHA256.txt` (macOS: `shasum -a 256 -c MANIFEST_SHA256.txt`). 
