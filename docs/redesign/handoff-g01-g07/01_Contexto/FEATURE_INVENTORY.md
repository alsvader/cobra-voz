# CobraVoz — Feature Inventory

Versión: v1.0 · Aprobado y congelado en conversación · Fase 00, bloque 0.3
Corte: 14 de diciembre de 2026. Rama main, SHA dbfb0a227159cff0c3c527b8e384ac4d7eecec23.

## 1. Fuentes y alcance

Fuente primaria: [Auditoría funcional de Codex](https://chatgpt.com/library/share/libfile_86f7065e8550819182e08857e814970c?account_id=personal), secciones 2–11. Complementos: SOURCE_OF_TRUTH, PRD y UX/Arquitectura base, PRD MultiNegocio, Sucursales, Caja (CA), Menú (MP), Modo Fila (MF), handoff de landing (LAND), documentación Pey (PEY). La auditoría es estática; no ejecutó pruebas ni consultó infraestructura desplegada. Se localizaron 26 rutas de página, 18 handlers y 72 archivos de prueba. La modificación local de docs/bugs.md no acredita cierre de incidencias.

## 2. Matriz funcional

I: implementada según inspección estática; P: parcial; Pend: pendiente; F: propuesta. EV identifica evidencia en sección 8 del informe original. Una prueba presente no equivale a prueba ejecutada. BASE está aprobado/congelado para MVP; NEG y SUC figuran como propuestas sin aprobación exacta localizada; CA y MP tienen aprobación conversacional pero revisión exacta pendiente de conciliar; MF está congelado; LAND tiene línea base cerrada. PEY es documentación técnica, no aprobación normativa independiente.

| ID | Capacidad | Fuente | Estado | Evidencia / límite |
|---|---|---|---|---|
| CV-ID-01 | Acceso y cierre de sesión | BASE | I | EV-08 presente |
| CV-ID-02 | Registro y negocio inicial | BASE, PEY | I | EV-08 presente; cuenta receptora piloto compartida |
| CV-ID-03 | Protección de vistas y APIs | BASE, NEG, SUC | I | EV-08 presente; aislamiento desplegado no verificado |
| CV-NEG-01 | Agregar, listar y seleccionar negocios | NEG | I | EV-08 presente |
| CV-NEG-02 | Renombrar, deshabilitar y reactivar negocios | NEG, Git | I | EV-08; ejecución específica no localizada |
| CV-SUC-01 | Crear y elegir sucursal | SUC | I | EV-04 parcial, EV-08 presente |
| CV-SUC-02 | Renombrar, deshabilitar y reactivar sucursal | SUC, Git | I | EV-08 presente |
| CV-COB-01 | Voz y corrección | BASE | I | EV-13 presente; ruido real no verificado |
| CV-COB-02 | Importe, concepto y referencia | BASE, Git | I | EV-13 presente |
| CV-COB-03 | QR fijo | BASE, PEY | I | EV-04 banco real en Caja; EV-06 presente |
| CV-COB-04 | Notificación CoDi | BASE, PEY | I | EV-03 liquidación real reportada |
| CV-COB-05 | Enlace Pey | BASE, PEY | I | EV-03 rechazo bancario; EV-06 simulación |
| CV-COB-06 | Consultar, recuperar y cerrar cobro | BASE | I | EV-06 presente |
| CV-COB-07 | Verificar webhook e imputar evidencia | BASE, PEY | I | EV-07 presente; trazas no inspeccionadas |
| CV-COB-08 | Conciliación manual y programada | BASE, PEY | I | EV-07 presente; cron desplegado no verificado |
| CV-COB-09 | Confirmación visual y sonora | BASE | I | EV-13 presente |
| CV-MF-01 | QR abierto, recuperación e impresión | MF, SUC, PEY | I | EV-02 Santander exitoso, Banamex rechazado |
| CV-MF-02 | Pagos múltiples y cola sonora | MF, Git | I | EV-01 y EV-02 ejecutadas históricamente |
| CV-MF-03 | Historial y recuperación de eventos perdidos | MF | P | EV-06/07; importación de webhook perdido no localizada |
| CV-MF-04 | Simulación local | PEY, MF | I | EV-01 ejecución histórica |
| CV-CAT-01 | Ficha, precio, artículo/combo y archivo | CA | I | EV-04 parcial, EV-09 presente |
| CV-CAT-02 | Categorías reutilizables | CA parcial, Git | I | EV-09 presente; regresión no acreditada |
| CV-CAT-03 | Foto compartida | CA | I | EV-04 local en dos sucursales |
| CV-CAT-04 | Oferta, precio y disponibilidad por sucursal | CA, MP | I | EV-04/09 |
| CV-CAT-05 | Conteo y ajuste de stock | CA | I | EV-09 presente; incidencia por aclarar |
| CV-CAJ-01 | Carrito, corrección y cancelación | CA | I | EV-04 cancelación local |
| CV-CAJ-02 | Cobro de Caja y renglones | CA | I | EV-04 $130 comercial / $0.01 recibido |
| CV-CAJ-03 | Reserva, consumo y liberación | CA, MP | I | EV-05 simulación reportada; concurrencia real no verificada |
| CV-MEN-01 | Publicar, pausar, previsualizar | MP | I | EV-10 presente |
| CV-MEN-02 | Oferta y cambio de sucursal | MP | I | EV-10 presente |
| CV-PED-01 | Pedido, WhatsApp y enlace | MP | I | EV-10 simulación; liquidación real no acreditada |
| CV-PED-02 | Recuperar, compartir y seguir pedido | MP | P | EV-10; polling se detiene al pagar |
| CV-PED-03 | QR/notificación para pedidos | MP | F | Evaluación pendiente |
| CV-COM-01 | Abrir y avanzar comanda | MP, Git | I | EV-10 presente |
| CV-COM-02 | Aviso manual WhatsApp | MP | I | EV-10 presente; envío real no verificado |
| CV-COM-03 | Aceptación de pedido tardío | MP | P | EV-10 servicio probado directamente; acceso operativo no localizado |
| CV-COM-04 | Caja a preparación | MP, bugs | Pend | Sin recorrido localizado |
| CV-VEN-01 | Total diario e historial | BASE, SUC | I | EV-04/08; API por negocio |
| CV-VEN-02 | Detalle de movimiento | BASE, CA, MP | I | EV-04 detalle real de Caja |
| CV-CFG-01 | Nombre y audio | BASE | I | EV-08 presente |
| CV-PUB-01 | Landing y acceso al piloto | LAND | I | EV-11 presente; contacto y privacidad pendientes |
| CV-PWA-01 | PWA y aviso sin red | BASE, PEY | I | EV-11 presente; dispositivos reales no verificados |

Total: 42 capacidades agrupadas: 37 I, 3 P, 1 Pend, 1 F. Sustituyen la granularidad preliminar de 92 acciones; no implican una pérdida de alcance. El informe original conserva las rutas, archivos y restricciones detalladas por ID.

## 3. Inventario de rutas y estados

| Área | Rutas | Estados relevantes |
|---|---|---|
| Pública | /, /enlace/pago-completado, /enlace/pago-cancelado | Landing, retorno informativo (no acredita pago) |
| Auth | /acceso, /registro | Validación, envío, sesión y errores |
| Inicio | /inicio | Contexto, voz, manual, resumen, pendientes |
| Negocios | /negocios, /negocios/nuevo | Activo, deshabilitado, alta, edición, confirmación |
| Sucursales | /sucursales, /sucursales/nuevo | Activa, alta, edición, deshabilitar |
| Cobros | /cobro/confirmar, /cobro/[id] | Métodos, espera, éxito verificado, expiración, cierre, incidencia |
| Mostrador | /mostrador | QR, audio, pagos recientes, errores, impresión |
| Caja | /caja | Carrito vacío/lleno, stock, descarte, checkout |
| Catálogo | /productos, /productos/nuevo, /productos/[id], /productos/categorias | Listado, ficha, fotos, ofertas, stock, archivo, categorías |
| Publicación | /productos/menu, /productos/menu/vista | Enlace, QR, contactos, pausa, vista previa |
| Comprador | /m/[codigo], /pedido/[token] | Sucursal, oferta, carrito, WhatsApp, pago, seguimiento |
| Comandas | /comandas | Confirmado, preparación, listo, entregado, error |
| Ventas | /ventas, /ventas/[id] | Filtros, paginación, detalle, solicitado/recibido |
| Configuración | /configuracion | Nombre, audio, gestión, sesión |

26 rutas; adicionalmente /offline.html y diálogos, estados de carga/vacío. No implica 26 mockups. Landing permanece congelada salvo autorización.

## 4. Dependencias

Identidad → negocio → sucursal. Catálogo y oferta por sucursal → Caja y Menú → reserva → cobro → conciliación → Ventas. Menú pagado → Comandas → seguimiento público. Mostrador → QR por sucursal → webhook → pagos e historial. Supabase Auth/Storage, PostgreSQL/Drizzle, Pey, OpenAI y síntesis del navegador son integraciones transversales. WhatsApp abre un mensaje manual; no envía automáticamente.

## 5. Brechas y riesgos

| Referencia | Hallazgo | Tratamiento propuesto |
|---|---|---|
| DIF-03 | Recuperación de evento perdido del QR abierto no localizada | Revisar contrato y conciliación antes de diseñar estados de recuperación |
| DIF-04 | Pago tardío sin entrada operativa de aceptación | Definir flujo de revisión antes de especificar Comandas |
| DIF-05 | Seguimiento no autoactualiza tras pago | Auditoría UX y decisión funcional |
| DIF-06 | Caja a cocina y métodos alternativos del pedido no implementados | Evaluar alcance; no incorporar automáticamente |
| DIF-07/09 | Categorías, stock e incidencias con documentación incompleta | Conciliar y verificar regresión |
| DIF-08/02 | Documentos de métodos y estado de Menú desfasados | Registrar revisión exacta, no cambiar aprobaciones silenciosamente |
| DIF-10 | Equivalencia de verificación de enlace con MP no acreditada | Validar contrato y evidencia bancaria antes de afirmar éxito |
| DIF-11 | Menú sin liquidación bancaria acreditada | Validación autorizada posterior |
| DIF-12 | Expirado/cerrado se presenta como pendiente en seguimiento | Revisar estados y mensajes, sin inventar recuperación |

Importes fijos del piloto: $0.01 MXN bancario, total comercial separado. Mostrador admite importe elegido por cliente. No usar total comercial como dinero recibido. Cron alojado, aislamiento desplegado, compatibilidad bancaria y dispositivos, ruido real y regresiones de HEAD quedan pendientes. Ningún pago o prueba nuevo ejecutado.

## 6. Evolución futura (registros del informe, no sumarlos como capacidades independientes)

- CV-FUT-01: liquidar total comercial después del piloto.
- CV-FUT-02: rotación/revocación QR abierto, terminal dedicada, coordinación de audio.
- CV-FUT-03: revisión operativa de pagos tardíos.
- CV-FUT-04: Caja a preparación y QR/notificación de pedidos.
- CV-FUT-05: envío, mesas, impresión de cocina, estaciones, avisos automáticos.
- CV-FUT-06: identificación de banco emisor.
- CV-FUT-07: contacto y privacidad de landing.
- CV-FUT-08: descuentos, promociones y stock por componentes.

## 7. Cierre propuesto

Adoptar IDs CV y fuente de auditoría como registro trazable. Mantener separados documento, aprobación, implementación y validación. Registrar riesgos en bloques 0.4–0.6 y fases 02/06/10; los requisitos financieros críticos deberán aclararse antes de especificar recorridos afectados y antes de lanzamiento. No modificar código, marca, navegación ni alcance por esta consolidación. Aprobación otorgada en conversación; sincronización documental realizada en este paquete. Revalidación del repositorio pendiente.
