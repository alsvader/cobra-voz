# CobraVoz — Source of Truth Register

**Versión:** 1.0 — aprobado en conversación  
**Fase:** 00 · Bloque 0.2  
**Corte:** 14 de diciembre de 2026

## 1. Propósito y procedencia

Registrar fuentes, autoridad por dominio, vigencia, discrepancias y pendientes sin modificar especificaciones ni código. Se basa en la auditoría documental `CobraVoz_Auditoria_Documental_Fase_00_Bloque_0_2.md` ([Library](https://chatgpt.com/library?file_id=libfile_89afce612c908191ae74113cc8987718&account_id=personal)) y las aprobaciones expresadas en la conversación. La auditoría es evidencia reportada por Codex; no se repitió la inspección del repositorio ni se ejecutaron pruebas.

## 2. Línea base

- Rama: `main`.
- HEAD: `dbfb0a227159cff0c3c527b8e384ac4d7eecec23`.
- Commit: `fix: quitar de Comandas las entregas de días anteriores`, 12 de diciembre de 2026, 22:37:12 UTC−06:00.
- `docs/bugs.md` tenía cambios locales; el informe usa HEAD.
- 16 Markdown en docs/, 72 archivos de pruebas (8 E2E y 15 de base de datos incluidos), sin ejecución verificada.
- 16/16 hashes de referencias de landing y 23/23 entradas de integridad de marca coinciden.

## 3. Registro de fuentes

Las rutas son relativas a la raíz del repositorio en el corte indicado, salvo las fuentes externas. Los estados son documentales, no certificaciones de funcionamiento.

| ID | Ruta / fuente | Versión | Estado y autoridad |
|---|---|---|---|
| S01 | `docs/CobraVoz_PRD_v1.0.md` | 1.0 | Congelado; vigencia parcial del alcance MVP; requisitos y aceptación. Contiene cambios posteriores con igual versión. |
| S02 | `docs/CobraVoz_UX_Specification_v1.0.md` | 1.0 | Congelado; UX base, vigencia parcial por incrementos. Incluye cambios de cobro y Ventas. |
| S03 | `docs/CobraVoz_Architecture_Specification_v1.0.md` | 1.0 | Congelado; arquitectura, ADR-01–14, seguridad, pagos y datos; discrepancia de importes abierta. |
| S04 | `docs/DESIGN.md` | 1.0 | Default visual de implementación; subordinado a especificaciones aprobadas. Tokens efectivos a contrastar con `app/globals.css`. |
| S05 | `docs/IMPLEMENTATION_PLAN.md` | 1.0 | Plan derivado MVP; bootstrap histórico, checklist sin cierre verificado. |
| S06 | `docs/CobraVoz_PRD_MultiNegocio_v1.0.md` | 1.0 | Encabezado propuesto; incremento en `f41890b`; aprobación formal por conciliar. |
| S07 | `docs/CobraVoz_IMPLEMENTATION_PLAN_MultiNegocio_v1.0.md` | 1.0 | Plan derivado; estado inicial histórico. |
| S08 | `docs/CobraVoz_PRD_Sucursales_v1.0.md` | 1.0 | Encabezado propuesto; incorporación `0390df2`, cambios `bbcde9c`; aprobación por conciliar. |
| S09 | `docs/CobraVoz_IMPLEMENTATION_PLAN_Sucursales_v1.0.md` | 1.0 | Plan derivado; estado inicial histórico. |
| S10 | `docs/caja_menu/CobraVoz_PRD_01_Catalogo_y_Venta_en_Caja_v0.1.md` | 0.1 | Encabezado borrador; prueba bancaria del 9 dic documentada; aprobación conversacional de PRD, metadatos por conciliar. |
| S11 | `docs/caja_menu/CobraVoz_PRD_02_Menu_Publico_Pedidos_y_Comandas_v0.1.md` | 0.1 | Encabezado borrador; incremento en `c132280`; aprobación conversacional de PRD, metadatos por conciliar; prueba bancaria pendiente de evidencia. |
| S12 | `docs/caja_menu/CobraVoz_PRD_03_Modo_Fila_v0.1.md` | 0.1 | Aprobado y congelado; QR abierto y cola sonora; pruebas simuladas y reales documentadas. |
| S13 | `docs/caja_menu/CobraVoz_Orden_de_Implementacion_v0.1.md` | 0.1 | Plan operativo; estado de Menú desfasado respecto a Git. |
| S14 | `docs/landing/CobraVoz_Landing_Design_Development_Handoff_v1.0.md` | 1.0 | Línea base desktop/mobile cerrada; composición, copy, activos y excepciones. |
| S15 | `docs/landing/DECISIONS.md` | Landing 1.0 | Decisiones de implementación, ACC-01 y pendientes de contacto/privacidad. |
| S16 | `docs/bugs.md` | No declarada | Registro de incidencias; no demuestra cierre ni reproducción actual. |
| S17 | `brand/README.md` | 1.0 | Autoridad del Logo Master; paquete con revisión visual final pendiente. |
| S18 | `brand/QA_REPORT.md` | Paso 2.3 | QA técnico aprobado; revisión visual pendiente. |
| S19 | `brand/QA_MANIFEST.json` | No declarada | Evidencia técnica de QA. |
| S20 | `brand/FILES_SHA256.txt` | No declarada | Integridad; 23/23 según auditoría. |
| S21 | `brand/fonts/OFL.txt` | OFL 1.1 | Licencia tipográfica. |
| S22 | `README.md` | No declarada | Descripción del piloto y entrada documental. |
| S23 | `AGENTS.md` | No declarada | Convenciones del repositorio; Engram y Plane no auditados. |
| S24 | `adapters/README.md` | No declarada | Límites de integraciones. |
| S25 | `modules/README.md` | No declarada | Organización de dominio. |
| S26 | `adapters/db/README.md` | No declarada | Esquema y migraciones Drizzle como referencia técnica de implementación. |
| S27 | `adapters/pey/README.md` | No declarada | Contrato del adaptador; cotejo con OpenAPI declarado, no repetido. |
| S28 | `marketing/v1/README.md` | v1 | Histórico, no fuente normativa. |
| S29 | `PRODUCT_EVOLUTION_AND_REDESIGN_MASTER_PLAN.md` (externo) | 0.1 localizada | Aprobado en conversación para v1.0; archivo v1.0 sin localizar. |
| S30 | `PRODUCT_CONTEXT.md` (externo previsto) | 1.0 aprobado en conversación | Archivo físico por verificar. |
| S31 | `SOURCE_OF_TRUTH.md` | 0.1 | Este borrador, pendiente de aprobación. |
| S32 | Auditoría documental F00 B0.2 (Library) | Corte 14 dic | Evidencia de inspección, no especificación normativa. |

## 4. Activos y referencias gráficas

| Recurso | Ruta | Condición |
|---|---|---|
| Logo Master | `brand/source-master/CobraVoz_LogoMaster_RutaA_Equilibrada_v1.0_Revision.svg` | Master congelado según README de marca |
| Variantes | `brand/logos/` y copias de distribución en `public/brand/` | Derivados del master; copias deliberadas, no eliminar |
| Iconos | `brand/icons/`, `public/icons/`, `public/favicon.ico`, `app/icon.svg`, `app/apple-icon.png` | Integración en `app/manifest.ts` |
| Tipografía | `brand/fonts/` | DM Sans; licencia asociada |
| QA gráfico | `brand/review/` | Evidencia de reducción, variantes y maskable |
| Landing | `docs/landing/assets/` | 16 PNG; autoridad del handoff y decisiones posteriores aprobadas |
| Open Graph | `app/opengraph-image.tsx` | 1200 × 630; commit `c5b6148`; equivalencia visual por evaluar |
| Capturas | `docs/readme/` | Ilustrativas, vigencia UX no declarada |
| Lanzamiento | `marketing/v1/videos/launch/composition/.hyperframes/artifacts/snapshots/` | Histórico |

## 5. Autoridad y resolución

1. Decisiones expresamente aprobadas y cambios posteriores autorizados, limitados a su alcance.
2. Especificaciones por dominio: PRD para requisitos; UX para flujos; arquitectura para seguridad, pagos y datos; marca para activos; DESIGN para representación visual; handoff y decisiones para landing.
3. Planes operativos, subordinados a requisitos aprobados.
4. Exploraciones, benchmarks, capturas ilustrativas e históricos: no normativos.

El repositorio fijado por SHA es evidencia de implementación y la referencia operativa para localizar archivos, no una aprobación automática de cambios. PostgreSQL es fuente operativa de estado y evidencia financiera según arquitectura. No confundir el estado de un PRD, su aprobación, su incorporación a Git y su validación en entorno real. Registrar esas cuatro evidencias por incremento.

Ante conflicto: identificar fuentes y revisiones, comprobar alcance y aprobación, comparar implementación, evaluar impacto, proponer resolución, solicitar aprobación, registrar decisión y versionar. No aplicar cambios silenciosos. Conservar originales de Library cuando difieran de Git; no eliminarlos ni sobrescribirlos sin conciliación.

## 6. Registro de discrepancias

| ID | Discrepancia | Tratamiento propuesto | Estado |
|---|---|---|---|
| C01 | Plan Maestro v0.1 en Library vs v1.0 aprobada en chat | Materializar revisión aprobada; verificar nombres y estructura de F00 antes de congelar registro | Abierto |
| C02 | Importe autorizado vs liquidación piloto de $0.01 en arquitectura/PRD | Distinguir importe comercial y bancario; confirmar alcance del piloto y reglas de QR abierto antes de especificar cobro/caja/menú | Abierto, crítico |
| C03 | P02 enumera QR y Notificación, notas posteriores incluyen Enlace | Rastrear autorización y comportamiento real; no quitar método por tabla desfasada | Abierto |
| C04 | Menú pendiente en orden vs incorporado a main | Registrar Git y prueba bancaria como estados separados | Abierto |
| C05 | Encabezados Propuesto/Borrador de incrementos | Vincular aprobaciones existentes a revisión exacta del archivo; no promover automáticamente por commit | Abierto |
| C06 | CTA landing #contacto vs /acceso | ACC-01 registra decisión posterior; verificar aplicación al cierre de auditoría visual | Documentado, verificación pendiente |
| C07 | Diferencias PNG vs handoff | Aplicar precedencia y excepciones registradas; preservar Hero Desktop aprobado | Documentado |
| C08 | Bugs abiertos vs commits relacionados | Verificar reproducción y cierre antes de cambiar casillas | Abierto |
| C09 | Copias Git–Library con versión idéntica y contenido distinto | Identificar revisión por SHA/hash y procedencia; no declarar toda la copia Git aprobada sin cotejo | Abierto |
| C10 | Master congelado vs revisión visual final del paquete pendiente | Distinguir aprobación del master, QA técnico y revisión de exportaciones | Abierto |

## 7. Pendientes y tratamiento por fase

- F00: conciliar los nombres reales de entregables del plan (`PROJECT_BASELINE.md`, `SOURCE_REGISTER.md`, `FEATURE_STATUS_MATRIX.md` frente a `PRODUCT_CONTEXT.md`, `SOURCE_OF_TRUTH.md`, `FEATURE_INVENTORY.md`); proponer equivalencias sin duplicar. Materializar v1.0 del plan y verificar contexto aprobado; registrar aprobaciones y revisiones exactas.
- F00 bloque 0.3: matriz de funcionalidades con PRD, aprobación, commit, prueba y entorno; comprobar enlace, menú, estados de catálogo, negocios y sucursales; no extrapolar pruebas de Caja o Modo fila a otros recorridos.
- F02: verificar visual y funcionalmente rutas, tokens, estados, bugs, métodos de pago y UX real; registrar discrepancias sin alterar requisitos.
- F03–05: evaluar marca, dirección visual, navegación y sistema de diseño; no descongelar elementos por defecto.
- F06–10: resolver conflictos críticos antes de aprobar pantallas afectadas; validar regresiones, pagos, compatibilidad, webhook y conciliación. No se encontró cierre consolidado del piloto integral.
- Fuentes no verificadas: Engram, Plane, OpenSpec (sin evidencia local), planes independientes de Caja/Menú/Modo fila y registro posterior de ADR. No declarar inexistencia fuera de lo auditado.

## 8. Criterios de cierre

Inventario conciliado con auditoría: cubierto. Jerarquía, estados, discrepancias y protocolo: propuestos. Aprobación del registro y equivalencias de nombres: otorgada en conversación. La resolución material de todas las discrepancias no es requisito para cerrar el inventario, pero sí debe ser requisito previo a decisiones de diseño afectadas. El plan maestro se materializa en este paquete; la verificación contra el repositorio sigue pendiente.

**No se modificó código, marca, archivos originales ni requisitos.**

**Nota de sincronización (15 diciembre):** se conservan los hallazgos históricos del corte original; equivalencias de nombres y registro aprobados. No se han revalidado fuentes externas ni el repositorio.
