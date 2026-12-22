# G05 — Comprobaciones parciales

- Rama `redesign/f09-g05-productos`, base `036ee99`; cambios posteriores en
  el árbol de trabajo, sin SHA final ni integración a `main`.
- Alta: capturas actuales en `alta/` a 320, 390, 768, 1024, 1280 y 1440
  CSS px; descripción multilínea y sufijo MXN. El PO aprobó la composición.
- Ficha: capturas actuales en `ficha/` a 320, 390, 768, 1024, 1280 y 1440
  CSS px. Dos sucursales, anclas de oferta/existencias y selector verificados
  en la app local; el PO aprobó la composición.
- Borradores: en navegador se verificó cancelar una salida por enlace,
  cancelar Atrás, confirmar Atrás, restaurar un valor original y cancelar
  el guardado de otra sección y una recarga real cancelada. `beforeunload`
  también se comprobó mediante evento.
  Se verificó también una edición posterior a un guardado real.
- Fotos: selección con imagen corrupta, más de 4 MB y PNG decodificable;
  el servidor comprueba tamaño y firma y el navegador decodifica la imagen.
  Una carga y lectura reales pasaron en un comercio temporal. La cobertura
  de QA independiente siguen pendientes; los errores de almacenamiento quedaron cubiertos por `adapters/storage/product-photos.test.ts` (sin configuración, error HTTP y fallo de red → `photo_unavailable`).
- Guardados: en comercios temporales aislados se editó una ficha, se
  guardaron precios distintos en dos sucursales, se ajustó stock en una y se
  verificó la otra sin control. También se guardó publicación y pausa y se
  comprobó la sucursal seleccionada tras guardar. Capturas de la ficha y de
  una sucursal publicada en 1024/1440 están en esta carpeta. Los comercios y
  la foto temporales se eliminaron; el fixture visual no se modificó.
- A partir de esta evidencia, 15 criterios G05 están `READY_FOR_REVIEW` y
  tres `BLOCKED` por la espera de S18/G06. La ejecución sigue siendo del
  autor; no sustituye el veredicto independiente.
- `npm test`: 548 pruebas, 68 archivos, PASS. `npm run typecheck`, build,
  `check:bundle`, ESLint y Prettier dirigidos: PASS. `npm run lint` global
  sigue fallando en `components/landing/reveal.tsx:29` por el error
  preexistente `react-hooks/set-state-in-effect`. Integración local con rollback: 7 pruebas en
  `modules/catalog/catalog.db.test.ts` y `modules/menu/menu.db.test.ts`, PASS.
- No se ha firmado `PASS` en la matriz: faltan QA y revisión independientes,
  cobertura funcional de casos restantes y evidencia posterior a integración.
  S18 se mantiene en espera de la definición visual de G06 por indicación
  del PO; las capturas de su prototipo no son una aprobación.
