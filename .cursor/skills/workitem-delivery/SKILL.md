---
name: workitem-delivery
description: >-
  Plans a CobraVoz Plane work item, creates the approved plan tasks as child
  work items, moves each to In QA after verification, and moves them to Done
  only when the user accepts the review. Use when the user asks to take, plan,
  fix, or implement a COBRAVOZ work item or bug, or when they accept or reject
  that QA review.
---

# Entrega de un work item

Un work item de Plane entra, se parte en tareas, y esas tareas salen en In QA. Done llega solo cuando el usuario acepta la revisión.

Esta skill implementa. No tria `docs/bugs.md`. No asignes responsable. No crees etiquetas ni módulos. Commit, push y PR solo si el usuario los pide.

## Dónde escribir

Proyecto CobraVoz, `project_id` `0f890072-b066-4102-b12a-8ab0ebf6acdc`. Si el work item no es de ese proyecto, detente.

Resuelve los estados por nombre en cada pasada. Ids conocidos:

- Backlog `2214f871-aaa3-4caa-baa7-328b4592ba28`
- Todo `98c74307-a873-4a2e-983b-2633946ec991`
- In Progress `590d6f34-b410-46a9-a56a-c355e0f28cfd`
- In QA `f388de2e-3a57-4e69-ac78-15c2269a0dcf`
- Done `ac5d770c-4d5e-4d2f-a6ef-605f2bd26ca7`
- Cancelled `df5975b7-626f-4b03-96d8-55547f43fed6`

In QA va en el grupo `started`, secuencia `40000`, color `#3E63DD`. Si el nombre no existe, créalo con esos datos. El alta a veces ignora la secuencia y deja otra; si no queda en `40000`, actualízala. Si el nombre ya existe, usa ese id.

Esta edición de Plane rechaza `pql`. Lista y filtra en el cliente.

- Hijos: `workitem list` del proyecto, pagina con `cursor`, y quédate con `parent` igual al uuid del ítem tomado.
- Módulos del padre: `module list` y, en cada módulo, `list_workitems`. El padre pertenece a los módulos cuyo listado incluye su id. Hoy el único módulo conocido es Bugs, `9df863cd-8922-4925-81a2-ddb76257df9f`; igual revísalos todos.

## Plan

1. Carga el work item con `retrieve_by_identifier`. Lee nombre, descripción, estado, prioridad, etiquetas y `type_id`.
2. Lista los hijos y los módulos, como arriba.
3. Si el padre está Done o Cancelled, pregunta antes de reabrirlo. No crees hijos todavía.
4. Mira el repo lo justo para nombrar tareas concretas. Pasa a plan mode y presenta el plan. Cada todo es una tarea de implementación: título en infinitivo, el mismo texto que llevará el hijo, y qué hay que comprobar para darla por lista.
5. Hasta que el usuario apruebe el plan, no crees work items, no cambies estados y no escribas código de la app.

Si el usuario ya aprobó el plan y pide implementarlo, no vuelvas a planear: sigue en «Al aprobar».

## Al aprobar

Crea un hijo por todo aceptado. Si ya existe un hijo con `external_source` `workitem-delivery` y el mismo `external_id`, no lo dupliques.

`external_id` es `{IDENTIFICADOR}:{slug}`. El slug sale del título: minúsculas, sin acentos, cualquier cosa que no sea letra o número pasa a un guion, y se recortan los guiones de las orillas.

Cada alta:

- `parent`: uuid del work item tomado
- `name`: el título del todo
- `description_stripped`: alcance y una línea `Para cerrar:`
- `state`: Todo
- la misma `priority` del padre; sus `labels` si tiene; su `type_id` si tiene
- `external_source`: `workitem-delivery`
- `external_id`: el id de arriba

Plantilla:

```text
Alcance:

Para cerrar:
```

Después del alta, mete el hijo en los mismos módulos del padre con `module manage_workitems` y `add_ids`. Si el padre no está en ningún módulo, el hijo tampoco.

El padre pasa a In Progress. Un Done o Cancelled solo se reabre si el usuario ya lo aceptó.

## Mientras se implementa

Sigue el orden del plan, salvo que el plan diga otra cosa. Una tarea a la vez.

- Al empezar, ese hijo pasa a In Progress.
- Implementa solo esa tajada.
- Verifica lo que dice su `Para cerrar:`. Si la tarea toca UI, recórrela en el navegador. Si no, usa la comprobación que el plan nombró.
- Cuando esa comprobación pasa, el hijo pasa a In QA y el todo del plan se cierra. El agente no lo marca Done.
- Los hijos que aún no empiezan siguen en Todo.
- Si una tarea se atasca, déjala en In Progress, di por qué, y no pases el conjunto a In QA.

## Cierre de la pasada

Cuando todos los hijos de esta pasada están en In QA, y ninguno sigue en Todo o In Progress:

- El padre pasa a In QA.
- Comenta el padre con `workitem_comment create`. Una comprobación observable por hijo.

```html
<p>Listo para revisión.</p>
<ul>
<li>COBRAVOZ-N — qué comprobar</li>
</ul>
```

Detente y dile al usuario que los ítems quedaron en In QA.

## Veredicto

Done lo pone el usuario.

- Si acepta la revisión («está bien», «pásalas a done», o lo mismo con otras palabras), el padre y los hijos de esta entrega que estén en In QA pasan a Done. Un hijo que no esté en In QA se queda como está.
- Si rechaza algunas, esas vuelven a In Progress y el padre vuelve a In Progress. Corrígelas, verifícalas, devuélvelas a In QA, comenta de nuevo y detente. Las que sí aceptó pueden pasar a Done en ese momento.
- No archives.
