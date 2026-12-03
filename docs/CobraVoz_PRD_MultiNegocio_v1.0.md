# CobraVoz — PRD: un usuario con varios negocios

**Versión:** 1.0  
**Estado:** PROPUESTO  
**Fase:** 1 de 2  
**Producto:** CobraVoz  
**Fecha:** 2 de diciembre de 2026  
**Idioma:** Español de México (`es-MX`)  
**Relación:** este documento abre la exclusión «múltiples negocios» del PRD v1. No modifica ese archivo. La fase 2 está en `CobraVoz_PRD_Sucursales_v1.0.md` y no se construye antes que esta.

> **Nota de estado 2026-12-03.** Esta fase ya está en el código. El estado de los hitos está en `docs/CobraVoz_IMPLEMENTATION_PLAN_MultiNegocio_v1.0.md`. Este PRD no se reescribe.

## 1. Decisión de orden

Se construye primero esta fase. El comercio ya separa ventas, QR, nombre, zona horaria y audio. Un segundo negocio reutiliza esa frontera: la sesión elige un comercio activo y el resto de las consultas sigue filtrando por `merchant_id`.

Las sucursales parten el cobro, el total del día y el QR de mostrador. Hacerlas primero dejaría intacta la necesidad de otra cuenta para el segundo negocio.

## 2. Qué hace el producto hoy

El alta en `/registro` crea, en una sola transacción, el usuario de Auth, una fila en `merchants`, sus preferencias y un vínculo en `merchant_users`.

`merchant_users.user_id` es único (`merchant_users_user_id_key`). Un segundo vínculo del mismo usuario no cabe. `findMerchantIdForUser` lee una sola fila (`limit 1`) y ese `merchantId` alimenta Inicio, Ventas, Configuración, Mostrador y Cobro mediante `requireMerchantContext()`.

Para operar Negocio A y Negocio B hace falta otra cuenta, otro correo y otra contraseña. Los dos comercios quedan aislados, pero la persona no puede pasar de uno a otro sin cerrar sesión.

El PRD v1 deja fuera «múltiples negocios» y «múltiples cuentas receptoras». Este documento levanta solo la primera exclusión. Todos los comercios, nuevos y actuales, siguen copiando `PEY_BANK_ACCOUNT_ID` del servidor. El comerciante no elige ni cambia la cuenta receptora.

## 3. Problema

Una persona con dos negocios distintos tiene que mantener dos sesiones. Olvida en cuál entró, duplica el correo y no puede comparar el día de cada uno sin salir de la app.

Eso es distinto de un mismo negocio con dos locales. Ese caso es la fase 2. Modelarlo aquí como dos comercios partiría el nombre, la zona horaria y las preferencias de audio de un negocio que en la realidad es uno solo.

## 4. Objetivo

Con la misma cuenta, el comerciante crea otro negocio, elige cuál está activo y opera cobros y ventas solo de ese negocio.

### Criterios de éxito

- Crear el segundo negocio no pide otro correo ni otra contraseña.
- Inicio, Ventas, Configuración, Mostrador y Cobro muestran únicamente el negocio activo.
- Un cobro, un pago, un QR de mostrador o una preferencia del negocio A no aparece ni se modifica desde el negocio B.
- El `merchant_id` que usa el servidor sale de la membresía y del negocio activo guardados en el servidor. El cliente no lo elige en el cuerpo de un cobro ni de una consulta.
- Una cuenta que hoy tiene un solo negocio sigue entrando a ese negocio, sin un paso extra.
- La cuenta receptora Pey sigue siendo la del servidor en todos los negocios.

## 5. Alcance

| ID | Capacidad |
|---|---|
| MN-01 | Alta de otro negocio desde la sesión ya iniciada |
| MN-02 | Lista de los negocios de la cuenta y marca del que está activo |
| MN-03 | Cambio de negocio activo |
| MN-04 | Aislamiento de cobros, ventas, QR de mostrador, nombre, zona horaria y audio |
| MN-05 | Cuentas actuales de un solo negocio siguen funcionando igual |

El nombre de un negocio nuevo usa la regla ya vigente: entre 2 y 80 caracteres, sin espacios de sobra (`merchantNameSchema`). Cada negocio nace con sus preferencias (audio activado) y con la zona `America/Mexico_City`.

Dentro de una misma cuenta, dos negocios no pueden llamarse igual si la diferencia es solo de mayúsculas o de espacios. Nombres iguales en cuentas distintas sí pueden existir.

Al terminar el alta, el negocio recién creado queda activo y la app abre su Inicio. Al volver a entrar, se restaura el último negocio activo. Si la cuenta tiene uno solo, ese es el activo y no hace falta elegirlo.

## 6. Fuera de alcance

- Sucursales, locales o cajas de un mismo negocio. Eso es `CobraVoz_PRD_Sucursales_v1.0.md`.
- Una cuenta Pey distinta por negocio, o que el comerciante cambie la cuenta receptora.
- Invitar a otra persona, roles, permisos o quitar el acceso de alguien.
- Borrar, archivar o transferir un negocio.
- Operar dos cobros visibles a la vez, uno en cada negocio. Sigue vigente un cobro visible activo por sesión, en el negocio activo.
- Mover un cobro de un negocio a otro.

## 7. Casos de uso

### CU-MN-01 — Agregar un negocio

**Actor:** comerciante con sesión válida.  
**Precondición:** ya tiene al menos un negocio.  
**Secuencia:** abre el cambio de negocio, elige agregar, escribe el nombre y confirma.  
**Resultado:** existe otro comercio vinculado a la misma cuenta. Queda activo. Sus ventas empiezan vacías. El negocio anterior conserva sus cobros.

### CU-MN-02 — Cambiar de negocio

**Actor:** comerciante con dos o más negocios.  
**Secuencia:** elige el otro negocio.  
**Resultado:** Inicio, Ventas, Configuración, Mostrador y Cobro pasan a ese comercio. El total del día y el historial son los de ese comercio.

Si había una pantalla de cobro abierta, el cambio la abandona y abre el Inicio del negocio elegido. El cobro no se cancela en el banco ni cambia de negocio: sigue en el comercio donde se creó y se recupera al volver a ese comercio.

### CU-MN-03 — Entrar con varios negocios

**Evento:** el comerciante inicia sesión.  
**Resultado:** la app abre el último negocio activo. No muestra un selector obligatorio si la cuenta tiene un solo negocio.

### CU-MN-04 — Intentar ver datos de otro negocio

**Evento:** una petición trae el identificador de un comercio que no está activo, o de un comercio que no pertenece a la cuenta.  
**Resultado:** el servidor no lo usa. Responde con el negocio activo autorizado, o rechaza la petición. No filtra ventas ni crea cobros en el otro comercio.

## 8. Reglas de negocio

| ID | Regla |
|---|---|
| RN-MN-01 | Una cuenta puede tener varios comercios. El vínculo deja de ser único por `user_id`. El par (`user_id`, `merchant_id`) sí es único. |
| RN-MN-02 | La lectura del comercio deja de quedarse en la primera fila. El servidor resuelve la lista de membresías y el comercio activo. |
| RN-MN-03 | El comercio activo está guardado en el servidor, es uno por cuenta y tiene que ser uno de sus comercios. Si el guardado no corresponde a una membresía, se usa el comercio más antiguo de la cuenta. |
| RN-MN-04 | Cobros, QR, notificaciones, enlaces, pagos, incidencias, QR de mostrador, nombre, zona horaria y preferencias de audio siguen perteneciendo a un solo comercio. |
| RN-MN-05 | El alta de un negocio adicional no crea usuario de Auth ni envía correo de verificación. |
| RN-MN-06 | El alta copia `PEY_BANK_ACCOUNT_ID`. El comerciante no la edita. |
| RN-MN-07 | El nombre nuevo cumple de 2 a 80 caracteres. Dentro de la cuenta no se repite, comparando sin mayúsculas y sin espacios de sobra. |
| RN-MN-08 | Crear el negocio lo deja activo. Iniciar sesión restaura el último activo. |
| RN-MN-09 | Cambiar de negocio no mueve ni cierra cobros del negocio que se deja. |
| RN-MN-10 | Siguen vigentes RN-02 a RN-20 del PRD v1, aplicadas al comercio activo. En particular, el dinero sigue en centavos, un pago solo cuenta con evidencia bancaria y la voz no crea el QR ni confirma el pago. |

## 9. Datos y sesión

Hoy `MerchantContext` trae `userId`, `email` y un solo `merchantId`. En esta fase ese `merchantId` es el activo, resuelto en el servidor a partir de la membresía.

Cambios de modelo previstos para la implementación, sin hacerlos en este documento:

- Quitar la unicidad de `merchant_users.user_id`.
- Unicidad de (`user_id`, `merchant_id`).
- Un registro de comercio activo por usuario, validado contra sus membresías.
- `findMerchantIdForUser` deja de devolver «la primera fila» como si fuera la única.

Las filas actuales permanecen. Cada cuenta que hoy tiene un vínculo sigue con ese comercio como activo.

El alta pública de `/registro` no cambia para quien aún no tiene cuenta: correo, contraseña y el primer negocio. Agregar el segundo ocurre ya dentro de la sesión.

## 10. Pantallas

| ID | Dónde | Qué se agrega |
|---|---|---|
| MN-P01 | Encabezado de Inicio, Ventas y Configuración | El nombre del negocio activo. Con dos o más, ese nombre abre el cambio de negocio. Con uno solo, el nombre no abre un selector. |
| MN-P02 | Cambio de negocio | Lista de los negocios de la cuenta, el activo marcado, y la acción de agregar. |
| MN-P03 | Alta del negocio adicional | Un campo de nombre y confirmar. Misma validación que el alta y que editar el nombre. |
| A02 | Configuración | Sigue editando el nombre, el audio y la salida del negocio activo. La cuenta receptora sigue en solo lectura. |

No se agrega un onboarding largo ni una administración de usuarios.

## 11. Aceptación

1. Una cuenta nueva sigue creando un comercio y entrando a Inicio.
2. Desde la sesión se crea un segundo negocio sin otro correo. Al terminar, Inicio está vacío y muestra el nombre nuevo.
3. Al volver al primero, reaparecen sus cobros, su total y su QR de mostrador. Los del segundo no se mezclan.
4. Editar el nombre o el audio de uno no cambia el otro.
5. Con la pantalla de un cobro abierta, cambiar de negocio abre el Inicio del elegido y el cobro sigue consultable en el negocio de origen.
6. Cerrar sesión y volver a entrar abre el último negocio activo.
7. Una petición con el id de otro comercio de la misma cuenta, o de una cuenta ajena, no lee ni escribe ahí.
8. Los dos negocios quedan con la misma cuenta Pey del servidor. Configuración no ofrece cambiarla.

## 12. Control de cambios

Este PRD está propuesto. La secuencia de implementación, los hitos y el registro de lo cerrado están en `CobraVoz_IMPLEMENTATION_PLAN_MultiNegocio_v1.0.md`. El código va en la rama `feat/multi-negocio`, cuando se pida, y no en la rama de estos documentos.

`CobraVoz_PRD_v1.0.md` sigue congelado. La frase de ese archivo que excluye «múltiples negocios» queda sustituida, para el trabajo posterior, por este documento. La exclusión de «múltiples cuentas receptoras» sigue en pie.

La fase 2 no se implementa junto con esta. Su contrato está en `CobraVoz_PRD_Sucursales_v1.0.md`.
