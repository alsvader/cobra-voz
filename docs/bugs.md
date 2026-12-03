# Bugs Encontrados

Esta es una lista de bugs que voy encontrando al revisar la aplicación.

- [ ] ¿De qué manera podemos revisar si la PWA tiene una nueva actualización?
- [ ] Analizar las ideas para construir con pey que se muestran en la página de hackatonmexico, clasificarlas en orden de las que tienen un mayor impacto para este evento, cuáles generan mayor valor, innovación, y contrastar con el estado actual de la app. Esto para saber cuáles funcionalidades de esas ideas podría implementarlas en mi app con el objetivo de tener mayores posibilidades de ganar este concurso.
- [ ] Hacer una revisión del plan de implementación contra el código que existe actualmente y revisar cuáles fases faltan, y actualizar la documentación al estado real de la app.
- [ ] Actualmente no existe el dark mode.
- [ ] Se debe realizar un rediseño del QR estático para imprimir.
- [ ] Separar cuentas Pey, roles y equipos.
- [ ] Página de inspiración para CobraVoz https://moretapay.com/
- [ ] verificar el webhook y reconciliación después de agregar feature de negocios y sucursales.
- [ ] Actualmente no existe una sección de analita/reportes de los movimientos realizados, saldos, cortes por fechas, semana, mes, etc.
- [ ] Una vez que se agregaron las opciones de múltiples negocios y sucursales, solo se tiene una opción en inicio y ventas de ver todos los gastos de Todo el negocio, no hay forma de ver reportes por negocio, sucursal. Esto va de la mano del item anterior.
- [ ] Después de agregar las opciones de nuevos negocios y nuevas sucursales para un usuario, no existe forma de editarlos, ni eliminarlos (deshabilitarlos).



## Bugs in progress 


## Falsos Positivos
- [ ] Encontré algo raro al navegar en la app. Si me muevo entre páginas y luego regreso a /inicio sin cerrar la app,
me muestra el mensaje de dar el permiso nuevamente. La ruta fue Inicio -> QR del mostrador -> Ver todos -> Ventas y de ahí regresar en ese orden hasta Inicio. No siempre sucede, me da la percepción que es porque en algunas ocasiones al regresar hasta Inicio, se recarga de nuevo todo.

## Bugs arreglados 

- [x] Actualmente al recibir un pago se escucha la voz indicando que se recibió correctamente un pago de
cierta cantidad. La notificación debe mostrar la leyenda de Pagado, Medio de la transferencia, monto de la transferencia un check
en color verde (se puede usar la opción de TailwindCss para crear toas más complejos). No estoy seguro si el toast se debe de mostrar en todas las páginas o en cuáles serán mejor. Hay que 
realizar un análisis para verificar en cual si se debe de mostrar. Mi primer candidato sería la página del qr 
estático. React Hot Toast para mostrar la notificación.
Actualización 23/11/2026. Se implementó el toast en la página de /mostrador. 
- [x] En la pantalla de /inicio el botón de QR del mostrador es más pequeño que
el botón de Ingresar importe manual. Deberían ser del mismo tamaño y uno de ellos debe de
ser de otro color para que no se confundan.
- [x] La lista de pagos en /mostrador no tiene el mismo estilo que se utiliza en /inicio y /ventas
- [x] En inicio y en mostrador el enlace de Ver todas las ventas está hasta abajo y no se ve inmediatamente 
sería mejor que se visualizara al inicio.
- [x] Cuando la app ya está instalada como PWA, al entrar nuevamente y presionar el botón para hablar y cobrar,
pide de nuevo el permiso para grabar, aceptas y tienes que presionar de nuevo el botón.
- [x] En la nueva opción del botón para habilitar el permiso del micro en iphone, si le doy en cancelar, 
esa card se pone en amarillo y solo muestra un mensaje, debería tener la opción de reintentar.
- [x] Si presiono el botón del micro la primera vez me pedi que habilite el permiso de grabar, eso está correcto, si le doy en 
cancelar entonces se muestra una card amarrilla debajo del micro, en ese momento tengo dos cards, la primera en color verde
con el botón de permitir micrófono y la card amarilla, debería quedar solo la primera de arriba con el color amarillo y el botón
de reintentar, se está duplicando.
- [x] Al generar un pago se debe de mostrar un input opcional para agregar un concepto/motivo.
- [x] Al generar un pago se debe de mostrar un input opcional para agregar una referencia.
- [x] En la pantalla de /inicio se muestra una card con el Cobro sin confirmar. 
Sin embargo si hay mas de uno, solo se muestra el más reciente por lo que no hay un acceso 
directo para ver los cobros sin confirmar. Puedo navegar a /ventas y ver la lista completa
pero tendría que navegar y buscar cada uno de ellos. Para ello en lugar de mostrar una card 
con el último cobro sin confirmar sería mejor dejar una alerta con un enlace para ir a /ventas
con el filtro de mostrar los cobros sin confirmar. Para ello se tendría que agregar primero un filtro 
en esa pantalla para mostrar los que ya están pagados, cerrados, expirados, sin confirmar, es decir todos los status.
- [x] En inicio cuando hay cobros pendientes aparece una card con el título "Cobro pendiente". Sin embargo esa card solo muestra el último cobro pendiente, en caso de tener más de uno tengo que ir a la lista de movimientos recientes o la página de ventas para buscarlo. En lugar de mostrar solo un pago debería ser similar a la card de Cobros sin confirmar, la cual muestra un enlace para ver en ventas y lo envía a esa página con el filtro activo de sin confirmar (en ese caso). Debe ser un caso similar para que el usuario pueda ir y ver fácilmente la lista de cobros pendientes y no solo ver el último.
- [x] Después de agregar el concepto y referencia para generar el pago, estos no se ven reflejados en el detalle del pago (venta) en caso de que se hayan ingresado.
- [x] Actualmente no existe forma de editar el nombre del comercio, salvo al crear la cuenta. La página de configuración solo es de lectura. En la card donde se muestra la info del nombre debe tener a un costado del lado derecho un enlace "editar" que habilite al usuario para modificar el nombre del comercio. El elemento dónde se muestra el nombre del comercio se debe convertir en un input (formulario) que permita la edición del nombre.
- [x] En inicio la card de "Cobros sin confirma" siempre está activa. Se debe analizar si realmente genera valor al usuario al estar activa todo el tiempo o sería mejor mostrarla únicamente con cobros del día. Es decir si en el día se tienen "cobros sin confirmar" entonces mostrarla, si tienes cobros de otros días no mostrarla. Sin embargo esto me genera una duda, de que otra forma podrías ver los pasados, una acción rápida para verlos. 
- [x] En la página de ventas no existe una paginación, solo un botón de cargar movimientos anteriores. Esto se debe analizar con mayor profundidad preguntandose si ¿se debe mostrar la lista completa de todos los movimientos? ¿mostrarlos en secciones como "HOY", "Semana", "MES", "TODOS", o como en las apps de los bancos "Periodo Actual", "ANTERIOR", "PREVIO AL ANTERIOR". En cualquiera de esas secciones se debe de agregar un paginación la pregunta aquí es ¿Cuántos elemenos mostrar por página?.
- [x] Actualmente la app solo permite al usuario tener asociado un negocio. Sin embargo ¿qué sucedería si un usuario quisiera agregar otro negocio? En el estado actual de la app tendría que crear una nueva cuenta y designar el nuevo negocio. Aunado a esta funcionalidad surge otra duda, ¿qué sucede si un negocio tiene más de una sucursal? No solo estamos hablando de que un usuario pueda tener Negocio A y Negocio B, también cabe la posilidad de Negocio A - Sucursal A1 - Sucursal A2 - etc. Esto debería convertirse en dos PRD que estén relacionados entre si, y decidir cuál ruta contstruir primero: Usuario con más de un negocio o Usuario con negocio y más de una sucursal.
