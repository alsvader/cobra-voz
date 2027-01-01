<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Memoria Engram

Cada decisión, convención, bug con causa o descubrimiento no obvio se guarda en Engram en el momento, sin esperar a que lo pidan. La regla completa está en `.cursor/rules/engram-memory.mdc`.

El proyecto de Engram de este repo es `cobra-voz` (`.engram/config.json`). Busca y guarda solo ahí: no leas `alsvader` ni el historial de otros proyectos. Mismo tema, mismo `topic_key`. Sin secretos en el contenido.

## Plane

Work items, modules y el resto de recursos de un proyecto van en CobraVoz (`COBRAVOZ`, `0f890072-b066-4102-b12a-8ab0ebf6acdc`) del workspace `villadev`. La regla completa está en `.cursor/rules/plane-cobravoz.mdc`.

## Diseño de interfaz

Todo cambio de diseño —páginas nuevas, rediseños, componentes, tipografía, color, espaciado, movimiento, textos de interfaz o accesibilidad— empieza leyendo la skill que corresponda en `.agents/skills/`. No improvises el criterio visual ni caigas en el patrón genérico.

- **`design-taste-frontend/SKILL.md`** — la principal: páginas, landings, rediseños, dirección de arte, jerarquía, composición y revisión responsive. Sus subskills en `design-taste-frontend/subskills/` (brand-mark, type, objects, photographic, image-direction, data-picture, illustrate, mascot, character, index, print, signal, space, workspace, operations) se leen solo cuando el trabajo pida marca, tipografía, fotografía, ilustración, datos, personaje o un tipo de página concreto.
- **`ui-ux-pro-max/SKILL.md`** — decisiones y auditoría de UI/UX: estilos, paletas, pares tipográficos, guías de interacción, iconos, gráficos y detalles por stack.
- **`emil-design-eng/SKILL.md`** — pulido de interacción en componentes: estados hover y press, origen de popovers, tiempos de tooltips, transiciones frente a keyframes, clip-path y arrastre.
- **`tailwind-design-system/SKILL.md`** — tokens, variantes, configuración CSS-first de Tailwind v4, librería de componentes y patrones responsive.
- **`taste-copywriting/SKILL.md`** — textos de interfaz: navegación, botones, formularios, errores, estados vacíos y descripciones, en el idioma del lector y sin inventar datos ni promesas.
- **`accessibility/SKILL.md`** — WCAG 2.2, foco, teclado, lectores de pantalla y contraste. Obligatoria al cerrar cualquier cambio de interfaz.
- **`seo-audit/SKILL.md`** — solo cuando el cambio toca páginas públicas, metadatos, indexación o rendimiento de cara a buscadores.

Reglas de uso:

- Una tarea puede requerir varias skills; léelas antes de editar, no después.
- La skill aporta criterio, no reemplaza las convenciones del repo: respeta Next.js App Router, React, Tailwind v4 y los patrones ya establecidos en `app/` y `components/`.
- Si dos skills se contradicen, prioriza `design-taste-frontend` para la dirección visual y deja constancia de la decisión.
- Antes de dar por terminado un cambio visual, verifícalo en móvil y escritorio.

## Triage de bugs

Las viñetas de `docs/bugs.md` se trian y se crean en el módulo Bugs de Plane con la skill `.cursor/skills/bug-triage/SKILL.md`. Léela cuando pidan importar ese archivo, hacer triage o crear esos work items. No la ejecutes en otras tareas.

## Entrega de un work item

Al tomar, planear o implementar un work item de Plane, o al cerrar su revisión, lee `.cursor/skills/workitem-delivery/SKILL.md`. Las tareas del plan se crean como hijas después de aprobarlo, terminan en In QA y pasan a Done solo cuando la revisión se acepta. No la uses para importar `docs/bugs.md`.
