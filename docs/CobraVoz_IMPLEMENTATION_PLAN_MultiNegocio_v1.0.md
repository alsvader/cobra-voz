# CobraVoz — Plan de implementación: varios negocios

**Versión:** 1.0  
**Fecha:** 2 de diciembre de 2026  
**Estado:** Plan operativo derivado de `CobraVoz_PRD_MultiNegocio_v1.0.md`  
**Objetivo:** con la misma cuenta, crear otro negocio, elegir el activo y operar cobros y ventas solo de ese negocio.

> **Instrucción para el agente de desarrollo:** implementa solo esta fase, en el orden de los hitos. Antes de escribir código lee `CobraVoz_PRD_MultiNegocio_v1.0.md`. No implementes sucursales. No reescribas `CobraVoz_PRD_v1.0.md` ni este plan del MVP en `IMPLEMENTATION_PLAN.md`. No toques `docs/bugs.md` ni `marketing/`. La rama de código es `feat/multi-negocio`, creada desde `main` antes de editar. Commit y push solo si se piden. Al cerrar un hito, marca sus tareas y anota el commit en el registro de la sección 6.

## 1. Jerarquía y alcance

| Documento | Fuente de verdad de |
|---|---|
| `CobraVoz_PRD_MultiNegocio_v1.0.md` | Alcance MN-01–MN-05, reglas RN-MN-01–RN-MN-10 y aceptación |
| `CobraVoz_PRD_v1.0.md` | Dinero, conciliación, voz y cuenta Pey compartida. Sigue congelado |
| `CobraVoz_PRD_Sucursales_v1.0.md` | Fase 2. No se implementa aquí |
| `IMPLEMENTATION_PLAN.md` | Roadmap del MVP. Este archivo no lo sustituye |
| Este plan | Secuencia de implementación de la fase 1 |

**Incluido:** quitar la unicidad de un usuario por comercio, guardar un comercio activo en el servidor, alta de otro negocio sin otra cuenta, cambio de negocio, nombre único dentro de la cuenta y aislamiento de cobros, ventas, QR de mostrador, nombre, zona horaria y audio.

**Excluido:** sucursales, una cuenta Pey distinta por negocio, invitar personas, roles, borrar o transferir un negocio, mover un cobro de un negocio a otro, y dos cobros visibles a la vez.

**Lo que ya existe y no se reabre:** `/registro` crea el usuario, el primer comercio, sus preferencias y el vínculo. Todos los comercios copian la cuenta de `sharedBankAccountId` (`PEY_BANK_ACCOUNT_ID`, o `local-demo-account` si el simulador está permitido). Inicio, Ventas, Configuración, Mostrador y Cobro leen un solo `merchantId` desde `requireMerchantContext` y `withMerchantApi`. Ese id no sale del cuerpo ni de la URL.

## 2. Forma de ejecución

- Una rama, `feat/multi-negocio`, desde `main`. Los hitos van en orden dentro de esa rama.
- El comercio activo es una columna del vínculo, no una cookie y no un campo que el cliente imponga en cobros o ventas.
- TypeScript estricto. La validación del nombre sigue en el servidor.
- Cada hito cierra con sus pruebas antes de pasar al siguiente.
- Al terminar, el recorrido se verifica en el navegador. Una captura de la pantalla no basta.

```mermaid
flowchart TD
  session[getUser] --> memberships[Membresias del usuario]
  memberships --> active{Hay una activa}
  active -->|si| context[merchantId activo]
  active -->|no| oldest[La mas antigua y se marca activa]
  oldest --> context
  context --> screens[Inicio Ventas Configuracion Mostrador Cobro]
```

## 3. Hitos

### MN-1 — Esquema

**Meta:** una cuenta puede tener varios comercios y solo uno activo. Las filas actuales siguen entrando a su único comercio.

**Estado actual:** en `adapters/db/schema/merchants.ts`, `merchant_users.user_id` es único (`merchant_users_user_id_key`). `merchant_id` no lo es. No existe sucursal ni comercio activo.

**Tareas**

- [x] En `merchant_users`, quitar `.unique("merchant_users_user_id_key")` de `user_id`.
- [x] Agregar unicidad de (`user_id`, `merchant_id`).
- [x] Agregar `is_active boolean not null default false`.
- [x] Agregar un índice único parcial sobre `user_id` donde `is_active` es verdadero. Así la base rechaza dos activos del mismo usuario.
- [x] Generar la migración con `npm run db:generate` y revisarla. El SQL debe borrar `merchant_users_user_id_key`, crear el par único, agregar la columna y el índice parcial.
- [x] En esa migración, dejar `is_active = true` en las filas que ya existen. Hoy hay una por usuario.
- [x] En `scripts/db/seed.ts`, insertar el vínculo demo con `is_active: true` y apuntar el `onConflict` al par usuario–comercio.
- [x] `insertNewMerchant` en `modules/identity/register.ts` deja el primer vínculo activo. `/registro` no pide otro correo ni cambia su formulario.

**Gate:** `npm run db:migrate` aplica la migración en local. Una cuenta que ya existía conserva su comercio y queda activa. Insertar dos vínculos del mismo usuario con comercios distintos pasa. Repetir el par, o marcar dos activos, falla por la restricción.

### MN-2 — Comercio activo en la sesión

**Meta:** `findMerchantIdForUser` devuelve el comercio activo. Login, las páginas y la API siguen recibiendo un solo `merchantId`, ya resuelto.

**Estado actual:** `modules/identity/merchant-access.ts` hace `where user_id = ? limit 1`. `app/(auth)/acceso/actions.ts` cierra la sesión si esa función devuelve `null`. `modules/identity/session.ts` arma `MerchantContext` con `userId`, `email` y `merchantId`. `withMerchantApi` rechaza la mutación de otro origen y no lee un comercio del cuerpo.

**Tareas**

- [x] Cambiar `findMerchantIdForUser` para leer la fila con `is_active`. Si no hay ninguna y sí hay membresías, usar el comercio más antiguo (`created_at`, y `id` como desempate) y marcarlo activo en la misma operación.
- [x] Sin membresías, seguir devolviendo `null`. El login conserva el error `no_merchant` y el cierre de sesión.
- [x] No ampliar el contrato de `MerchantContext`. El `merchantId` es el activo.
- [x] No aceptar `merchantId` en el cuerpo de cobros, ventas, preferencias, voz ni `PATCH /api/merchant`. Esas rutas siguen usando el de la sesión.
- [x] Actualizar `modules/identity/identity.db.test.ts`: con dos vínculos se resuelve el activo; sin activo, el más antiguo queda marcado y se devuelve; sin comercio, `null`; el usuario A no resuelve el comercio del usuario B.

**Gate:** las pruebas de identidad pasan. Una petición de cobro o de ventas con el id de otro comercio en el cuerpo sigue operando el activo, o rechaza el cuerpo si el esquema ya es estricto. No lee ni escribe en el otro comercio.

### MN-3 — Alta del segundo negocio y nombre único

**Meta:** desde la sesión se crea otro comercio, sin usuario de Auth, y queda activo. Dos negocios de la misma cuenta no comparten nombre.

**Tareas**

- [x] Nueva función de alta adicional, junto a `insertNewMerchant`, que no llama a `createConfirmedUser` ni envía correo.
- [x] En una transacción: validar el nombre con `merchantNameSchema` (2 a 80, recortado); rechazar si otro comercio de esa cuenta tiene el mismo `lower(btrim(name))`; insertar `merchants`, `merchant_preferences` y `merchant_users`; copiar `sharedBankAccountId`; poner `is_active = false` en los vínculos anteriores de ese usuario y `true` en el nuevo.
- [x] El orden del cambio de activo importa: primero se apaga el anterior y después se enciende el nuevo, para no chocar con el índice parcial.
- [x] Si `sharedBankAccountId` devuelve `null`, no se inserta nada. El mismo criterio que el alta pública.
- [x] Zona `America/Mexico_City` y audio activado, como el primer comercio.
- [x] El mismo nombre en otra cuenta sí se acepta.
- [x] `updateMerchantName` en `modules/merchant/service.ts` aplica la misma comparación contra los otros comercios de la cuenta. Renombrar al nombre del hermano falla. La cuenta Pey no se escribe.
- [x] Mensajes distintos: el texto de 2 a 80 cuando el nombre no cumple, y uno que diga que esa cuenta ya tiene un negocio con ese nombre cuando el choque es de duplicado.
- [x] Pruebas de base: el alta no crea fila en `auth.users`; copia la cuenta Pey; el nuevo queda activo y el anterior no; los cobros del anterior siguen en su `merchant_id`; el nombre repetido no inserta; renombrar al nombre hermano falla; el mismo nombre en otra cuenta pasa.

**Gate:** las pruebas de alta y de renombre pasan. Un fallo a la mitad no deja dos activos ni un comercio sin vínculo.

### MN-4 — Pantallas

**Meta:** con un negocio no hay selector. Con dos o más, el nombre abre la lista. Crear o cambiar deja el negocio elegido como activo.

**Rutas:** agregar a `ROUTES` y a `PRIVATE_PATH_PREFIXES` en `lib/routes.ts`, para que el proxy las trate como privadas.

- `/negocios` — lista de los comercios de la cuenta, el activo marcado y la acción «Agregar negocio».
- `/negocios/nuevo` — un campo de nombre y confirmar.

**Tareas**

- [x] Server Action de alta: llama a la función de MN-3 y, si sale bien, redirige a `/inicio`.
- [x] Server Action de cambio: recibe el id y un destino de regreso. Activa el comercio solo si el usuario es miembro. Si el id no es de la cuenta, no cambia el activo.
- [x] El destino de regreso pasa por `sanitizeNextPath`. Si el origen es `/cobro` o el detalle `/ventas/[id]`, el destino es `/inicio`. En Inicio, Ventas, Configuración y Mostrador se vuelve a esa pantalla.
- [x] El cambio no cierra el cobro, no llama a Pey y no mueve el `merchant_id` del cobro.
- [x] Control compartido con el nombre del activo. Con un solo negocio es texto. Con dos o más es un enlace a `/negocios`.
- [x] Colocarlo en el encabezado de `app/(aplicacion)/inicio/page.tsx`, donde hoy el nombre es un párrafo.
- [x] Colocarlo en `app/(aplicacion)/ventas/page.tsx`, junto al título «Ventas». El título de la página sigue siendo «Ventas».
- [x] Colocarlo en el encabezado de `app/(aplicacion)/configuracion/page.tsx`. El título sigue siendo «Configuración».
- [x] Con un solo negocio el nombre no abre la lista. Configuración muestra «Agregar negocio», que lleva a `/negocios/nuevo`, para poder crear el segundo.
- [x] Configuración sigue editando el nombre y el audio del activo. La cuenta receptora sigue en solo lectura, con el texto de que CobraVoz la configura.
- [x] Mostrador y Cobro no ganan un selector propio. Muestran los datos del activo porque leen la sesión.
- [x] Actualizar `lib/routes.test.ts` para que `/negocios` y `/negocios/nuevo` sean rutas privadas y un `siguiente` hacia ellas sea válido.

**Gate:** con un comercio, el nombre de Inicio no es un enlace. La prueba de layout que busca el nombre en `/inicio` y `/configuracion` sigue encontrándolo.

### MN-5 — Aceptación en el navegador

**Meta:** recorrer los ocho criterios del PRD con una cuenta real del entorno local.

**Tareas**

- [x] Una cuenta nueva en `/registro` entra a Inicio con su primer negocio. El nombre no abre selector.
- [x] Desde la sesión se crea un segundo negocio sin otro correo. Inicio muestra el nombre nuevo y el total del día vacío.
- [x] Al volver al primero, reaparecen sus cobros, su total y su QR de mostrador. Los del segundo no se mezclan.
- [x] Editar el nombre o el audio de uno no cambia el otro. Un nombre repetido en la cuenta muestra el error y no guarda.
- [x] Con la pantalla de un cobro abierta, cambiar de negocio abre Inicio del elegido. Al regresar al negocio de origen, el cobro sigue ahí y no quedó cerrado ni movido.
- [x] Cerrar sesión y volver a entrar abre el último negocio activo.
- [x] Pedir el cambio con el id de un comercio ajeno no lo activa. Las ventas y el cobro siguen en el activo.
- [x] Los dos negocios quedan con la misma cuenta Pey del servidor. Configuración no ofrece cambiarla.
- [x] Probar también el vacío del segundo negocio, el error de nombre duplicado y la vuelta desde `/cobro`.

**Gate:** los ocho criterios quedan vistos en el navegador. Si uno falla, se corrige y se vuelve a recorrer antes de dar la fase por cerrada.

## 4. Orden

MN-1 → MN-2 → MN-3 → MN-4 → MN-5. No se salta el esquema: la pantalla no puede elegir un activo que la base todavía no sabe guardar.

No hay un PR por hito salvo que se pida. La fase entra junta en `feat/multi-negocio`.

## 5. Pruebas que no se negocian

- Restricciones: par repetido y dos `is_active` del mismo usuario.
- Resolución: activo, fallback al más antiguo, cuenta sin comercio, aislamiento entre cuentas.
- Alta: sin usuario nuevo, cuenta Pey copiada, un solo activo, cobros del anterior intactos, nombre repetido sin insert.
- Renombre: choque dentro de la cuenta, mismo nombre en otra cuenta, cuenta Pey sin cambios.
- Rutas: `/negocios` es privada. El cambio con id ajeno no activa. Desde `/cobro`, el destino es `/inicio`.
- Regresión: `PATCH /api/merchant` y las rutas de cobro y ventas siguen usando el `merchantId` de la sesión.

## 6. Registro

Cada hito empieza en Pendiente. Al cerrarlo, la fila pasa a Hecho y se anota el commit. Este documento es el registro de la fase.

| Hito | Estado | Commit | Notas |
|---|---|---|---|
| MN-1 Esquema | Hecho | este commit | Migración `0010_merchant_users_active`. Filas previas quedan activas. |
| MN-2 Sesión | Hecho | este commit | `findMerchantIdForUser` devuelve el activo o el más antiguo. |
| MN-3 Alta y nombre | Hecho | este commit | Alta sin usuario nuevo. El renombre rechaza el nombre repetido en la cuenta. |
| MN-4 Pantallas | Hecho | este commit | Lista, alta y nombre en Inicio, Ventas y Configuración. |
| MN-5 Navegador | Hecho | este commit | Cuenta local de prueba: el segundo negocio nace vacío, el cobro sigue en el primero, cambiar desde un cobro abre Inicio y al volver a entrar queda el último activo. |

## 7. Control de cambios

Este plan no abre la fase 2. `CobraVoz_PRD_Sucursales_v1.0.md` espera a que el comercio activo de esta fase exista. `IMPLEMENTATION_PLAN.md` sigue siendo el roadmap del MVP.

## 8. Posterior al cierre

COBRAVOZ-10, en `main` (`bbcde9c`), agregó editar el nombre desde la lista y deshabilitar un negocio sin borrarlo. Si el deshabilitado es el activo, la sesión pasa al habilitado más antiguo. Con uno habilitado y otro deshabilitado, el encabezado sigue abriendo `/negocios`. Los hitos de la tabla no se reabren.
