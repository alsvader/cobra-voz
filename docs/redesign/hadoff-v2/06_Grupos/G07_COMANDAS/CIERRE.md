# G07 — Cierre de Comandas

**Estado: cerrado.** El rediseño solicitado de G07 quedó implementado y publicado en `main` mediante el commit `a2c8210`. El cierre fue solicitado por el usuario después de aprobar la propuesta de tarjetas compactas y detalle.

El tablero conserva las cinco etapas reales, el contexto de negocio y sucursal, las transiciones permitidas y el estado financiero independiente. Las tarjetas compactas dan acceso al detalle adaptable: hoja inferior en móvil y panel lateral en tablet y escritorio. El detalle conserva productos, cliente, entrega, abonos, cancelación y WhatsApp cuando están disponibles. Las columnas cuentan con desplazamiento independiente cuando su contenido desborda.

## Validación y referencias

- `npm run check`: lint, typecheck y 708 pruebas aprobadas antes de la publicación.
- `e2e/menu-manual.spec.ts`: validación con sesión y datos aislados en Supabase local, incluidos pagos, cancelación, WhatsApp, teclado y desplazamiento de columnas.
- [Estado actual](ESTADO_ACTUAL.md), [propuesta aprobada](PROPUESTA_TARJETA_MODAL/), [capturas del tablero y detalle](VALIDACION_TARJETA_MODAL/README.md) y [validación de abonos](VALIDACION_ABONOS/README.md).
- Las referencias originales de cuatro etapas y las auditorías anteriores se conservan como documentación histórica; la implementación vigente tiene cinco etapas.

La prueba automatizada en WebKit no pudo ejecutarse por una incompatibilidad de la instalación local del navegador de prueba. Las capturas y pruebas realizadas no equivalen a una validación completa con lector de pantalla ni a una verificación de producción.
