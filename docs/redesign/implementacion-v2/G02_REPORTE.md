# G02 - Implementación F09 de Cobros (en curso)

Rama `redesign/f09-g02-cobros`, base `f9288f0`. Referencias:
`COBROS_FLUJO_PRINCIPAL.png` y `COBROS_ESTADOS.png`. Cada pantalla se detiene
para revisión y aprobación del PO antes de seguir. Este registro avanza con
cada pantalla aprobada; no sustituye el reporte final ni la matriz de QA.

## Pantallas aprobadas por el PO

| Pantalla | Ruta | Commit |
| --- | --- | --- |
| S06-07 Confirmación / captura | `/cobro/confirmar` | `31fc3ff` |
| S08 Espera | `/cobro/[id]` (`waiting_payment`) | `31fc3ff` |
| S09 Resultado confirmado | `/cobro/[id]` (`paid`) | `8478b60` |
| Verificación interrumpida | `/cobro/[id]` (`waiting_payment` sin conexión) | `b7969e0` |
| Código expirado | `/cobro/[id]` (`expired`) | `46da1b5` |
| S30 Solicitud enviada | `/enlace/pago-completado` | `85d98b4` |
| S31 Pago no enviado | `/enlace/pago-cancelado` | ver `git log` (G02 pago no enviado) |

## Nota: QR visible durante la verificación interrumpida

La lámina `COBROS_ESTADOS.png` muestra solo la tarjeta «No pudimos verificar el
pago», sin QR. La implementación conserva debajo de los botones la tabla de
importes y el instrumento de cobro (QR, enlace o aviso). Motivo: la consulta
falla por la red del comerciante, no porque el cobro haya dejado de estar
vigente; ocultar el QR mientras el cliente lo escanea sería peor que una
pantalla más larga, y una prueba existente exige que el QR siga visible.

Decisión del PO (16 diciembre 2026): se deja así a propósito, aunque se ve
distinto a la lámina, para recoger opiniones de otras personas al usarlo. Es
una desviación consciente de la referencia, no un descuido. Si el feedback la
rechaza, basta con no renderizar `instrument` en la rama `interrupted` de
`components/charge/charge-view.tsx`. El texto anterior «Eso no significa que el
pago haya fallado» ya no se muestra.

## Decisiones vigentes de G02

- Contexto comercio-sucursal siempre con chevron en la sucursal, como enlace a
  `/sucursales` con retorno a la misma pantalla (`ChargeTaskHeader`). En un
  cobro ya emitido se muestra la sucursal del cobro; cambiar la activa solo
  afecta al siguiente.
- El panel «Importe solicitado al banco» muestra el centavo del piloto solo
  cuando el entorno es de producción; en local y preview el simulador pide el
  importe comercial. No se tocó la regla del adaptador (`REAL_QR_AMOUNT_CENTS`).
- El importe se edita en la propia cifra de la card «Importe comercial».
- S09 usa el verde del token `status-success`, más oscuro que el de la lámina.

## Tablet y desktop (decisión del PO, 16 diciembre 2026)

El paquete no trae láminas de tablet ni desktop para G02 y la SPEC pide tarea
enfocada de 440-520 px sin navegación lateral. El PO decidió mostrar la
navegación de la app alrededor de la tarea; esta es una excepción consciente a
la SPEC solo para el flujo del comerciante (`/cobro/confirmar`, `/cobro/[id]`).

- Móvil (<768 px): sin cambios, sin barra inferior.
- Tablet (768-1279 px): rail de G01 y tarjeta de 480 px centrada; Cobrar activo.
- Desktop (>=1280 px): sidebar de G01 (con logo), tarjeta de 520 px centrada,
  «Volver a Inicio» en lugar del logo de la tarjeta y «Cobro manual» activo.
- En espera el QR crece a 320 px desde 768 px.
- Retornos públicos (S30/S31): sin navegación (no hay sesión). Solo se centran
  verticalmente desde 768 px.
- `NavCurrent` suma el valor `cobro` en `components/shell/app-nav.tsx`.

## Estados sin lámina

Cobro cerrado localmente, QR/aviso/enlace incierto, incidencia y generando usan la tarjeta de estado
de la verificación interrumpida y del código expirado (ícono, título, texto,
referencia copiable). No hay referencia del PO para ellos: son composición
derivada del sistema, pendiente de aprobación visual. Cerrado conserva
«Volver a Inicio» y «Ver detalle»; incierto solo «Volver a Inicio» y no ofrece
reintento (regla vigente: no se repite la solicitud al proveedor). Incidencia
conserva «Volver a Inicio» y «Ver detalle». Generando muestra un indicador
girando (quieto con movimiento reducido), el mensaje de no cerrar la pantalla y
la referencia, sin acciones.

## Estado de la revisión

El PO probó en móvil, tablet y desktop todas las pantallas anteriores y las
dio por buenas (16 diciembre 2026).

## Pendiente

Matriz de aceptación, evidencia comparable y QA independiente. AUD-001
(mensaje y mapeo de importes) sigue abierto hasta validarlo con el cliente real.
