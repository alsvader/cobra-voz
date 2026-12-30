# PRD: alta de producto adaptable y precio por sucursal

## Problema y objetivo

En `/productos/nuevo`, el formulario queda estrecho y en una sola columna aun en escritorio. Además, el comerciante debe crear el producto y entrar a su detalle para asignar un precio diferente a una sucursal. El objetivo es aprovechar el espacio disponible en escritorio y permitir configurar ese precio durante el alta, conservando el flujo móvil y las garantías existentes.

## Análisis del funcionamiento actual

- `app/(aplicacion)/productos/nuevo/page.tsx` carga categorías, sucursal activa y sucursales habilitadas del comercio. La sucursal activa se preselecciona. La tarjeta está limitada por `max-w-xl` en todos los tamaños.
- `components/catalog/product-form.tsx` dispone todos los campos, contenido adicional y botón en `flex-col`. Se comparte con la edición; por ello un cambio general puede afectar el detalle. Contiene nombre, categoría, descripción, precio base y tipo; utiliza `noValidate`, validación parcial de habilitación del botón y un aviso general de error.
- `components/catalog/new-product-form.tsx` agrega las sucursales: selección, conteo opcional, existencia inicial y visibilidad pública. No expone precio de sucursal. Ocultar una sucursal no deshabilita sus controles: el servidor construye asignaciones únicamente a partir de los IDs seleccionados. Los valores enviados se reconstruyen después de un error mediante `NewProductState` y `revision`.
- `createUnifiedProductAction` en `app/(aplicacion)/productos/actions.ts` interpreta el precio base y las sucursales seleccionadas; conserva los valores recibidos ante errores. `createProductWithBranches` en `modules/catalog/service.ts` valida sucursales y existencias, comprueba que estén habilitadas y pertenezcan al comercio y crea producto, ofertas, movimientos iniciales e idempotencia en una transacción. El hash idempotente incluye los datos normalizados de las asignaciones, que actualmente no incluyen precio alternativo.
- En el detalle, `OfferPriceFields` permite usar el precio base o uno propio; `updateOfferAction` usa `parseAmountToCents` y `updateBranchOffer`. La columna `branch_offers.price_cents_override` acepta `null` para heredar o centavos enteros positivos hasta 99,999,999. El precio efectivo usa `override ?? basePriceCents`.
- `parseAmountToCents` acepta MXN mayor a cero, hasta dos decimales y hasta $999,999.99; evita operar con flotantes. Hay pruebas de formulario, integración de creación y E2E de alta en móvil y escritorio, aunque estas últimas no comprueban la distribución visual.

Análisis basado en lectura de código; no se realizó una inspección visual ni ejecución de pruebas para este documento.

## Alcance y experiencia requerida

1. En móvil mantener una columna legible, sin desbordamiento horizontal ni controles recortados. En escritorio (desde 1024 px, sujeto al ancho útil del shell) usar el ancho disponible del área de contenido y organizar datos generales y sucursales en dos columnas visibles, con una proporción razonable y espacios coherentes con el diseño existente. A 768 px puede mantenerse una columna si no hay espacio suficiente. El aviso de error y la acción de guardar deben ser fáciles de localizar; el orden de lectura y tabulación debe seguir siendo lógico. No ensanchar toda la aplicación ni alterar involuntariamente la edición compartida.
2. En cada sucursal seleccionada ofrecer una opción clara «Usar el precio base», activada inicialmente, y un campo «Precio de esta sucursal» en MXN cuando se elija un precio propio. Identificar la sucursal en el nombre accesible o mediante agrupación. Explicar que el precio base se hereda y que un precio propio aplica solo a esa sucursal. Utilizar patrones visuales y semánticos del detalle existente.
3. Con herencia activa, guardar `null`, no una copia del precio base: cambios posteriores del precio base deben reflejarse en sucursales que heredan. Un precio explícito, incluso si coincide con el base, permanece explícito. Al cambiar el precio base durante el alta, no sobrescribir precios propios. Al deseleccionar y volver a seleccionar una sucursal antes de enviar, conservar lo escrito; una sucursal no seleccionada no debe crear oferta ni afectar la validación. Cambiar temporalmente a precio base no debe destruir lo escrito durante esa interacción, pero sí debe enviar herencia.
4. Precio propio obligatorio cuando esté habilitado: aplicar exactamente las reglas de importe existentes en cliente y servidor, incluyendo mínimo, máximo y precisión. Mostrar un error comprensible asociado al campo y a la sucursal; no crear ningún dato si una asignación es inválida. Conservar selecciones, modo de precio, importes, existencia, visibilidad y demás campos tras errores del servidor para las sucursales seleccionadas. Evitar que valores ocultos o deshabilitados se interpreten como precios activos.
5. Mantener sucursal activa preseleccionada, obligatoriedad de al menos una sucursal, comportamiento de inventario y visibilidad, permisos, redirección al detalle, invalidación de caché, prevención de envíos duplicados y semántica de paquete/artículo. El detalle debe mostrar y permitir editar el precio guardado. No se requiere modificar esquema ni migrar datos existentes.

## Requisitos técnicos y restricciones

- Extender el contrato de `InitialBranchOffer`, la acción y la transacción para transportar y validar el override en centavos (`null` para herencia). Validar en el servicio incluso si el cliente o la acción son omitidos; solo procesar sucursales seleccionadas y autorizadas.
- Incluir el precio normalizado en la identidad del payload idempotente: mismo contenido y clave devuelve el mismo producto; un precio distinto con la misma clave produce conflicto. Considerar compatibilidad con solicitudes ya registradas antes del despliegue: la incorporación de `null` al JSON cambia el hash anterior. Definir una normalización compatible para altas sin override o una estrategia explícita de transición, y probarla sin debilitar la detección de cambios.
- Persistir las ofertas con sus overrides dentro de la transacción existente, sin pasos posteriores ni estados parciales. Mantener el aislamiento por comercio, el bloqueo y el historial de existencias.
- Revisar usos y pruebas existentes del servicio al evolucionar el contrato; conservar compatibilidad deliberada de llamadas sin override cuando corresponda. Respetar las convenciones y `AGENTS.md` del repositorio.

## Criterios de aceptación

- A 390 px, 768 px, 1024 px y 1440 px el formulario es usable sin scroll horizontal; a 1024 y 1440, cuando el área útil lo permita, las dos secciones se presentan lado a lado y usan el ancho del contenido. Verificar zoom 200 %, teclado, etiquetas, foco visible y mensajes accesibles.
- Alta con base $50, sucursal A heredada y sucursal B a $65.50: el detalle muestra los precios efectivos correctos; en persistencia A tiene `null` y B `6550`. Cambiar después el base afecta A y no B.
- Precio propio vacío, cero, negativo, con más de dos decimales o superior al límite se rechaza sin escritura parcial; el usuario identifica la sucursal y conserva sus datos. Verificar límites $0.01 y $999,999.99 y formato admitido por el parser existente.
- Sucursal deseleccionada con datos inválidos no bloquea la creación ni se persiste. Reelección antes de enviar restaura su información. Los valores y modos seleccionados sobreviven a un error recuperable, por ejemplo nombre duplicado.
- Repetición idempotente idéntica no duplica producto ni movimientos; cambiar solo el precio propio produce conflicto; reintentos previos al despliegue sin override mantienen la semántica acordada.
- Pasan las pruebas relevantes de componente, servicio/base de datos y E2E; se revisan las vistas móvil y escritorio y no hay regresión en la edición, inventario o visibilidad.

## Validación sugerida

Ampliar `components/catalog/new-product-form.test.tsx`, `modules/catalog/product-creation.db.test.ts` y `e2e/productos-unificados.spec.ts`; cubrir validación, restauración, persistencia, atomicidad, autorización e idempotencia, con evidencia de layout real en los tamaños indicados. Ejecutar `npm run check` y las pruebas DB/E2E pertinentes con el entorno local disponible; documentar cualquier bloqueo y no afirmar verificaciones no ejecutadas. Evitar pruebas que solo repliquen clases CSS.

## Fuera de alcance

Cambios masivos de precios, precios por horario, descuentos, rediseño general del catálogo y publicación automática de sucursales.
