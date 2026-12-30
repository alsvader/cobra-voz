# Unificación de productos e inventario: operación y compatibilidad

La migración `0032_stormy_ted_forrester.sql` es aditiva: crea `product_creation_requests`, activa RLS y agrega las restricciones de comercio, producto y clave. No actualiza productos, ofertas, sucursales, existencias, reservas ni historial. La tabla registra únicamente el hash de los datos normalizados, la clave, el comercio y el producto creado. Las solicitudes del mismo comercio y clave se serializan con un bloqueo transaccional de PostgreSQL; un reintento idéntico devuelve el mismo producto y uno distinto se rechaza. Las filas no deben borrarse durante la ventana de reintentos ni al revertir la aplicación.

La función anterior `createProduct` permanece disponible para consumidores internos existentes y crea solo el producto, como antes. La pantalla nueva usa `createProductWithBranches`: producto, categoría, ofertas, ajustes positivos y registro de idempotencia se confirman juntos. El código previo puede leer las nuevas ofertas y ajustes sin migrar datos. El cero inicial no genera ajuste porque el esquema prohíbe delta cero.

## Precio propio por sucursal en el alta

`branch_offers.price_cents_override` ya aceptaba `null` (heredar el precio base) o centavos enteros; el alta ahora lo llena dentro de la misma transacción. **No hay migración**: el esquema existente ya soporta el dato.

La herencia se guarda como `null`, nunca como una copia del precio base: si después cambia el precio base, la sucursal que hereda lo refleja y la que tiene precio propio lo conserva. Un precio propio igual al base sigue siendo explícito.

El hash idempotente solo incluye `priceCentsOverride` cuando hay precio propio. Así, un alta sin override produce exactamente el mismo JSON y el mismo `payload_hash` que antes del despliegue: un reintento de una solicitud ya registrada sigue devolviendo el mismo producto. Cualquier cambio de precio propio —incluido quitarlo o agregarlo— cambia el hash y se rechaza como `idempotency_conflict`. `creationRequestHash` en `modules/catalog/service.ts` fija esa normalización y la prueba `reintenta sin override solicitudes registradas antes del precio por sucursal` la compara contra el hash anterior.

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
```

## Secuencia controlada y reversión

No existe una bandera de activación específica para este cambio. Antes de cualquier lanzamiento debe acordarse una ventana de despliegue controlado, una persona responsable y una línea base; este documento no constituye aprobación para desplegar. Aplicar primero la migración, verificar su presencia y la compatibilidad de permisos, y después actualizar la aplicación. Comprobar un alta segura, menú, caja, ajustes y ruta anterior; vigilar errores y reservas. No realizar pagos reales durante la comprobación.

Si se necesita revertir, volver a la versión anterior de la aplicación manteniendo la tabla y todas las filas nuevas. La interfaz anterior seguirá leyendo los productos, ofertas y ajustes; no borrar la tabla ni deshacer reservas o pedidos. Conservar la migración aplicada para que los reintentos de la versión nueva sigan siendo idempotentes si se vuelve a activar. El inventario antiguo y las configuraciones mixtas permanecen intactos.
