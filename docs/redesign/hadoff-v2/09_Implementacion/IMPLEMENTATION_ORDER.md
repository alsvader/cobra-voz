# Orden de implementación — F09 (propuesta operativa v2.0)
| Ola | Responsables y dependencia | Gate de salida |
|---|---|---|
| 0 | Lead: preparación; todos pueden leer imágenes, mapear rutas y preparar fixtures seguros sin editar compartidos | HEAD, manifiesto, contrato y ownership, entorno browser + visión y simulador comprobados; baseline poblado/vacío y matriz asignada. |
| 1 | G01 owner único de tokens, AppShell, header y navegación | Lead/revisor independiente verifica G01 en 320/390/768/1024/1440, PO valida comparativas antes de liberar grupos dependientes. Landing no cambia. |
| 2 | G02/G03/G05/G09 en paralelo solo con archivos disjuntos y contrato común; G03 respeta semántica G02; G09 usa contrato contexto de G01 | G02 contrato monetario, G05 catálogo/oferta, G09 guardas/contexto; QA independiente por grupo. |
| 3 | G04 tras G02/G05; G06 tras G02/G05; G08 tras G02 (pruebas cruzadas de G03/G04/G06 al integrar); G10 tras G02/G09 | QA visual y funcional, no nuevas APIs; si cambia shared coordinar con owner. |
| 4 | G07 tras G06; ajustar preview G05 solo por owner compartido acordado con G06 | Comandas y seguimiento con estados reales; regresión de preview. |
| 5 | Lead + revisor: integración incremental y siete flujos F07 | Revisión posintegración por SHA, 10/10 solo si evidencia; no deploy ni pagos reales. |
El orden es propuesto por dependencias de diseño y contrato. Lead puede serializar o preparar tareas en paralelo (solo análisis/fixtures antes de gate G01); no saltar dependencias de seguridad, ni editar shared simultáneamente. Si G09/G10 o G08 requieren cambios de base, árbitro Lead; reabrir afectados. Los grupos no auditados no se declaran conformes. Si falta capacidad para subagentes, serializar roles y obtener revisor independiente real/manual, no simularlo.
