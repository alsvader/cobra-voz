# Unificación de productos e inventario: operación y compatibilidad

La migración `0032_stormy_ted_forrester.sql` es aditiva: crea `product_creation_requests`, activa RLS y agrega las restricciones de comercio, producto y clave. No actualiza productos, ofertas, sucursales, existencias, reservas ni historial. La tabla registra únicamente el hash de los datos normalizados, la clave, el comercio y el producto creado. Las solicitudes del mismo comercio y clave se serializan con un bloqueo transaccional de PostgreSQL; un reintento idéntico devuelve el mismo producto y uno distinto se rechaza. Las filas no deben borrarse durante la ventana de reintentos ni al revertir la aplicación.

La función anterior `createProduct` permanece disponible para consumidores internos existentes y crea solo el producto, como antes. La pantalla nueva usa `createProductWithBranches`: producto, categoría, ofertas, ajustes positivos y registro de idempotencia se confirman juntos. El código previo puede leer las nuevas ofertas y ajustes sin migrar datos. El cero inicial no genera ajuste porque el esquema prohíbe delta cero.

## Precio propio por sucursal en el alta

`branch_offers.price_cents_override` ya aceptaba `null` (heredar el precio base) o centavos enteros; el alta ahora lo llena dentro de la misma transacción. **No hay migración**: el esquema existente ya soporta el dato.

La herencia se guarda como `null`, nunca como una copia del precio base: si después cambia el precio base, la sucursal que hereda lo refleja y la que tiene precio propio lo conserva. Un precio propio igual al base sigue siendo explícito.

El hash idempotente solo incluye `priceCentsOverride` cuando hay precio propio. Así, un alta sin override produce exactamente el mismo JSON y el mismo `payload_hash` que antes del despliegue: un reintento de una solicitud ya registrada sigue devolviendo el mismo producto. Cualquier cambio de precio propio —incluido quitarlo o agregarlo— cambia el hash y se rechaza como `idempotency_conflict`. `creationRequestHash` en `modules/catalog/service.ts` fija esa normalización y la prueba `reintenta sin override solicitudes registradas antes del precio por sucursal` la compara contra el hash anterior.

## Precio de compra y margen

La migración `0033_producto_costo_margen.sql` es **aditiva y nullable**: agrega `products.cost_cents` y `sale_lines.unit_cost_cents`, con un `check` que admite `null` o un entero entre `0` y `99999999`. No reescribe productos, ofertas ni ventas existentes, así que todas las filas previas quedan con precio de compra desconocido y margen no calculable.

En la interfaz el precio de compra se llama **«Precio de compra»** y el precio base **«Precio de venta»**; en código y base siguen siendo `cost_cents` y `base_price_cents`.

El precio de compra es **del producto**, no de la sucursal: la sucursal solo varía el precio de venta. Por eso el mismo producto puede rendir margen distinto en cada sucursal (`margen = precio efectivo − precio de compra`) sin duplicar el dato. Es **opcional**; `null` significa «no capturado» y la ficha no muestra margen, en lugar de un cero que sería falso.

`sale_lines.unit_cost_cents` congela el precio de compra al vender. Si el proveedor lo sube después, el margen de las ventas anteriores no cambia; nunca se recalcula con el valor actual. Una venta sin precio de compra queda con `null` y tampoco inventa margen. El valor no participa en la detección de líneas `stale` de `priceLines`: cambiarlo no invalida un carrito abierto.

El precio de compra nunca sale del ámbito del comercio: `listBranchCatalog` (caja) y el menú público no lo seleccionan, y hay una prueba E2E que lo verifica. La captura acepta `0` (muestra o donación), a diferencia del precio de venta, que exige ser mayor que cero.

`creationRequestHash` omite `costCents` cuando es `null`, igual que hace con `priceCentsOverride`: un alta sin precio de compra conserva el hash de las solicitudes ya registradas, y agregar o cambiar el valor con la misma clave produce `idempotency_conflict`. La prueba `conserva el hash de las altas registradas antes del costo` lo compara contra el hash previo.

## Diagnóstico previo y posterior

Ejecutar estas consultas **solo de lectura**, en el entorno elegido y con los permisos adecuados. Comparar los resultados para cada comercio antes y después de la ventana de despliegue; considerar altas, ventas y ajustes legítimos ocurridos durante ella. No hay que crear ofertas retrospectivas.

```sql
-- Productos activos sin ninguna oferta.
select p.merchant_id, count(*) as productos_sin_asignar
from products p
where p.archived_at is null
  and not exists (select 1 from branch_offers o where o.product_id = p.id)
group by p.merchant_id;

-- Ofertas en sucursales deshabilitadas.
select o.merchant_id, count(*) as ofertas_en_sucursales_deshabilitadas
from branch_offers o join branches b on b.id = o.branch_id and b.merchant_id = o.merchant_id
where b.disabled_at is not null
group by o.merchant_id;

-- Productos con conteo mixto entre ofertas.
select merchant_id, count(*) as productos_con_conteo_mixto
from (select merchant_id, product_id from branch_offers
      group by merchant_id, product_id
      having bool_or(track_stock) and bool_or(not track_stock)) mixed
group by merchant_id;

-- Referencia global para contrastar, sin sumar existencias de sucursales.
select (select count(*) from products) as productos,
       (select count(*) from branch_offers) as ofertas,
       (select count(*) from stock_adjustments) as ajustes,
       (select count(*) from branch_offers where quantity_reserved > 0) as ofertas_con_reservas;

-- Cobertura del precio de compra tras la migración 0033.
select count(*) as productos,
       count(*) filter (where cost_cents is not null) as con_precio_de_compra,
       count(*) filter (where cost_cents is null) as sin_precio_de_compra
from products where archived_at is null;

-- Ventas con costo congelado, por origen. Las anteriores a la migración
-- quedan en null y no se recalculan.
select so.origin,
       count(*) filter (where sl.unit_cost_cents is not null) as con_costo,
       count(*) filter (where sl.unit_cost_cents is null) as sin_costo
from sale_lines sl join sale_orders so on so.id = sl.sale_order_id
group by so.origin;
```

## Secuencia controlada y reversión

No existe una bandera de activación específica para este cambio. Antes de cualquier lanzamiento debe acordarse una ventana de despliegue controlado, una persona responsable y una línea base; este documento no constituye aprobación para desplegar. Aplicar primero las migraciones, verificar su presencia y la compatibilidad de permisos, y después actualizar la aplicación. Comprobar un alta segura, menú, caja, ajustes y ruta anterior; vigilar errores y reservas. No realizar pagos reales durante la comprobación.

Si se necesita revertir, volver a la versión anterior de la aplicación manteniendo las tablas y todas las filas nuevas. La interfaz anterior seguirá leyendo los productos, ofertas y ajustes; no borrar `product_creation_requests` ni deshacer reservas o pedidos. Conservar las migraciones aplicadas para que los reintentos de la versión nueva sigan siendo idempotentes si se vuelve a activar. El inventario antiguo y las configuraciones mixtas permanecen intactos.

La migración `0033` añade columnas nullable, así que la versión anterior de la aplicación las ignora sin error. Al revertir, las ventas nuevas conservan su `unit_cost_cents`; la versión anterior simplemente no lo lee.
