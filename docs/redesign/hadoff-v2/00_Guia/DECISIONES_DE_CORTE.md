# Decisiones de corte v2.0
F00–F07 aprobadas; diseño congelado. F08 consolidada para entregar a PO. Implementación no iniciada con esta versión. Primera implementación G01–G07 NO CONFORME (43 diferencias, 38 P1/5 P2, 9 regiones no verificadas); G08–G10 no auditados en esa ronda. No confundir aprobación de diseño y estado de código.
- Nombre y logo actuales; rebranding independiente después. Landing S01 inalterada; no modificar marketing/brand assets ni habilitar dark mode.
- G01 resumen mobile primero (no INICIO_MOBILE_V1_SUPERSEDED); rail 1024, sidebar desktop. No introducir perfil o rol nuevo.
- G02 originales únicos: radio circular, teléfono condicional obligatorio, referencia numérica ≤7, CTA #107B75. No usar propuestas posteriores descartadas. Importes reales distintos, AUD-001 pendiente de regresión; no cambiar monto del proveedor.
- G04 opción A: Cobrar emite QR directo desde venta revisada, sin método ni pantalla duplicada. No efectivo, terminales externas ni Tap to Pay.
- G05 vista previa no transaccional reutiliza G06. G06 checkout actual por enlace y WhatsApp válido; no QR comprador ni aviso automático; token de seguimiento distinto del folio.
- G07 cuatro etapas si modalidad real; no aceptación tardía inventada o realtime prometido. Pago separado de preparación.
- G08 agregado con ámbito real explícito y detalle de solo lectura; G09 selección activa distinta de habilitada; G10 auth y offline existentes, ninguna cola financiera offline.
- Los ejemplos de importes, QR, imágenes, nombres y direcciones no son datos reales. Excepciones textuales de SPEC prevalecen, no licencia para simplificar composición.
- Reusar lógica anterior verificada; no revertir trabajo. Lead y revisor distinto; checkpoint G01/AppShell ante PO antes de liberar implementación dependiente (salvo autorización expresa distinta). Preparación disjunta puede avanzar. F09 se inicia solo al mandato del PO, no al descomprimir.
