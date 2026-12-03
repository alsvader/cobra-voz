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

## Triage de bugs

Las viñetas de `docs/bugs.md` se trian y se crean en el módulo Bugs de Plane con la skill `.cursor/skills/bug-triage/SKILL.md`. Léela cuando pidan importar ese archivo, hacer triage o crear esos work items. No la ejecutes en otras tareas.

## Entrega de un work item

Al tomar, planear o implementar un work item de Plane, o al cerrar su revisión, lee `.cursor/skills/workitem-delivery/SKILL.md`. Las tareas del plan se crean como hijas después de aprobarlo, terminan en In QA y pasan a Done solo cuando la revisión se acepta. No la uses para importar `docs/bugs.md`.
