# CobraVoz — PRD: un negocio con varias sucursales

**Versión:** 1.0  
**Estado:** PROPUESTO  
**Fase:** 2 de 2  
**Producto:** CobraVoz  
**Fecha:** 2 de diciembre de 2026  
**Idioma:** Español de México (`es-MX`)  
**Relación:** depende de `CobraVoz_PRD_MultiNegocio_v1.0.md`. No se implementa antes. No modifica el PRD v1 ni el de varios negocios.

> **Nota de estado 2026-12-03.** Esta fase ya está en el código. El estado de los hitos está en `docs/CobraVoz_IMPLEMENTATION_PLAN_Sucursales_v1.0.md`. Este PRD no se reescribe.

## 1. Por qué va después

La fase 1 deja un comercio activo en la sesión. Esta fase agrega sucursales debajo de ese comercio.

Un usuario con un solo negocio también puede usar sucursales: le basta el comercio activo de la fase 1. No necesita haber creado un segundo negocio.

Por eso esta fase va después. Al decidir el orden, Negocio A y Negocio B todavía exigían dos cuentas. La fase 1 ya permite varios negocios en la misma cuenta. Esta fase no los reemplaza: agrega sucursales debajo del negocio activo.

## 2. Qué hace el producto hoy

No hay tabla de sucursales. El cobro, el pago, la zona horaria, el audio y el QR de mostrador cuelgan del comercio. `counter_qrs.merchant_id` es único: un QR fijo por comercio.

Dos locales del mismo negocio solo caben como dos comercios. Eso les da nombre, zona, audio, ventas y QR distintos, y hoy además otra cuenta. El total del día no se puede ver junto.

## 3. Problema

El mismo negocio cobra en más de un local. Quien lo opera quiere el día de la sucursal donde está y, cuando lo necesita, el día del negocio completo. El QR del mostrador de un local no sirve en el otro: cada uno tiene su código.

Eso no es un segundo negocio. El nombre comercial, la cuenta Pey, la zona horaria y el audio son del negocio. Lo que cambia de local a local es el cobro, el historial y el QR fijo.

## 4. Objetivo

Dentro del negocio activo, el comerciante crea sucursales, trabaja en una y consulta sus ventas sin mezclarlas con las de otra sucursal. También puede ver el total y el historial de todas las sucursales de ese negocio.

### Criterios de éxito

- Cada sucursal pertenece a un solo comercio.
- Un cobro nuevo queda en la sucursal activa. No aparece en el historial de otra sucursal del mismo negocio.
- Cada sucursal tiene su propio QR de mostrador.
- El total del día de la sucursal y el total del negocio usan la misma zona horaria del comercio y la misma fecha efectiva de pago (`paid_at`).
- Los cobros ya existentes quedan en una sucursal inicial de ese comercio y siguen visibles.
- El negocio vecino de la misma cuenta, si existe por la fase 1, no entra en estos totales.

## 5. Alcance

| ID | Capacidad |
|---|---|
| SU-01 | Sucursales bajo el comercio activo |
| SU-02 | Sucursal activa en la sesión, guardada en el servidor |
| SU-03 | Alta de otra sucursal con nombre |
| SU-04 | Cobros, notificaciones, enlaces y pagos asociados a una sucursal |
| SU-05 | Un QR de mostrador por sucursal |
| SU-06 | Total e historial de la sucursal activa, y total e historial de todo el negocio |

El nombre de la sucursal usa la misma regla que el nombre del comercio: entre 2 y 80 caracteres, sin espacios de sobra. Dentro de un comercio no se repite, comparando sin mayúsculas y sin espacios de sobra. Dos comercios distintos pueden tener una sucursal con el mismo nombre.

La sucursal inicial de cada comercio se llama «Principal». Mientras sea la única, la app no muestra ese nombre. Al existir la segunda, «Principal» aparece en la lista junto con las demás.

Al crear una sucursal, esa queda activa. Al entrar, se restaura la última sucursal activa del comercio activo. Cambiar de negocio en la fase 1 restaura la sucursal activa de ese otro comercio, no la del que se dejó.

## 6. Fuera de alcance

- Otra cuenta Pey por sucursal, o que el comerciante la cambie.
- Otra zona horaria o preferencia de audio por sucursal. Siguen en el comercio.
- Personal por sucursal, roles o accesos distintos.
- Borrar, archivar o fusionar sucursales.
- Mover un cobro de una sucursal a otra.
- Tratar una sucursal como si fuera otro comercio o pedir otra cuenta para abrirla.
- Un segundo negocio. Eso ya está definido en la fase 1.

## 7. Casos de uso

### CU-SU-01 — Agregar una sucursal

**Actor:** comerciante en el negocio activo.  
**Secuencia:** en Configuración elige «Agregar sucursal». Si el negocio ya tiene dos o más, también puede abrir el cambio de sucursal y elegir agregar. Escribe el nombre y confirma.  
**Resultado:** la sucursal existe solo en ese comercio, queda activa y su historial empieza vacío. El QR de mostrador de esa sucursal aún no está generado: se pide al abrirlo, igual que hoy se pide el del comercio. «Principal», si era la única, pasa a verse en la lista.

### CU-SU-02 — Cobrar en la sucursal activa

**Actor:** comerciante con una sucursal activa.  
**Secuencia:** dicta o escribe el importe, confirma y cobra por QR, notificación o enlace.  
**Resultado:** la intención queda en esa sucursal. Ventas de otra sucursal no la listan. El total de la sucursal la incluye solo cuando el pago está conciliado.

### CU-SU-03 — Ver el día de la sucursal y el del negocio

**Actor:** comerciante con dos o más sucursales.  
**Secuencia:** en Inicio o Ventas ve el total y los movimientos de la sucursal activa. Elige ver todo el negocio.  
**Resultado:** el total y el historial suman las sucursales de ese comercio, con los mismos periodos que Ventas ya tiene (Hoy, Semana, Mes, Todos). No incluyen otro comercio de la cuenta.

Con una sola sucursal, la vista del negocio y la de la sucursal coinciden. No se muestra un selector hasta que exista la segunda.

### CU-SU-04 — QR de mostrador por sucursal

**Evento:** el comerciante abre el QR de mostrador.  
**Resultado:** ve el código de la sucursal activa. El de otra sucursal no se reutiliza ni se pisa. El código que hoy existe en un comercio pasa a ser el de su sucursal inicial.

### CU-SU-05 — Cambiar de sucursal durante un cobro

**Evento:** hay una pantalla de cobro abierta y el comerciante cambia de sucursal.  
**Resultado:** la app abre el Inicio de la sucursal elegida. El cobro no se cancela en el banco ni cambia de sucursal. Al volver a la sucursal de origen se puede retomar.

## 8. Reglas de negocio

| ID | Regla |
|---|---|
| RN-SU-01 | Una sucursal pertenece a un solo comercio. Un comercio tiene una o más sucursales. |
| RN-SU-02 | Todo comercio existente recibe una sucursal inicial llamada «Principal». Sus cobros y su QR de mostrador quedan en esa sucursal. Mientras sea la única, la interfaz no muestra su nombre ni un selector. |
| RN-SU-03 | La sucursal activa está guardada en el servidor, es una por comercio y por usuario, y tiene que pertenecer al comercio activo. Si el guardado no corresponde, se usa la sucursal inicial de ese comercio. |
| RN-SU-04 | Un cobro nuevo guarda la sucursal activa. Esa asociación no cambia después. |
| RN-SU-05 | El QR de mostrador es uno por sucursal. Deja de ser uno por comercio. |
| RN-SU-06 | El total y el historial de la sucursal cuentan solo sus pagos conciliados. El total y el historial del negocio suman las sucursales de ese comercio y ninguno más. |
| RN-SU-07 | La zona del día comercial sigue siendo la del comercio. Todas sus sucursales comparten ese día. |
| RN-SU-08 | El nombre cumple de 2 a 80 caracteres y no se repite dentro del comercio. |
| RN-SU-09 | Crear la sucursal la deja activa. Cambiar de comercio restaura la sucursal activa de ese comercio. |
| RN-SU-10 | Siguen vigentes las reglas de dinero, conciliación y voz del PRD v1, y las de comercio activo del PRD de varios negocios. |

## 9. Datos

Cambios previstos para la implementación, sin hacerlos en este documento:

- Entidad sucursal: identificador, comercio, nombre y fechas.
- Cada cobro referencia una sucursal de su mismo comercio.
- La unicidad del QR de mostrador pasa de `merchant_id` a la sucursal.
- Preferencias, zona horaria y `pey_bank_account_id` se quedan en el comercio.
- Migración: una sucursal inicial llamada «Principal» por comercio ya existente, y los cobros y el QR de mostrador de ese comercio apuntan a ella.

El contexto de sesión de la fase 1 aporta el comercio activo. Esta fase le agrega la sucursal activa, resuelta en el servidor. El cliente no la impone en el cuerpo de un cobro ni de una consulta.

## 10. Pantallas

| ID | Dónde | Qué se agrega |
|---|---|---|
| SU-P01 | Inicio, Ventas y Mostrador | El nombre del negocio sigue arriba y no cambia de oficio. Debajo, solo si el negocio activo tiene dos o más sucursales, el nombre de la sucursal activa abre su lista. Con una sola, esa línea no está. |
| SU-P02 | Cambio de sucursal | Lista de las sucursales del comercio activo, la activa marcada, y la acción de agregar. No incluye sucursales de otro comercio de la cuenta. |
| SU-P03 | Alta de sucursal | Un campo de nombre y confirmar. |
| SU-P04 | Inicio y Ventas | El total y el historial de la sucursal activa, y una vía a los del negocio completo. Los periodos y el tamaño de página de Ventas no cambian. Con una sola sucursal, esa vía no se muestra: las dos vistas coinciden. |
| A02 | Configuración | Sigue editando el nombre, el audio y la cuenta receptora del comercio. Agrega el enlace «Agregar sucursal», visible aunque haya una sola. El alta queda en el negocio activo. |
| Mostrador | QR fijo | El código es el de la sucursal activa. |

El nombre del negocio conserva el cambio de negocio de la fase 1. Con un solo negocio es texto. Con dos o más abre la lista de negocios.

El nombre de la sucursal es otra línea, debajo. No sustituye al nombre del negocio ni abre la lista de negocios. Solo lista las sucursales del negocio que está activo.

## 11. Aceptación

1. Un comercio que ya opera aparece con una sucursal inicial llamada «Principal». Sus cobros y su QR de mostrador siguen ahí. El total del día no cambia por la migración. El encabezado sigue mostrando solo el nombre del negocio, y «Principal» no se ve.
2. Con una sola sucursal no aparece el selector de sucursal, y la vista del negocio coincide con la de la sucursal. Configuración sí muestra «Agregar sucursal».
3. Al crear la segunda, queda activa, su historial está vacío y el QR de mostrador es otro.
4. Un cobro en la segunda no sale en la primera. El total del negocio suma las dos cuando el pago está conciliado.
5. Cambiar de sucursal con un cobro en pantalla abre el Inicio de la elegida. El cobro sigue en la sucursal de origen.
6. Si la cuenta tiene dos negocios, las sucursales y los totales de uno no aparecen en el otro.
7. Una petición con la sucursal de otro comercio, o con una sucursal que no está activa cuando el cuerpo pretende imponerla, no crea el cobro ahí.
8. La cuenta Pey y la zona horaria siguen siendo las del comercio.
9. Con dos negocios, el nombre del negocio sigue abriendo el cambio de negocio. La línea de sucursal solo aparece en el negocio que tiene dos o más, y su lista no incluye sucursales del otro.

## 12. Control de cambios

Este PRD está propuesto. La secuencia de implementación, los hitos y el registro de lo cerrado están en `CobraVoz_IMPLEMENTATION_PLAN_Sucursales_v1.0.md`. El código va en la rama `feat/sucursales`, cuando se pida, y no en la rama de estos documentos.

No se empieza hasta que la fase 1 tenga comercio activo en la sesión. Una cuenta de un solo negocio es suficiente para probar esta fase.

`CobraVoz_PRD_v1.0.md` sigue congelado. Este documento no reabre cuentas receptoras, roles ni equipos.

**Ajuste 2026-12-02.** La sucursal inicial se llama «Principal» y no se muestra mientras sea la única. El cambio de negocio y el de sucursal son dos controles. «Agregar sucursal» vive en Configuración para poder crear la segunda cuando todavía no hay selector.
