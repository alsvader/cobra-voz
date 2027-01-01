# CobraVoz — Screen Redesign Tracker

**Fase 06 · v1.0 · 16 diciembre 2026 · Cerrada y congelada**

32 superficies y 26 rutas del SCREEN_INVENTORY de la auditoría. Dirección visual C y Design System Evolution v1.0 aprobados. Para facilitar entrega Hackathon, agrupar superficies relacionadas y estados con una referencia por familia cuando suficiente, sin confundir grupos aprobados con cada pantalla/estado. Mantener trazabilidad y aprobación explícita. Landing previamente congelada no se rediseña sin autorización. No se ha modificado código.

| Grupo | Superficies | Estrategia | Estado |
|---|---|---|---|
| G01 | Navegación / AppShell + S04 Inicio, S05 voz integrada | B/A | Aprobado y congelado (3 formatos) |
| G02 | S06–09 manual, confirmar, QR y resultados; S30–31 retornos | A | Aprobado y congelado (láminas originales + requisitos textuales) |
| G03 | S10 Mostrador, Modo Fila | C | Aprobado y congelado (3 formatos) |
| G04 | S11 Caja | C | Aprobado y congelado (3 formatos; cobro directo) |
| G05 | S12–18 productos, categorías, fichas, stock, gestión menú, vista previa | A/B | Aprobado y congelado (4 láminas) |
| G06 | S19–21 menú público, carrito, seguimiento | A/B | Aprobado y congelado (3 láminas) |
| G07 | S22 Comandas | C | Aprobado y congelado (2 láminas) |
| G08 | S23–24 Ventas, detalle | A/B | Aprobado y congelado (3 láminas) |
| G09 | S25–29 negocios, sucursales, configuración | A/B | Aprobado y congelado (3 láminas) |
| G10 | S02–03 acceso/registro, S32 offline | A | Aprobado y congelado (3 láminas) |
| G11 | S01 landing | A | Activo congelado previo; revisión de impacto sin cambio |

G01 concepto y tres formatos aprobados, mobile con resumen de cobros primero. G02 aprobado y congelado: COBROS_SPEC.md v1.0 prevalece sobre el concepto en selección de método. Conservar COBROS_FLUJO_PRINCIPAL.png y COBROS_ESTADOS.png originales; Notificación requiere teléfono, sin nuevas láminas. G03 aprobado y congelado, referencias mobile/tablet/desktop y MOSTRADOR_SPEC.md v1.0. G04 aprobado y congelado, referencias mobile/tablet/desktop y CAJA_SPEC.md v1.0; opción A cobro directo QR. G05 aprobado y congelado, cuatro láminas y PRODUCTOS_SPEC.md v1.0. G06 aprobado y congelado, tres láminas y MENU_PUBLICO_SPEC.md v1.0. G07 aprobado y congelado, dos láminas y COMANDAS_SPEC.md v1.0. G08 aprobado y congelado, tres láminas y VENTAS_SPEC.md v1.0. G09 aprobado y congelado, tres láminas y ADMINISTRACION_SPEC.md v1.0. G10 ACCESO_OFFLINE_CONCEPT.md v1.0 aprobado; ACCESO_OFFLINE_SPEC.md v1.0 y tres láminas aprobadas y congeladas. Especificación G01_HOME/INICIO_SPEC.md. No implementar la versión mobile anterior. La imagen de tres direcciones visuales es referencia estética, no diseño final de Inicio. 

## Cierre de fase
G01–G10: 10/10 aprobados, 29 PNG vigentes; 31 superficies rediseñadas (S02–S32). S01/G11 landing se conserva bajo aprobación previa. Las 32 superficies y 26 rutas inventariadas quedan contempladas. No se ha modificado código. Fase 07 aprobada y congelada. Antes de Fase 08: auditoría de la implementación previa G01–G07 recibida y revisada. Dictamen: 7/7 grupos implementados no conformes (43 desviaciones; 38 P1, 5 P2; 9/33 regiones sin verificar). Diseños G01–G10 permanecen congelados. Consultar IMPLEMENTATION_AUDIT_REVIEW_AND_HANDOFF_GATES.md. Fase 08 consolidada documentalmente en CobraVoz_Developer_Handoff_v2.0.zip; pendiente aceptación del Product Owner. Fase 09 no iniciada.

## Estado de implementación G08

**Cierre parcial.** El historial y el detalle de Ventas se integraron en `main` (`55ba79d`). El diseño sigue aprobado y congelado; el cierre de implementación no es completo hasta validar las variantes y criterios pendientes indicados en [Estado actual de G08](../06_Grupos/G08_VENTAS/ESTADO_ACTUAL.md#cierre-parcial-de-implementación).
