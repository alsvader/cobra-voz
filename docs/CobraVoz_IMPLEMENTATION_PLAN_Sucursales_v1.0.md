# CobraVoz — Plan de implementación: sucursales

**Versión:** 1.0  
**Fecha:** 2 de diciembre de 2026  
**Estado:** Plan operativo derivado de `CobraVoz_PRD_Sucursales_v1.0.md`  
**Objetivo:** dentro del negocio activo, crear sucursales, cobrar en una y consultar el día de esa sucursal o el del negocio completo.

> **Instrucción para el agente de desarrollo:** implementa solo esta fase, en el orden de los hitos. Antes de escribir código lee `CobraVoz_PRD_Sucursales_v1.0.md`. No reabras varios negocios, cuentas Pey ni roles. No reescribas `CobraVoz_PRD_v1.0.md` ni `IMPLEMENTATION_PLAN.md` más allá de un renglón de referencia. No toques `docs/bugs.md` ni `marketing/`. La rama de código es `feat/sucursales`, creada desde `main` antes de editar. Commit y push solo si se piden. Al cerrar un hito, marca sus tareas y anota el commit en el registro de la sección 6.

## 1. Jerarquía y alcance

| Documento | Fuente de verdad de |
|---|---|
| `CobraVoz_PRD_Sucursales_v1.0.md` | Alcance SU-01–SU-06, reglas RN-SU-01–RN-SU-10 y aceptación |
| `CobraVoz_PRD_MultiNegocio_v1.0.md` | Comercio activo. Esta fase no lo cambia |
| `CobraVoz_PRD_v1.0.md` | Dinero, conciliación y voz. Sigue congelado |
| `IMPLEMENTATION_PLAN.md` | Roadmap del MVP. Este archivo no lo sustituye |
| Este plan | Secuencia de implementación de la fase 2 |

**Incluido:** sucursal «Principal» por comercio, sucursal activa por usuario y comercio, alta de otra sucursal, cobros y QR de mostrador por sucursal, totales de la sucursal y del negocio, y dos controles distintos en el encabezado.

**Excluido:** otra cuenta Pey, otra zona horaria, otro audio, borrar o mover sucursales, personal por sucursal, y tratar una sucursal como otro negocio.

**Lo que ya existe y no se reabre:** la fase 1 está en `main` (`f41890b`). `merchant_users.is_active` elige el comercio. `requireMerchantContext` y `withMerchantApi` entregan ese `merchantId`. El nombre del negocio abre `/negocios` solo si hay dos o más. Configuración tiene «Agregar negocio». Cobros, ventas y el QR de mostrador filtran por `merchant_id`. `counter_qrs.merchant_id` es único.

## 2. Forma de ejecución

- Una rama, `feat/sucursales`, desde `main`. Los hitos van en orden dentro de esa rama.
- La sucursal activa se guarda en el vínculo usuario–comercio, no en una cookie y no en el cuerpo del cobro.
- El nombre del negocio sigue cambiando de negocio. La sucursal es otra línea.
- TypeScript estricto. El nombre se valida en el servidor.
- Cada hito cierra con sus pruebas antes de pasar al siguiente.
- Al terminar, el recorrido se verifica en el navegador. Una captura de la pantalla no basta.
- El error de alta vuelve en la URL del formulario, como en varios negocios. Devolver el estado desde la acción, después de leer la sesión, deja la página en blanco.

```mermaid
flowchart TD
  session[Comercio activo] --> branch{Sucursal guardada en el vinculo}
  branch -->|valida| active[Sucursal activa]
  branch -->|ausente o ajena| principal[Principal de ese comercio]
  principal --> active
  active --> charge[Cobro y QR de mostrador]
  active --> totals[Total e historial de la sucursal]
  session --> all[Total e historial del negocio]
```

## 3. Hitos

### SU-1 — Esquema

**Meta:** cada comercio tiene al menos «Principal». Los cobros y el QR de mostrador que ya existen quedan en ella. El total del día no cambia.

**Estado actual:** no hay tabla de sucursales. `charges.merchant_id` no tiene sucursal. `counter_qrs.merchant_id` es único (`counter_qrs_merchant_id_key`).

**Tareas**

- [x] Crear `branches`: `id`, `merchant_id`, `name`, fechas. Unicidad de (`id`, `merchant_id`) para poder exigir que un cobro y su sucursal sean del mismo comercio.
- [x] Nombre de 2 a 80 caracteres, recortado. Índice único de `merchant_id` más `lower(btrim(name))` para que «Principal» y «principal» no coexistan en el mismo comercio.
- [x] En `merchant_users`, agregar `branch_id` que apunte a una sucursal de ese mismo `merchant_id`. Es la sucursal activa de ese usuario en ese comercio.
- [x] En `charges`, agregar `branch_id` obligatorio. La pareja (`branch_id`, `merchant_id`) referencia `branches` (`id`, `merchant_id`).
- [x] En `counter_qrs`, agregar `branch_id` obligatorio y único. Quitar la unicidad de `merchant_id`. El comercio se conserva en la fila para no reescribir el resto de las lecturas en este hito, pero el código fijo pasa a ser uno por sucursal.
- [x] Generar la migración con `npm run db:generate` y completarla a mano: por cada comercio, insertar la sucursal «Principal»; apuntar sus cobros y su QR de mostrador a ella; guardar ese `branch_id` en cada `merchant_users` del comercio.
- [x] `insertNewMerchant` e `insertAdditionalMerchant` crean «Principal» y dejan el vínculo apuntando a ella. Un comercio nuevo no puede quedar sin sucursal.

**Gate:** `npm run db:migrate` aplica la migración. Un comercio que ya tenía cobros y QR los sigue teniendo, ahora en «Principal». Dos sucursales del mismo comercio no pueden llamarse igual salvo por mayúsculas. Un cobro no puede apuntar a la sucursal de otro comercio.

### SU-2 — Sucursal activa en la sesión

**Meta:** el servidor resuelve la sucursal del comercio activo. El cliente no la elige en un cobro ni en una consulta.

**Estado actual:** `findMerchantIdForUser` devuelve el comercio activo. Nada resuelve una sucursal.

**Tareas**

- [x] Nueva lectura, junto a `modules/identity/merchant-access.ts`: la sucursal guardada en el vínculo del usuario y del comercio activo. Si falta o no pertenece a ese comercio, usar «Principal» de ese comercio y guardarla.
- [x] `MerchantContext` puede incluir `branchId` además de `merchantId`. Las rutas de cobro y venta siguen sin leer una sucursal del cuerpo ni de la URL.
- [x] Cambiar de negocio no hace falta tocarlo: el otro vínculo ya tiene su propia sucursal activa. Al volver, se restaura.
- [x] Pruebas: con «Principal» y otra sucursal se devuelve la guardada; si el guardado apunta a otro comercio, se corrige a «Principal»; el usuario del negocio B no resuelve una sucursal del negocio A.

**Gate:** las pruebas de identidad pasan. Crear un cobro sigue usando el comercio de la sesión.

### SU-3 — Alta, cobro y QR

**Meta:** se puede crear otra sucursal en el negocio activo. Un cobro nuevo y el QR de mostrador quedan en la sucursal activa.

**Tareas**

- [x] Alta en una transacción: el nombre cumple `merchantNameSchema`; no repite otro nombre del mismo comercio; inserta la sucursal; deja el `branch_id` del vínculo en la nueva. No crea usuario ni comercio ni toca la cuenta Pey.
- [x] Si el nombre se repite, no inserta. El mensaje es distinto del de 2 a 80 caracteres: esa sucursal ya existe en el negocio.
- [x] El error de alta redirige a `/sucursales/nuevo` con `error` y `nombre` en la query. No devuelve el estado desde la acción.
- [x] En `modules/charges/service.ts`, el `insert` de `charges` guarda el `branchId` resuelto en SU-2. Una sucursal ajena o inactiva que venga en el cuerpo se ignora.
- [x] `ensureCounterQr` busca y crea el QR por `branch_id`, no por comercio. El conflicto pasa de `counterQrs.merchantId` a `counterQrs.branchId`. El QR que ya estaba en «Principal» no se vuelve a pedir a Pey.
- [x] Pagos, avisos y enlaces siguen colgando del cobro. El webhook no recibe una sucursal: la hereda del cobro.
- [x] Pruebas: el alta no crea comercio; la nueva queda activa; «Principal» conserva sus cobros; un cobro nuevo lleva la sucursal activa; el segundo QR no pisa el de «Principal»; el nombre repetido no inserta.

**Gate:** las pruebas de alta, cobro y mostrador pasan. Un fallo a la mitad no deja el vínculo apuntando a una sucursal que no se insertó.

### SU-4 — Pantallas

**Meta:** con una sucursal la app se ve como hoy. Con dos o más, la sucursal es otra línea y los totales se pueden ver por sucursal o por negocio.

**Rutas:** agregar a `ROUTES` y a `PRIVATE_PATH_PREFIXES` en `lib/routes.ts`.

- `/sucursales` — sucursales del comercio activo, la activa marcada y «Agregar sucursal».
- `/sucursales/nuevo` — un campo de nombre y confirmar. Al guardar, redirige a `/inicio`.

**Tareas**

- [x] El nombre del negocio no cambia de comportamiento. Sigue en `MerchantNameControl`.
- [x] Control nuevo, debajo de ese nombre, en Inicio, Ventas y Mostrador. Con una sucursal no se renderiza. Con dos o más muestra el nombre activo y enlaza a `/sucursales`.
- [x] En Configuración, el enlace «Agregar sucursal» lleva a `/sucursales/nuevo?desde=/configuracion` aunque solo exista «Principal». Configuración no edita el nombre de la sucursal ni la cuenta Pey.
- [x] Elegir otra sucursal guarda el `branch_id` del vínculo y vuelve al origen. Si el origen es `/cobro` o el detalle `/ventas/[id]`, abre `/inicio`. El cobro no se cierra ni cambia de sucursal.
- [x] Inicio y Ventas, por defecto, filtran total, recientes e historial por la sucursal activa. Con dos o más, una vía «Todo el negocio» quita ese filtro y mantiene el `merchant_id`. Los periodos y las diez filas de Ventas no cambian. Con una sola sucursal esa vía no aparece.
- [x] Mostrador muestra el QR de la sucursal activa.
- [x] Actualizar `lib/routes.test.ts`: `/sucursales` y `/sucursales/nuevo` son privadas. Desde `/cobro`, el destino del cambio es `/inicio`.

**Gate:** con un comercio y solo «Principal», Inicio no muestra la palabra «Principal» ni un selector de sucursal, y el nombre del negocio sigue siendo texto si la cuenta tiene un solo negocio.

### SU-5 — Aceptación en el navegador

**Meta:** recorrer los nueve criterios del PRD con una cuenta local.

**Tareas**

- [x] Un comercio que ya opera entra a Inicio igual que antes. El total y el QR de mostrador siguen ahí. «Principal» no se ve.
- [x] Configuración muestra «Agregar sucursal». El nombre, el audio y la cuenta receptora siguen siendo del negocio.
- [x] Al crear la segunda, Inicio muestra su nombre, el historial vacío y un QR de mostrador distinto. «Principal» aparece en la lista.
- [x] Un cobro en la segunda no sale en «Principal». «Todo el negocio» suma las dos cuando el pago está conciliado. La zona del día sigue siendo la del comercio.
- [x] Con un cobro abierto, cambiar de sucursal abre Inicio. El cobro sigue en la sucursal de origen.
- [x] Con dos negocios, las sucursales y los totales de uno no aparecen en el otro. Cambiar de negocio restaura la sucursal que ese negocio tenía activa.
- [x] El nombre del negocio sigue abriendo el cambio de negocio. La línea de sucursal solo sale en el negocio que tiene dos o más, y su lista no mezcla el otro negocio.
- [x] Un nombre repetido muestra el error y no crea la sucursal. Una sucursal de otro comercio en el cuerpo no recibe el cobro.

**Gate:** los nueve criterios quedan vistos en el navegador. Si uno falla, se corrige y se vuelve a recorrer antes de dar la fase por cerrada.

## 4. Orden

SU-1 → SU-2 → SU-3 → SU-4 → SU-5. No se pinta la línea de sucursal antes de que la base sepa guardar «Principal» y la sucursal activa.

No hay un PR por hito salvo que se pida. La fase entra junta en `feat/sucursales`.

## 5. Pruebas que no se negocian

- Migración: cobros y QR previos quedan en «Principal». El total del día no se parte.
- Restricciones: nombre repetido en el comercio; cobro con sucursal de otro comercio; dos QR para la misma sucursal.
- Resolución: sucursal guardada, fallback a «Principal», aislamiento entre negocios.
- Alta: sin comercio nuevo, la nueva queda activa, «Principal» conserva sus cobros.
- Cobro: el `branch_id` sale de la sesión. El cuerpo no lo impone.
- QR: el de «Principal» no se regenera al crear otra sucursal.
- Rutas: `/sucursales` es privada. Desde `/cobro`, el cambio abre `/inicio`.
- Encabezado: una sucursal no muestra selector. Dos negocios siguen usando el control de negocio.

## 6. Registro

Cada hito empieza en Pendiente. Al cerrarlo, la fila pasa a Hecho y se anota el commit. Este documento es el registro de la fase.

| Hito | Estado | Commit | Notas |
|---|---|---|---|
| SU-1 Esquema | Hecho | este commit | Migración `0011_branches_principal`. |
| SU-2 Sesión | Hecho | este commit | La sucursal activa sale del vínculo. |
| SU-3 Alta, cobro y QR | Hecho | este commit | El cobro y el QR usan la sucursal de la sesión. |
| SU-4 Pantallas | Hecho | este commit | Dos controles. «Agregar sucursal» en Configuración. |
| SU-5 Navegador | Hecho | este commit | Negocio Dos tiene Principal y Centro. Negocio Uno no muestra la línea y conserva su cobro. |

## 7. Control de cambios

Este plan no reabre la fase 1. `CobraVoz_IMPLEMENTATION_PLAN_MultiNegocio_v1.0.md` sigue siendo el registro de varios negocios. `IMPLEMENTATION_PLAN.md` sigue siendo el roadmap del MVP.

## 8. Posterior al cierre

COBRAVOZ-10, en `main` (`bbcde9c`), agregó editar el nombre desde la lista y deshabilitar una sucursal sin borrarla. La inicial se marca con `is_initial` y deja de identificarse por el texto «Principal». Si la deshabilitada es la activa, la sesión pasa a la habilitada más antigua. Con una habilitada y otra deshabilitada, el encabezado sigue abriendo `/sucursales`. El corte de todo el negocio sigue contando solo las habilitadas. Los hitos de la tabla no se reabren.
