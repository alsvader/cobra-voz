# Mis compras — revisión móvil

Capturas con pedidos sintéticos existentes, Chromium, DPR 1 y es-MX a
320×844 y 390×844. La navegación desde el menú hasta el detalle se comprobó
sin desbordamiento ni errores de página.

El navegador conserva hasta ocho enlaces de pedidos por negocio. La página
consulta los datos reales del seguimiento para los enlaces guardados y solo
muestra pedidos que pertenecen al negocio actual. El nombre, las fotos, el
importe y la fecha proceden del servidor. Las fotos usan el endpoint público
existente y muestran el marcador compartido si no están disponibles. La clave
anterior de último pedido también se recupera.

La implementación corresponde al checkpoint móvil. La revisión visual por el
PO y las versiones tablet y escritorio siguen pendientes.
