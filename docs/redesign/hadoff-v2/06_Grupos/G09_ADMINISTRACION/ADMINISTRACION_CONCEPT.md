# CobraVoz — G09 Negocios, sucursales y configuración
**Fase 06 · v1.0 · Concepto aprobado · 16 diciembre 2026**

## Fuentes y alcance
S25 /negocios, S26 /negocios/nuevo, S27 /sucursales, S28 /sucursales/nuevo, S29 /configuracion. SCREEN_INVENTORY, PRODUCT_UX_AUDIT, EVIDENCE_INDEX AUD-002 P1/AUD-009/AUD-012; SCREENSHOTS/administracion/mobile y desktop. Auditoría funcional F00 CV-ID-01/03, CV-NEG-01/02, CV-SUC-01/02 y CV-CFG-01. G01 AppShell y DESIGN_SYSTEM_EVOLUTION v1.0. PRD MultiNegocio/Sucursales y servicios existentes a verificar en repo; no completar requisitos no aprobados ni ampliar funciones.

## Problema y principio
Hoy las listas de selección coinciden con gestión de entidades; Configuración agrupa datos de comercio, accesos y audio. En pantallas grandes queda una columna estrecha. Diferenciar claramente contexto operativo, selección y gestión, conservar alcance y seguridad. Separar «En uso» (contexto activo) de «Habilitado/Deshabilitado» (estado de entidad); no confundirlos. En negocio único o sucursal única mantener contexto identificable y acceso explícito a administración sin requerir que existan dos entidades.

## S25 — Negocios
- G01: Administración > Negocios en desktop, Más > Negocios en mobile/rail. Título Tus negocios o Negocios, explicación corta útil si se requiere, CTA Agregar negocio. Lista de negocios reales autorizados; activo visible como En uso (no equivale a estado habilitado). Nombre, estado real y acciones existentes: Usar este negocio en habilitado no seleccionado, Editar, Deshabilitar o Reactivar según opción real, nunca eliminar. No inventar indicadores de ventas, conteo, logo, rol ni acceso a datos de negocio inactivo. Editar mediante patrón existente, confirmar/cancelar con feedback. Acciones destructivas separadas de selección.
- Mobile: cards compactas con nombre, estado, acciones secundarias accesibles, no overflow forzado; CTA visible. Tablet/desktop tabla o lista de filas amplias con nombre, estado, acción principal contextual y acciones de gestión. Evitar tablas con columnas vacías; texto completo y wrapping.
- Cambiar negocio confirma éxito del servidor y actualiza negocio/sucursal y consultas como G01; preservar destino/retorno según rutas reales (la auditoría muestra retorno a Inicio), respetar guards de tarea abierta; no mover una transacción histórica de ámbito. Carga, error, lista vacía solo tras consulta válida, no mutación doble. Deshabilitar último habilitado protegido por servidor; reactivar conserva historial. Mostrar efecto real, no prometer cancelación de cobros ni borrado.

## S26 — Alta de negocio
- Tarea enfocada, retorno contextual, formulario existente: Nombre del negocio, Crear negocio. Centrado con ancho legible 440–520 CSS px desktop/tablet, mobile fluido, label persistente, validación y guardado/error reales, control de envío repetido y retorno existente. No añadir giro fiscal, RFC, banco, logo, plan de pago, invitaciones ni campos nuevos. Cuenta receptora del piloto según contrato existente, nunca presentación editable.

## S27 — Sucursales
- Mismo patrón visual y de acciones de Negocios, con negocio padre explícito e inequívoco. CTA Agregar sucursal; lista de sucursales del negocio seleccionado exclusivamente. «En uso» vs habilitada/inhabilitada; nombre y acciones Usar esta sucursal / Editar / Deshabilitar / Reactivar según permisos/estado. No inventar direcciones, teléfono, responsables, horarios, cobros o métricas. Dirección/contacto del menú pertenecen a G05, no migrarlos.
- Evitar nombres duplicados conforme contrato, no deshabilitar última habilitada. Si se deshabilita la activa, mostrar transición real a otra disponible confirmada por servidor y actualizar contexto sin datos anteriores. Historial asociado conserva sucursal original. Cambios de contexto no mezclan carritos ni operaciones; seguir guardas reales G01/G04/G06. 
- Tablet/desktop filas adaptativas; mobile lista reutiliza componente de entidades con labels adecuados. Estados de gestión accesibles, loading/error/reintento, confirmación contextual cuando la UI lo admite y resultado tras servidor. No crear nuevas rutas de edición ni borrado.

## S28 — Alta de sucursal
- Formulario focalizado, nombre del negocio padre visible de solo lectura, Nombre de la sucursal, Crear sucursal; validación real, duplicados, errores, envío y regreso existentes. No pedir datos ajenos al alta auditada. Diseño compartido con S26.

## S29 — Configuración
- Agrupar en «Tu comercio» (nombre editable según patrón actual, cuenta que recibe los pagos en lectura, texto de que la configura CobraVoz y no puede cambiarse aquí; evitar exponer información más allá de fuente y permisos), «Preferencias» (Anunciar pagos, switch, ayuda de que el aviso visual siempre aparece; persistida por negocio; loading/error; no simular activación o sonido) y «Administración» (accesos existentes a Agregar negocio, Agregar sucursal, Productos, Categorías; enlaces G01 a listas correspondientes si ya existentes y coherentes). Mantener cierre de sesión separado, con estilo secundario/destructivo apropiado y transición existente. No inventar perfiles, usuarios, planes, seguridad, contraseña, métodos bancarios ni notificaciones nuevas.
- Mobile una columna con secciones, nav Más activa, accesos como filas con chevron; tablet/desktop paneles de anchura útil formando dos columnas si caben, sin distribuir contenido arbitrariamente ni replicar menú de navegación como panel enorme. G01 sidebar/rail completo y contexto. Respeto a cuenta receptora de solo lectura. No nuevos ajustes de sonido, volumen o prueba.
- El switch Anunciar pagos es preferencia persistida, distinto de desbloquear sonido de Mostrador G03; no confundir su estado con permiso de navegador.

## Aceptación
Verificar 320/390/768/1024/1440, zoom/foco/teclado, acciones con labels inequívocos, cambio de contexto, lista múltiple/única, habilitado/inhabilitado/activo, protección última entidad, edición, duplicados, alta y errores, reactivación, actualización de preferencias por negocio y cierre de sesión; permisos y ámbitos de servidor preservados. Mensaje y estado reales, no datos hardcodeados. No modificar contratos, autenticación, backend, cobros o gestión jurídica/bancaria. G10 rediseña acceso/registro/offline, no se adelanta.

## Referencias visuales previstas
Tres láminas agrupadas: (1) mobile listados Negocios/Sucursales; (2) alta de negocio/sucursal y Configuración (mobile, patrones de tarea enfocada); (3) tablet/desktop adaptativo para gestión y configuración. Ejemplos de negocio/sucursal ficticios; normas y tokens mandan sobre raster. Concepto aprobado por Product Owner el 16 diciembre 2026; las referencias visuales quedan pendientes de aprobación.
