# Bugs Encontrados

- [ ] QR de mostrador. Banamex muestra al beneficiario y rechaza al confirmar, tanto con $0.01 como con $1.00. Santander pagó el mismo código y CobraVoz avisó. El QR es `ecd90adc-abec-46f8-bbe1-8a9ecdc4cf57`, `pey_qr_id` `35285bb9bf`, referencia `0` ya cifrada en el payload. Queda como descubrimiento. Primero probar este mismo QR en BBVA, HSBC y otros bancos. Solo después, generar un QR nuevo con una referencia distinta de `0`. Cambiar la constante no altera el código ya emitido. El aviso abre la venta solo si trae la referencia guardada en `counter_qrs`.
