# Prompt de implementación — Unificación de productos e inventario

Actúa como agente de implementación en el repositorio CobraVoz. Implementa de extremo a extremo el [PRD de unificación](../12_PRD/CobraVoz_PRD_04_Unificacion_Productos_Inventario.md), incluyendo interfaz, dominio, persistencia, compatibilidad y pruebas. Antes de modificar archivos, lee `AGENTS.md` y el PRD completo; revisa el estado del repositorio y conserva los cambios ajenos. Contrasta el código real y las instrucciones locales aplicables con las propuestas técnicas del PRD.

## Decisiones confirmadas

- Productos e inventario son una sola experiencia administrativa. Mantén una sola identidad de producto y los datos por sucursal; no dupliques productos ni conviertas existencias en una cantidad global.
- Durante el alta, preselecciona la sucursal activa habilitada; permite elegir otras sucursales habilitadas y exige al menos una.
- Configura «Contar unidades» por separado en cada sucursal seleccionada. Si se activa, exige una existencia inicial entera no negativa explícita para esa sucursal; si no, no inventes una cantidad. El tipo artículo/paquete es independiente del conteo.
- Ofrece visibilidad en el menú por sucursal durante el alta, desactivada por defecto. La publicación de la sucursal sigue siendo independiente y debe explicarse cuando corresponda.
- Conserva precio específico, agotado manual, reservas, historial, ajustes con motivo, restricciones existentes, categorías, archivado, foto, caja y ciclo de pedidos. Muestra la diferencia entre existencia física, reservada y disponible.

## Alcance de implementación

1. Revisa `app/(aplicacion)/productos`, `components/catalog`, `modules/catalog/service.ts`, `adapters/db/schema/catalog.ts`, `modules/branches`, `modules/menu`, las rutas y los consumidores de caja y pedidos. Revisa los documentos de diseño del handoff que correspondan. El PRD nuevo prevalece sobre la separación funcional de listados descrita en referencias anteriores; reutiliza el sistema visual y adapta la composición al nuevo flujo.
2. Implementa alta transaccional y segura ante reintentos: valida en servidor pertenencia al negocio, sucursales habilitadas, duplicados y cantidades; crea producto, ofertas y ajustes iniciales de acuerdo con el PRD. Registra ajustes positivos con motivo «Existencia inicial» y usuario; respeta la restricción que prohíbe delta cero. Implementa idempotencia persistente y evita creaciones duplicadas ante doble envío o reintentos concurrentes. Conserva los datos del formulario cuando haya error.
3. Integra existencias en el listado de Productos, con contexto de sucursal y estados distinguibles, búsqueda y filtros. Muestra productos sin asignar sin confundirlos con cero existencias. Retira Inventario de la navegación independiente en escritorio y móvil, y conserva la URL antigua mediante redirección compatible.
4. Integra en la ficha los datos de sucursal, existencias, reservas y ajustes, manteniendo controles de oferta, historial y protecciones actuales. No sobrescribas cantidades desde la edición de datos generales ni reduzcas el stock por debajo de lo reservado.
5. Mantén el menú público conectado a los mismos registros y respeta visibilidad, publicación de sucursal, precio efectivo, disponibilidad manual y disponibilidad calculada. Comprueba que ventas y pedidos sigan reservando, consumiendo y restaurando unidades según las reglas existentes.
6. Conserva los datos previos: no crees ofertas ni asignaciones retroactivas, no alteres configuraciones mixtas ni IDs, reservas o historial. Si se necesita una migración, hazla aditiva y documenta compatibilidad, despliegue y reversión. No despliegues ni publiques cambios sin una instrucción explícita.

## Verificación y entrega

- Añade pruebas significativas de dominio y base de datos para alta con una y varias sucursales, conteo mixto, publicación selectiva, cero, validación y aislamiento entre comercios, transacción, idempotencia y concurrencia con reservas/ajustes. Agrega pruebas de interfaz y flujos de los criterios del PRD, incluyendo ruta antigua y recuperación de errores.
- Ejecuta las pruebas y comprobaciones pertinentes del repositorio, incluidas regresiones de catálogo, caja y menú/pedidos cuando estén disponibles; verifica las interfaces en móvil y escritorio con datos seguros cuando sea posible. No hagas pagos reales.
- Identifica cualquier diferencia entre el PRD y el código o cualquier bloqueo real; evita inventar resultados. En la entrega describe cambios, migraciones, verificaciones y resultados, riesgos y pasos pendientes. No marques como aprobada una revisión que no se haya realizado.

Trabaja de forma autónoma dentro del alcance autorizado. Si aparece una decisión de producto imprescindible que no esté cubierta por el PRD, explica la dependencia y pregunta; continúa mientras tanto con el trabajo independiente.
