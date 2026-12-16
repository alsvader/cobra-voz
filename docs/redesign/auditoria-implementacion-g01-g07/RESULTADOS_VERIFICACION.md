# Resultados de verificación

## Inspección ejecutada

| Comprobación | Comando o método | Resultado |
|---|---|---|
| Rama, conjunto de cambios y HEAD | `git status --short -b`, `git status --porcelain=v1 --untracked-files=all`, `git rev-parse HEAD redesign/g01-g07 origin/main`, `git log --format='%h %s' 55444a3..HEAD` | Main limpia al inicio, HEAD `3bb5fddf087ea14457c3f08180bed33984ada3e0`, 15 commits por delante de origin/main. |
| Corte de código y evidencia | `git show --stat --oneline HEAD`, `git diff --name-only b9ab813 HEAD`, `git diff --stat 55444a3 HEAD -- app components lib e2e`, `git log --all -- docs/redesign/implementacion` | El gate declara b9ab813. El único cambio no documental desde dicho corte es `e2e/sales.spec.ts`. Las seis capturas tempranas fueron incorporadas por 6aafd86. Su SHA de ejecución es desconocido. |
| Inventario de archivos | `find docs/redesign -type f`, `rg --files`, Python con SHA-256 y lectura IHDR, lectura de los índices y registros del handoff | 20 PNG aprobados, 67 capturas del gate, seis de primera tanda G01 y 87 PNG baseline, 63 pertinentes. |
| Verificación normativa | En `docs/redesign/handoff-g01-g07`, `shasum -a 256 -c MANIFEST_SHA256.txt`. Se cotejaron `00_Guia`, `01_Contexto`, SPEC, sistema, prompts, protocolo, PRD y código. | 177 OK, 0 fallidos. El Master Plan de F00 coincide byte a byte con la copia sincronizada en 01_Contexto. La captura móvil de Inicio vigente tiene el resumen primero. Solo las láminas originales de G02 fueron usadas. |
| Inspección efectiva | `sharp` con redimensionado proporcional, lectura visual de imágenes y paneles con el visor local. Crops en cuatro detalles y los de las láminas multipantalla. | 24/33 regiones con evidencia estructural y 9 sin captura equivalente. 86 paneles/crops PNG. Capturas completas junto con originales seguros. |
| Paleta y fuente declaradas | `rg -n 'color-primary|financial|canvas|font' app/globals.css`, lectura de `app/layout.tsx`, componentes y SPEC | Canvas `#F6F8F5`, blanco `#FFFFFF`, CTA `#107B75`, financiero `#214D4B`, ink `#172D32` y DM Sans existen en fuente. Cobros/Caja/Comandas discrepan en aplicación de superficies, jerarquía y escala. No se midió valor computado de píxeles ni contraste vivo. |
| Disponibilidad segura de ejecución | `lsof -nP -iTCP:3000 -sTCP:LISTEN`, `lsof -a -p PID -d cwd -Fn`, `curl --max-time 3 -sS -I http://localhost:3000`, `docker ps --format '{{.Names}}'` | Se observó un proceso Node con cwd del checkout; el HTTP local falló desde esta sesión y el socket de Docker devolvió permiso denegado. El proceso no acredita ambiente, aislación, simulador ni fixture. El script de captura histórico lee variables, crea y barre tenants y escribe dentro de evidencia anterior. No se ejecutó. No hubo navegador ni capturas actuales. |

## Evidencia de pruebas existente

Lectura de `components/shell/app-nav.test.tsx`, `components/charge/{provider-amount,charge-screen,charge}.test.tsx`, `e2e/{charge-amount,charge-p03,charges,webhook,sales}.spec.ts`, `components/counter/counter-screen.test.tsx`, `components/register/register-cart.test.tsx`, `components/catalog/{inventory-list,product-form}.test.tsx`, `modules/catalog/catalog.db.test.ts`, `components/menu/public-menu.test.tsx` y `modules/menu/menu-order.db.test.ts`. El tracker registra un build correcto y 120 E2E Chromium mobile aprobados contra b9ab813 en la suite integrada. El registro es histórico. Esta auditoría no volvió a ejecutar build ni pruebas que escriben datos/cache o dependen del entorno.

Las capturas b9ab813 declaran Chromium vía Playwright, vista al 100 %, Next dev en localhost, fixture Café Central/Centro, cuatro ofertas y menú publicado. Tamaños nominales CSS 320×800, 390×844, 768×1024, 1024×768 y 1440×900. Raster coincide con tamaño nominal. No se registró DPR de cada ejecución independiente ni emulación de dispositivo. El badge de Next queda visible. En la comparación se identifica como elemento de desarrollo. El baseline anterior usó otro fixture, auditoría y fuente Github local.

Las pruebas de accesibilidad vivas, CSS computado, zoom, mutaciones, lectura de token, hardware, audio, escaneo, conciliación tardía y ejecución de proveedores quedaron sin verificar en el corte actual. No se usaron credenciales ni se generaron cobros o pedidos. Por cautela se omitió el teléfono del fixture en una copia y su comparativa. El inventario conserva el hash del original y distingue la copia.

## Estado final y archivo

La verificación final compara HEAD y rama con el estado inicial sin operaciones de escritura Git, verifica que los diffs del árbol y del índice estén vacíos, y comprueba que las rutas nuevas se limiten al directorio de esta auditoría. Se valida el ZIP con apertura, lectura CRC de cada entrada, rutas seguras, correspondencia con archivos de auditoría y apertura de los PNG. Los originales se conservan en el repositorio. El ZIP excluye su propio archivo, repositorio, cachés y credenciales.

Se confirmó HEAD y rama sin cambios, diff rastreado e índice vacíos y exclusivamente rutas nuevas bajo esta auditoría. Se cotejaron 155 copias idénticas y una copia derivada, y 86 paneles/crops. El ZIP contiene 247 entradas de archivos con comprobación CRC satisfactoria. La salida de `unzip -t` confirma su apertura e integridad.
