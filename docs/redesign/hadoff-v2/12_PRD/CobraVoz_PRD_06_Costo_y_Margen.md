# PRD: precio de compra y margen por producto

Estado: **implementado**. Migración `0033_producto_costo_margen.sql`.

## Problema y objetivo

El catálogo solo registraba el precio de venta. Sin el precio de compra, el comerciante no puede saber cuánto gana realmente con cada producto ni detectar los que vende con pérdida. El objetivo es capturar ese precio de compra en el alta y en la edición, y mostrar el margen resultante en la ficha del producto, sin filtrar información sensible al menú público ni a la caja.

## Decisiones

| Tema | Decisión |
|---|---|
| Ubicación | En el producto (`products.cost_cents`), no en la oferta |
| Margen histórico | Precio de compra congelado en `sale_lines.unit_cost_cents` al vender |
| Obligatoriedad | Opcional; `null` = margen desconocido |
| Dónde se muestra | Ficha del producto, por sucursal |
| Venta con pérdida | Permitida, con aviso visual |

El precio de compra es del producto porque la sucursal solo varía el precio de venta. Un mismo producto con precio de compra $30 se muestra con margen $20 en una sucursal que cobra $50 y $35.50 en otra que cobra $65.50, sin duplicar el dato.

## Modelo de datos

```
products.cost_cents        integer null    -- precio de compra; null = no capturado
sale_lines.unit_cost_cents integer null    -- precio de compra congelado al vender
```

Ambas columnas tienen un `check` que admite `null` o un entero entre `0` y `99999999`. La migración es aditiva y nullable: no reescribe filas existentes, que quedan con precio de compra desconocido.

## Reglas

**Captura.** El precio de compra es opcional. Vacío significa «no capturado» y no bloquea el alta. Con valor, debe ser un importe en pesos con hasta dos decimales; a diferencia del precio de venta, **acepta `0`** (muestra, donación o producto que el negocio no compra). Se valida en el cliente, en la acción y en el servicio.

**Margen.** `margen = precio efectivo − precio de compra`, y el porcentaje es `margen / precio × 100` redondeado a entero. El precio efectivo es el override de la sucursal o, en su defecto, el precio de venta. Sin precio de compra no hay margen: se muestra la invitación a capturarlo, nunca un cero.

**Pérdida.** Un precio de compra mayor que el de venta se acepta: vender con pérdida puede ser una decisión legítima (liquidación). El margen se muestra en negativo con tono de advertencia y una frase que lo explica.

**Histórico.** `sale_lines.unit_cost_cents` se escribe al crear la venta. Cambiar el precio de compra del producto después no altera el margen de las ventas anteriores. Una venta registrada sin precio de compra queda con `null` y no se recalcula retroactivamente.

**Aislamiento.** El precio de compra nunca se expone fuera del comercio. `listBranchCatalog` (caja) y `getPublicMenu` no lo seleccionan. Hay una prueba E2E que verifica que el menú público no lo contiene.

**Idempotencia.** `creationRequestHash` omite `costCents` cuando es `null`, igual que con `priceCentsOverride`. Un alta sin precio de compra conserva el hash de las solicitudes ya registradas; agregar o cambiar el valor con la misma clave produce `idempotency_conflict`.

## Interfaz

**Alta y edición** (`components/catalog/product-form.tsx`). Campo «Precio de compra (opcional)» **antes** del «Precio de venta», con sufijo MXN y la ayuda «Lo que te cuesta comprarlo. Solo lo ves tú; con esto calculamos tu margen». Un valor inválido bloquea el guardado y anuncia el error; vacío no bloquea.

**Nombres visibles.** La interfaz dice «Precio de compra» para `cost_cents` y «Precio de venta» para `base_price_cents`. Los identificadores del dominio (`costCents`, `basePriceCents`) no cambian: el renombre es solo de copia, para no romper el contrato ni la base. El control de sucursal dice «Usar el precio de venta».

**Listado e inventario** (`components/catalog/product-catalog.tsx`). Cuando muestran el precio base dicen «Precio de venta». Con una sucursal activa la columna dice «Precio» porque muestra el precio efectivo de esa sucursal, que puede ser un override. El listado nunca muestra el precio de compra ni el margen.

**Ficha** (`app/(aplicacion)/productos/[id]/page.tsx`). Bajo el encabezado de cada oferta: «Precio de compra $30.00 · Margen $20.00 (40 %)». Con pérdida, el margen usa el tono de advertencia y se agrega «El precio de compra es mayor que el de venta en {sucursal}». Sin precio de compra, solo la invitación.

## Criterios de aceptación

- Alta con precio de venta $50 y precio de compra $30: la ficha muestra margen $20.00 (40 %).
- La misma alta con una sucursal a $65.50 muestra margen $35.50 (54 %) con el mismo precio de compra.
- Precio de compra vacío no bloquea el alta y la ficha no muestra margen.
- Precio de compra `0` se acepta; negativo, con más de dos decimales o superior a $999,999.99 se rechaza sin escribir nada.
- Cambiar el precio de compra del producto no modifica el margen de las ventas ya registradas.
- El precio de compra no aparece en el menú público ni en el catálogo de caja.
- Un reintento idéntico de un alta previa al cambio devuelve el mismo producto; cambiar el valor con la misma clave da conflicto.

## Pruebas

| Archivo | Cubre |
|---|---|
| `modules/catalog/margin.test.ts` | Cálculo de margen, pérdida, falta de precio de compra, precio cero |
| `modules/catalog/product-cost.db.test.ts` | Persistencia, límites, margen por sucursal, edición, hash previo, precio congelado |
| `components/catalog/product-form.test.tsx` | Precio de compra opcional, inválido, cero, edición y orden compra→venta |
| `e2e/productos-unificados.spec.ts` | Alta con precio de compra, margen por sucursal, valor ausente del menú público |

## Fuera de alcance

Compras y proveedores, costo promedio ponderado, historial de precios de compra, reporte de utilidad por periodo y margen en el listado de productos.
