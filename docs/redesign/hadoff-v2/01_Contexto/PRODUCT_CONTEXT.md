# CobraVoz — Product Context
**v1.0 · Reconstrucción del contexto aprobado en 0.1 · 15 diciembre 2026**

## Origen y evolución
Proyecto del Hackathon México 2026 para pequeños comerciantes, integración Pey/CoDi, cobro por voz y confirmaciones verificadas visuales/sonoras. Eslogan original: «Cobra fácilmente, sin dejar de atender tu negocio».
Evolución: multinegocio, multisucursal, cobros manuales, voz, QR, notificación y enlace, Mostrador/Modo Fila, catálogo, inventario, Caja, menú público, pedidos, Comandas, ventas y configuración. La disponibilidad y evidencia de cada capacidad se rigen por FEATURE_INVENTORY.md; implementación estática no equivale a validación real.

## Visión preliminar aprobada en 0.4
Plataforma integral e inteligente para pequeños y medianos comercios: cobrar, vender, operar y administrar. Payment-first y Business-first son hipótesis de necesidades, no segmentos validados. Público candidato: ambulantes, independientes, puestos y mercados, abarrotes, emprendedores, pequeños y medianos comercios y multisucursal. Voz y confirmaciones sonoras como diferenciadores; identidad independiente del método de pago. Marca del comercio protagonista en superficies públicas y plataforma como respaldo. Nombre e identidad reevaluables; no se ha decidido rebranding. Terminales de terceros a corto/mediano plazo y Tap to Pay/hardware propio como oportunidades futuras, fuera de implementación del rediseño.

## Base técnica y visual
Next.js 16, React, TypeScript, PWA mobile-first, Tailwind CSS 4, shadcn/ui, Supabase Postgres/Auth, Drizzle, OpenAI voz, Web Speech, Pey/CoDi, Vercel. Logo Master v1.0 VoicePay Symbol, isotipo C/globo con tres barras; hero desktop y activos congelados conservados hasta autorización específica. Sistema visual común, experiencias adaptadas a smartphone/tablet/desktop. Meta MVP pulido. Seguridad, profesionalismo, innovación, facilidad y modernidad; equilibrio fintech/comercial.

## Evidencia y límites
Auditoría estática de referencia: main dbfb0a227159cff0c3c527b8e384ac4d7eecec23, corte 14 diciembre 2026. 26 rutas, 42 capacidades, 72 archivos de pruebas no ejecutados en esa auditoría. Piloto fijo de $0.01 MXN distinto del importe comercial; QR abierto con importe ingresado por cliente. QR estático probado con Santander, fallo reportado Banamex; no generalizar. Menú público sin validación bancaria integral acreditada. Consultar SOURCE_OF_TRUTH.md y FEATURE_INVENTORY.md para detalle y discrepancias.

Este archivo materializa la síntesis del contexto aprobado, no pretende reproducir literalmente un archivo anterior no disponible. No constituye nueva aprobación funcional.
