---
name: bug-triage
description: >-
  Triages each bullet in docs/bugs.md and creates Plane work items in the
  CobraVoz Bugs module with the bug label. Use when the user asks to import
  docs/bugs.md, triage those bugs, or create those work items in Plane.
---

# Triage de docs/bugs.md

`docs/bugs.md` es la bandeja. Plane es el backlog. Esta skill prepara la decisión y escribe en Plane. El usuario entra solo para extender un ítem, contradecir otro, cancelar una nota abierta o aparcarla en Backlog.

El triage decide. No depura ni propone el fix. Si hace falta mirar el repo, nombra la pantalla o el módulo y se detiene. No modifiques `docs/bugs.md`. No asignes responsable. No crees etiquetas de categoría ni vistas.

## Dónde escribir

Proyecto CobraVoz, `project_id` `0f890072-b066-4102-b12a-8ab0ebf6acdc`. Si el id no es CobraVoz, detente.

Resuelve por nombre en cada pasada:

- Módulo **Bugs**. Si no existe, detente. El id conocido es `9df863cd-8922-4925-81a2-ddb76257df9f`.
- Etiqueta **bug**. Si no existe, créala en `#EF4444`. El id conocido es `23f9c072-7401-4b32-8222-2a3da07f754a`.
- Estados: Todo, In Progress, Done, Cancelled, Backlog.

La sección propone el estado:

- Bugs encontrados → Todo
- Bugs in progress → In Progress
- Falsos Positivos → Cancelled, con el motivo en la descripción
- Bugs arreglados → Done, con qué quedó resuelto

Una sección vacía no crea nada. Una viñeta va desde `- [ ]` o `- [x]` hasta el siguiente checkbox o encabezado, y puede ocupar varias líneas.

Cada alta lleva la etiqueta bug, entra al módulo Bugs, `external_source: docs/bugs.md` y un `external_id` estable. Normaliza el texto original: recorta, junta espacios y saltos en un espacio, y pásalo a minúsculas. El id es `bugs-` más los primeros 16 hex de SHA-256 de ese texto. Los 28 ítems ya importados usan `bugs-01` … `bugs-28`; igual cuentan como duplicados si cubren la misma nota.

## Antes de crear

Carga los work items del módulo: nombre, descripción, estado, prioridad, `external_id`, etiquetas y padre.

Para cada viñeta, en este orden:

1. **Reporte.** Reescribe solo lo que la nota dice: resumen, esperado frente a actual, pasos, y entorno si menciona iPhone, PWA o navegador. Si no hay pasos repetibles, escribe `No hay pasos estables`. No inventes pasos, usuarios afectados ni logs.
2. **Validez.** Clasifica la nota como defecto confirmado, mejora, investigación o ya resuelto. Decide si se puede repetir y si ya está en el módulo.
   - Mismo `external_id`, o la nota ya está cubierta por un ítem: duplicado. No lo crees. Anuncia el identificador.
   - Misma pantalla o flujo, con un hecho que la descripción no tiene: muestra el identificador, el título, el texto nuevo y el párrafo que agregarías. No escribas hasta que el usuario diga si se extiende o se crea aparte. Al extender, agrega el párrafo; no borres la decisión anterior.
   - Contradice un ítem abierto: muéstralo y pregunta. No lo crees solo.
   - Un Done no se reabre para triarlo de nuevo.
3. **Categoría y componente.** Tipo: `funcional`, `ui`, `rendimiento`, `seguridad`, `regresión` o `no es defecto`. Componente según la nota: mostrador, ventas, pagos, PWA, identidad, negocios, sucursales, documentación, u otro que la nota nombre.
4. **Severidad.** Impacto técnico, separado de la prisa.
   - `critical`: no se puede cobrar, se pierde o se acredita mal un pago, o hay exposición de datos o de sesión.
   - `high`: un flujo principal roto y el rodeo es malo.
   - `medium`: el flujo sigue, con fricción.
   - `low`: visual, copia o un caso raro.
5. **Prioridad.** Cuándo hacerlo, en el campo `priority` de Plane.
   - P1 `urgent`: bloquea cobrar, acreditar o usar la app en serio.
   - P2 `high`: lo siguiente que vale la pena al volver al código.
   - P3 `medium`: aceptado, no compite con el cobro.
   - P4 `low`: idea, referencia o pulido, con una frase de por qué espera.
   Una severidad baja puede ser P2 si estorba un flujo visible. Una severidad alta puede ser P4 si casi no se usa. Escribe las dos líneas y no las iguales.
6. **Disposición.** La sección manda el estado. Pregunta y no crees todavía si recomiendas otra cosa:
   - aparcar una investigación, una referencia o un P3/P4 en Backlog;
   - cancelar una nota de Bugs encontrados porque no es un defecto reproducible;
   - In Progress solo si la sección ya dice que está en curso.
7. **Dependencias.** Escribe si depende de otro ítem, de Vault o del cron de Supabase (`scripts/db/schedule-reconcile-cron.sql`, job `cobravoz-reconcile`). Si la viñeta dice que va con la anterior y esa ya existe, créala como hija y dilo en el resumen.
8. **Cierre.** Termina con `Para cerrar:` y una comprobación observable. En un ítem ya arreglado, esa línea dice cómo se dio por resuelto según la nota.

Lo que no necesita pregunta se crea en la misma pasada. Lo que espera respuesta no se escribe.

## Plantilla

Título en infinitivo. Descripción en este orden:

```text
Tipo:
Componente:
Severidad:
Prioridad:
Disposición:

Esperado:
Actual:
Reproducción:
Entorno:
Dependencias:

Para cerrar:
```

Omite Entorno o Dependencias si la nota no los trae. `description_stripped` basta. La descripción queda como historial de la decisión.

## Cierre de la pasada

Resume cuántos quedaron en cada prioridad, la lista de P1, lo aplazado con su motivo, los duplicados con su identificador y lo que sigue esperando respuesta.
