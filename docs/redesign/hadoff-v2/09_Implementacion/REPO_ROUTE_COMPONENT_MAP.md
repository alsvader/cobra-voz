# Mapa inicial repositorio (reconciliar gate 0)
Rutas de F02; pistas de componentes/commits de la auditoría anterior, no afirmar que siguen iguales. Lead registra rutas de archivo exactas con rg/git, contratos y tests en tabla de ownership. No inventar rutas; no forzar path para satisfacer el diseño.

| Grupo | Rutas | Pistas verificadas históricamente / pendientes |
|---|---|---|
| G01 | /inicio | 6aafd86; components/shell/app-nav.tsx; components/ui/app-shell.tsx; inicio/page.tsx |
| G02 | /cobro/confirmar; /cobro/[id]; /enlace/pago-completado; /enlace/pago-cancelado | 0313797; components/charge/amount-confirmation.tsx; amount-display.tsx; charge-screen.tsx |
| G03 | /mostrador | d434a5c; components/counter/counter-screen.tsx |
| G04 | /caja | 8e1c4bc; components/register/register-cart.tsx |
| G05 | /productos; /productos/categorias; /productos/nuevo; /productos/[id]; /productos/menu; /productos/menu/vista | a038294, fc0159f, 9985df9; componentes catalog y menu (reconciliar) |
| G06 | /m/[codigo]; /pedido/[token] | 9859a4f, 9dc206d, b9ab813; components/menu/public-menu.tsx |
| G07 | /comandas | 346407d; components/menu/kitchen-board.tsx |
| G08 | /ventas; /ventas/[id] | No auditado en primera implementación; localizar rutas y e2e/sales.spec.ts |
| G09 | /negocios; /negocios/nuevo; /sucursales; /sucursales/nuevo; /configuracion | No auditado en primera implementación; localizar guardas, acciones y módulos reales |
| G10 | /acceso; /registro; transversal PWA /cobro/[id] | No auditado en primera implementación; localizar auth, session guards y service worker/fallback |
