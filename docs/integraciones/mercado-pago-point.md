# Mercado Pago Point en CobraVoz: investigación de integración

**Fecha de la investigación:** 2026-12-20
**Estado:** investigación. No hay código ni cambios en la base de datos.
**Alcance:** cobrar en mostrador con una terminal Point de Mercado Pago, enviando la orden de cobro desde CobraVoz a la terminal.

Las fuentes son la documentación oficial de Mercado Pago Developers. Casi todas las páginas se consultaron en el sitio de Argentina (`mercadopago.com.ar`). Las páginas clave también se revisaron en el sitio de México (`mercadopago.com.mx`), porque CobraVoz opera en México (MXN, `America/Mexico_City`, Pey/CoDi). Los endpoints son globales (`api.mercadopago.com`). Las fuentes completas están al final.

---

## 1. Respuestas cortas

| Pregunta | Respuesta |
| --- | --- |
| ¿Hay que iniciar sesión en CobraVoz con el SSO de Mercado Libre? | **No.** Tus usuarios siguen entrando con su sesión de CobraVoz (Supabase). Mercado Pago sólo pide iniciar sesión en dos casos: (a) en la terminal, con la app de Mercado Pago del celular del cobrador, y (b) si cada comercio cobra en **su propia** cuenta de Mercado Pago, mediante OAuth (sección 3.1). No encontré en la documentación un SSO de Mercado Libre para apps de terceros. |
| ¿Cómo registro la terminal? | En dos partes. En Mercado Pago: crear una **sucursal** y una **caja** por terminal, vincular la terminal desde la app móvil de Mercado Pago y activar el modo `PDV`. En CobraVoz: guardar el `terminal_id` de cada caja (sección 3.2). |
| ¿Cuál es el proceso para enviar una intención de pago? | Se llama **order** (Orders API). Un `POST /v1/orders` con `type: "point"`, el `terminal_id` y el importe como texto (`"150.00"`). La terminal recibe la order y el comprador paga ahí. CobraVoz se entera por webhook (sección 3.3). |
| ¿Cómo me suscribo a la API? | No hay una suscripción ni un plan de API en la documentación. Te das de alta creando una **aplicación** en *Tus integraciones*, activando credenciales y, para producción, activando las credenciales de producción. Lo que sí cuesta es la terminal y las tasas por venta (sección 3.4). |

**Punto importante:** la API que documenta Mercado Pago para integraciones nuevas es la **Orders API**. La *Payment Intents API* (`/point/integration-api/...`) está marcada como legacy y "será descontinuada". Esta investigación sólo usa Orders API.

---

## 2. Contexto de CobraVoz

Esto es lo que ya existe en el repo y lo que la integración tocaría:

- **Cobros con Pey/CoDi.** El adaptador está en `adapters/pey/` con `contract.ts`, `types.ts`, `real.ts`, `mock.ts` e `index.ts`. El dominio (`modules/charges/service.ts`) sólo conoce la interfaz `PeyAdapter`. El simulador se activa sólo en Local o Preview (`isMockPeyAllowed`) y falla cerrado en otros casos. **Mercado Pago Point debe seguir este mismo patrón.**
- **Estados del cobro** (`adapters/db/schema/enums.ts`): `created`, `qr_uncertain`, `waiting_payment`, `paid`, `expired`, `locally_closed`, `incident`.
- **Un pago conciliado** (`payments`) apunta a exactamente uno de `codi_qr_id`, `codi_notification_id` o `payment_link_id` (`docs/CobraVoz_Architecture_Specification_v1.0.md`, sección de modelo de datos). Point necesita una cuarta rama.
- **Comercios.** `merchants` guarda `pey_bank_account_id` y no guarda secretos (RN-20). Las credenciales viven en variables de entorno del servidor.
- **Montos.** La app guarda `amount_cents` como entero. El adaptador de Pey convierte a texto decimal sin usar `float` (`centsToPeyAmountToken`). Point necesita la misma conversión.
- **Límite declarado.** `docs/CobraVoz_Architecture_Specification_v1.0.md` dice "No POS completo" en el MVP. Integrar Point no convierte a CobraVoz en POS, pero sí es una decisión nueva que conviene registrar en un ADR.

---

## 3. Respuestas detalladas

### 3.1 ¿Login con Mercado Libre / SSO?

Hay tres tipos de autenticación distintos. No deben confundirse:

| Dónde | Quién inicia sesión | Mecanismo | ¿Necesario? |
| --- | --- | --- | --- |
| Entrar a CobraVoz | Tu usuario (dueño, cajero) | Supabase Auth, como hoy | Ya existe. No cambia. |
| Vincular la terminal | El cobrador, en la app de Mercado Pago del celular | La terminal muestra un QR, el celular lo escanea | **Sí**, una vez por terminal. Es un paso manual. |
| Llamar a la API | Tu backend | `Authorization: Bearer <access_token>` | **Sí**, siempre. El token nunca va al navegador. |
| Autorizar CobraVoz a operar la cuenta de un comercio | El comercio, en Mercado Pago | **OAuth 2.0, Authorization Code** | **Sólo** si cada comercio cobra en su propia cuenta de Mercado Pago. |

**Caso propio (un solo comercio, tu cuenta):** basta el *access token de producción* de tu aplicación. No hay login de terceros.

**Caso multi-comercio (cada comercio con su cuenta, como ya funciona con Pey):** usa OAuth. Según la documentación:

1. Tu app redirige al comercio a:
   ```
   https://auth.mercadopago.com/authorization?client_id=APP_ID&response_type=code&platform_id=mp&state=RANDOM_ID&redirect_uri=https://TU_DOMINIO/api/mercadopago/oauth/callback
   ```
   - `redirect_uri` debe estar registrado en la aplicación y ser estático.
   - `state` es un valor aleatorio por intento. Guárdalo y compáralo al volver (protección CSRF).
   - PKCE es opcional pero recomendado. Se activa en *Detalles de la aplicación*.
2. El comercio inicia sesión en Mercado Pago (su cuenta, que puede ser la misma de Mercado Libre) y autoriza.
3. Mercado Pago redirige a tu `redirect_uri` con `code` (válido **10 minutos** y de un solo uso).
4. Tu servidor intercambia el código:
   ```bash
   curl -X POST 'https://api.mercadopago.com/oauth/token' \
     -H 'Content-Type: application/json' \
     -d '{
       "client_id": "APP_ID",
       "client_secret": "CLIENT_SECRET",
       "grant_type": "authorization_code",
       "code": "CODIGO_DEL_CALLBACK",
       "redirect_uri": "https://TU_DOMINIO/api/mercadopago/oauth/callback"
     }'
   ```
   La respuesta trae `access_token` (vigencia **180 días**) y `refresh_token` (vigencia **6 meses**).
5. Para renovar se usa `grant_type: "refresh_token"` con el `refresh_token` guardado.

**Consecuencias para CobraVoz:**
- El `access_token` y el `refresh_token` de cada comercio son secretos. Deben cifrarse y guardarse fuera de `merchants`, en una tabla de credenciales del lado servidor. No deben aparecer en el DTO público ni en logs.
- Los webhooks de un tercero se configuran en la **aplicación de la cuenta principal** (tu app), según *Salir a producción*.
- La alternativa "compartir credenciales" de Mercado Pago existe, pero permite hasta 10 veces y es manual. No es adecuada para multi-comercio.

### 3.2 ¿Cómo registro la terminal?

#### 3.2.1 En Mercado Pago (manual o por API)

Hay que crear, en orden: **sucursal → caja → vincular terminal → activar modo**. Cada caja admite **una sola terminal**. Si hay tres terminales, hacen falta tres cajas.

**a) Crear sucursal** (por API, con el token de prueba o de producción)

```bash
curl -X POST 'https://api.mercadopago.com/users/{USER_ID}/stores' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}' \
  -d '{
    "name": "Sucursal Centro",
    "external_id": "SUC-CENTRO",
    "business_hours": {
      "monday": [{ "open": "08:00", "close": "18:00" }]
    },
    "location": {
      "street_number": "123",
      "street_name": "Calle Ejemplo",
      "city_name": "Ciudad de México",
      "state_name": "Ciudad de México",
      "latitude": 19.432608,
      "longitude": -99.133209,
      "reference": "Frente al parque"
    }
  }'
```

- `USER_ID` es el de la cuenta que **recibe el dinero**. En pruebas, el de la cuenta de prueba.
- `external_id` es tu identificador (alfanumérico, máx. 60, único). Aquí iría el `branches.id` de CobraVoz.
- La dirección y las coordenadas deben ser reales. La documentación advierte que errores ahí afectan los cálculos de impuestos y la facturación.
- La respuesta trae el `id` numérico de la sucursal. Guárdalo.

**b) Crear caja** (una por terminal)

```bash
curl -X POST 'https://api.mercadopago.com/v2/pos' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}' \
  -H 'X-Idempotency-Key: {UUID_V4}' \
  -d '{
    "name": "Caja 1",
    "store_id": "1234567",
    "external_id": "CAJA-CENTRO-1"
  }'
```

- `external_id` es único, máx. 40 caracteres. Aquí iría el id de la caja de CobraVoz.
- La respuesta trae el `id` de la caja. Guárdalo.

**c) Vincular la terminal (manual, con el celular)**

1. Enciende la terminal. Aparece "Inicia sesión en este dispositivo con tu cuenta de Mercado Pago".
2. Elige **"Soy responsable del negocio"** (o "Soy un colaborador" si la cuenta fue indicada así).
3. La terminal muestra un QR. En la app de Mercado Pago del celular, con la cuenta recaudadora, toca el ícono **QR** y escanéalo.
4. Elige la **sucursal** y la **caja** creadas y confirma la dirección.
5. Crea la **contraseña de la terminal**. Es necesaria para el modo `SELF_SERVICE` y protege los ajustes.

**d) Consultar y activar el modo de operación**

```bash
# Ver terminales de la cuenta (opcional: filtrar por store_id y pos_id)
curl -X GET 'https://api.mercadopago.com/terminals/v1/list?limit=50&offset=0&store_id={STORE_ID}&pos_id={POS_ID}' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}'

# Activar modo PDV
curl -X PATCH 'https://api.mercadopago.com/terminals/v1/setup' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}' \
  -d '{
    "terminals": [
      { "id": "NEWLAND_N950__N950NCB123456789", "operating_mode": "PDV" }
    ]
  }'
```

- El `id` de la terminal tiene el formato `{tipo}__{serial}`. Los últimos caracteres coinciden con el serial de la etiqueta trasera.
- `operating_mode` admite `PDV`, `SELF_SERVICE`, `STANDALONE` (no integrada) y `UNDEFINED`.
- El PATCH acepta **un solo elemento** en `terminals[]` por solicitud.
- En `SELF_SERVICE` la terminal se bloquea para operaciones manuales. Para cambiar la red Wi-Fi hay que volver a `PDV` por API.

#### 3.2.2 En CobraVoz (lo que habría que guardar)

Con la respuesta de `terminals/v1/list`, CobraVoz guardaría un registro por caja:

| Campo propuesto | Origen |
| --- | --- |
| `merchant_id` | CobraVoz |
| `branch_id` (CobraVoz) → `mp_store_id` | respuesta de crear sucursal |
| `caja_id` (CobraVoz) → `mp_pos_id` | respuesta de crear caja |
| `terminal_id` (ej. `NEWLAND_N950__…`) | `terminals[].id` |
| `operating_mode` | `terminals[].operating_mode`, se revisa al iniciar la caja |
| `environment` | `test` o `production`, porque los ids cambian entre entornos |

La terminal debe estar en modo `PDV` antes de recibir órdenes. CobraVoz debería verificarlo con `GET /terminals/v1/list` al abrir la caja, sin llamar a PATCH en cada cobro.

### 3.3 ¿Cómo envío una intención de pago (order)?

#### 3.3.1 Flujo

```
CobraVoz                         Mercado Pago API                 Terminal Point
   |  POST /v1/orders  ─────────────►  |                                  |
   |  ◄──── 201 { id: ORD..., status: created }                           |
   |                                   |  ── envía la order ─────────────►|  status: at_terminal
   |                                   |                                  |  comprador paga con tarjeta
   |  ◄──── webhook order.processed ───|  ◄── resultado ──────────────────|  status: processed
   |  marca cobro pagado, concilia pago                                    |
```

#### 3.3.2 Solicitud

```bash
curl -X POST 'https://api.mercadopago.com/v1/orders' \
  -H 'Content-Type: application/json' \
  -H 'X-Idempotency-Key: 0d5020ed-1af6-469c-ae06-c3bec19954bb' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}' \
  -d '{
    "type": "point",
    "external_reference": "CV-3F9A2B1C",
    "description": "Mesa 4",
    "expiration_time": "PT10M",
    "transactions": {
      "payments": [{ "amount": "150.00" }]
    },
    "config": {
      "point": {
        "terminal_id": "NEWLAND_N950__N950NCB123456789",
        "print_on_terminal": "seller_ticket",
        "ticket_number": "CV3F9A2B1C"
      },
      "payment_method": {
        "default_type": "credit_card",
        "default_installments": 1,
        "installments_cost": "seller"
      }
    },
    "integration_data": {
      "platform_id": "PLATFORM_ID_ASIGNADO_POR_MP",
      "integrator_id": "INTEGRATOR_ID_ASIGNADO_POR_MP",
      "sponsor": { "id": "USER_ID_SI_APLICA" }
    }
  }'
```

| Campo | Regla de la documentación |
| --- | --- |
| `X-Idempotency-Key` | **Obligatorio** en crear, cancelar y reembolsar. UUID v4 o cadena aleatoria. Si se reutiliza con el mismo cuerpo, devuelve la respuesta original. Si se reutiliza con otro cuerpo, responde `409 idempotency_key_already_used`. |
| `type` | Para Point sólo `"point"`. **Obligatorio.** |
| `external_reference` | **Obligatorio.** Máx. 64 caracteres, sólo letras, números, `-` y `_`. Único por order. Sin datos personales. |
| `transactions.payments[].amount` | **Texto** con hasta dos decimales (`"150.00"` o `"150"`). Sólo se permite una transacción cuando `type` es `point`. |
| `config.point.terminal_id` | Obligatorio para enviar a una terminal. |
| `config.point.print_on_terminal` | `PDV`: `seller_ticket` (por defecto) o `no_ticket`. |
| `config.point.ticket_number` | Opcional. Valor **alfanumérico** (sin guiones, según la documentación). Se imprime si la impresión está activa. |
| `config.payment_method.default_type` | `PDV`: `credit_card`, `debit_card` o `qr`. Si se omite, la terminal acepta todos. |
| `expiration_time` | ISO 8601. Mínimo `PT30S`, máximo `PT3H`. Por defecto `PT15M` en PDV. |
| `description` | Máx. 150 caracteres. |

**Respuesta (201):**

```json
{
  "id": "ORD00009999222233334444555566",
  "type": "point",
  "external_reference": "CV-3F9A2B1C",
  "status": "created",
  "status_detail": "created",
  "expiration_time": "PT10M",
  "transactions": {
    "payments": [{ "id": "PAY01J67CQQH5904WDBVZEM4JMEP4", "amount": "150.00", "status": "created" }]
  },
  "config": { "point": { "terminal_id": "NEWLAND_N950__N950NCB123456789" } }
}
```

Guarda `order.id` y `transactions.payments[0].id`. El segundo es el que se usa para reembolsos parciales.

**Cambio de formato:** el `id` de la order es alfanumérico con prefijo `ORD`, no un UUID. La columna que lo guarde no debe asumir UUID.

#### 3.3.3 Consultar y cancelar

```bash
# Consultar (no recomendado en uso recurrente; sólo para reconciliar)
curl -X GET 'https://api.mercadopago.com/v1/orders/{ORDER_ID}' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}'

# Cancelar una order en created (síncrono, 200)
curl -X POST 'https://api.mercadopago.com/v1/orders/{ORDER_ID}/cancel' \
  -H 'X-Idempotency-Key: {UUID_V4}' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}'

# Cancelar una order en at_terminal (asíncrono, 202: confirmar por webhook)
curl -X POST 'https://api.mercadopago.com/v1/orders/{ORDER_ID}/cancel' \
  -H 'X-Idempotency-Key: {UUID_V4}' \
  -H 'x-allow-cancelable-status: at_terminal' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}'
```

- Sin el header `x-allow-cancelable-status: at_terminal`, cancelar una order `at_terminal` devuelve `409 cannot_cancel_order`.
- El header requiere la versión de software actual en Point Smart 1 y Point Smart 2.
- Una `HTTP 202` **no es confirmación**. La cancelación queda final cuando llega el webhook `order.canceled`.
- La consulta GET sólo funciona para orders de menos de **3 meses**.

#### 3.3.4 Reembolsar

```bash
# Total: sin body
curl -X POST 'https://api.mercadopago.com/v1/orders/{ORDER_ID}/refund' \
  -H 'X-Idempotency-Key: {UUID_V4}' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}'

# Parcial: indicar la transacción y el monto
curl -X POST 'https://api.mercadopago.com/v1/orders/{ORDER_ID}/refund' \
  -H 'Content-Type: application/json' \
  -H 'X-Idempotency-Key: {UUID_V4}' \
  -H 'Authorization: Bearer {ACCESS_TOKEN}' \
  -d '{
    "transactions": [{ "id": "PAY01J67CQQH5904WDBVZEM4JMEP3", "amount": "50.00" }]
  }'
```

- Sólo se reembolsan orders con `status: processed`.
- Plazo: **90 días** desde el pago.
- Éxito: `201`. La suma de reembolsos no puede superar el monto de la transacción.
- Algunas tarjetas exigen procesar el reembolso en la terminal física.

### 3.4 ¿Cómo me suscribo a la API?

No encontré en la documentación un plan de suscripción, una cuota mensual de la API ni un contrato previo a crear la aplicación. El proceso es este:

1. **Cuenta de vendedor** de Mercado Pago del negocio. La documentación acepta crearla desde Mercado Pago o desde Mercado Libre.
2. **Crear la aplicación** en *Tus integraciones* (`/developers/panel/app`) o por asistente. Mercado Pago ofrece también un plugin o MCP para crearla desde el editor (`https://mcp.mercadopago.com/mcp`). Al crearla se generan las **credenciales de prueba** automáticamente.
3. **Activar credenciales de prueba** si no aparecen: *Pruebas → Credenciales de prueba*, aceptar Declaración de Privacidad y Términos, completar reCAPTCHA.
4. **Comprar la terminal** en la tienda oficial. Modelos documentados: Point Smart 1, Point Smart 2 y, en México, Point Air 2. **El costo de la terminal es el único costo fijo que aparece.**
5. **Tasas por procesamiento:** la documentación enlaza a la página oficial de tasas. No las transcribo porque cambian; hay que consultarlas antes de fijar precios.
6. **Credenciales de producción:** en *Credenciales de producción*, elegir industria, sitio web (opcional), aceptar Términos y Declaración de Privacidad, y activar.
7. **Cuotas:** las cuotas con o sin interés se configuran en la cuenta de Mercado Pago antes de crear la order. La pre-configuración de cuotas por API (`default_installments`, `installments_cost`) requiere activación del equipo comercial. No se activa desde el panel.

---

## 4. Casos de uso aplicados a CobraVoz

### CU-1. Cobro en mostrador con terminal (PDV), camino feliz

1. El cajero abre la caja, que tiene una terminal vinculada, y elige "Cobrar con Point".
2. CobraVoz crea el cobro (`charges`) con `amount_cents = 15000`, guarda la intención en BD y **luego** llama a Mercado Pago.
3. La llamada envía `amount: "150.00"`, `external_reference: "CV-<8 hex>"` y `X-Idempotency-Key` igual al `id` del cobro (UUID v4).
4. Mercado Pago responde `created`. CobraVoz guarda `order.id` y pasa el cobro a `waiting_payment`.
5. La terminal recibe la order. Si no la carga sola, el cajero pulsa **Actualizar** en la terminal.
6. El comprador paga. Mercado Pago manda `order.processed`.
7. CobraVoz valida la firma, consulta el monto pagado (`total_paid_amount`), crea el registro en `payments` con `reconciled` y marca el cobro `paid`.

### CU-2. El cajero cancela antes de que la terminal lo tome

1. El cobro está en `waiting_payment` y la order en `created`.
2. CobraVoz llama `POST /v1/orders/{id}/cancel` sin el header especial. Respuesta `200`, `status: canceled`.
3. El cobro pasa a `locally_closed`.

### CU-3. El cliente desiste con la order ya en la terminal

1. La order está en `at_terminal`.
2. CobraVoz llama `cancel` con `x-allow-cancelable-status: at_terminal`. Respuesta `202`.
3. El cobro sigue en espera hasta que llega `order.canceled`. Sólo entonces pasa a `locally_closed`.
4. Si mientras tanto la terminal cobró, llega `order.processed`. Ese resultado manda; la cancelación se descarta.

### CU-4. Pago rechazado (`failed`)

1. Llega `order.failed`. El pago no se completó.
2. **Decisión de diseño pendiente:** un cobro de CobraVoz puede tener varios intentos (orders). Como `external_reference` es único por order, cada intento necesita una referencia distinta (por ejemplo `CV-3F9A2B1C-2`). El cobro sigue en `waiting_payment` mientras el cajero reintenta.

### CU-5. La order expira sin que nadie pague

1. Pasan los `expiration_time` (10 min en el ejemplo, 15 por defecto en PDV). Llega `order.expired`.
2. El cobro pasa a `expired`. Como en Pey, un pago tardío no debe perderse: si llega después, se registra como incidencia.

### CU-6. La terminal no responde al crear la order (timeout)

Pey no documenta idempotencia y por eso CobraVoz trata el timeout como `qr_uncertain` y no reintenta. Mercado Pago sí documenta idempotencia por `X-Idempotency-Key`: reenviar la **misma clave con el mismo cuerpo** devuelve el resultado original.

- Propuesta: reintentar una vez con la misma clave y el mismo cuerpo.
- **A validar en el entorno de pruebas** antes de confiar en ello (sección 7).

### CU-7. Reembolso total desde Ventas

1. El cobro está `paid`, la order está `processed` y el pago tiene menos de 90 días.
2. El comercio pulsa "Reembolsar". CobraVoz llama `POST /v1/orders/{id}/refund` sin body.
3. Llega `order.refunded`. La venta se marca reembolsada y el total del día se ajusta.

### CU-8. Reembolso parcial

1. Igual que CU-7, pero con body: `{"transactions":[{"id":"PAY…","amount":"50.00"}]}`.
2. La order queda `processed` con `status_detail: partially_refunded`. Se registra el reembolso y el saldo neto.

### CU-9. Varias sucursales y terminales

1. Cada `branch` de CobraVoz se crea como sucursal en Mercado Pago (`external_id = branches.id`).
2. Cada caja se crea como POS, y cada POS tiene **una** terminal.
3. Al cobrar, CobraVoz usa el `terminal_id` de la caja del cajero actual. Nunca se elige la terminal "al azar".

### CU-10. Autoservicio (tótem, `SELF_SERVICE`) — fuera del MVP

Mismo `POST /v1/orders`, con `config.point.screen_time` (`PT5S` a `PT5M`), `print_on_terminal` con `no_ticket` o `buyer_ticket`, y expiración por defecto de 15 segundos. Requiere contraseña de la terminal. No se recomienda para el piloto de mostrador.

---

## 5. Ejemplos de mapeo

### 5.1 Estados de Mercado Pago a estados de CobraVoz (propuesta)

| Order (`status`) | Significado en Mercado Pago | Cobro en CobraVoz (propuesta) |
| --- | --- | --- |
| `created` | Creada, aún no la toma la terminal | `waiting_payment` |
| `at_terminal` | La terminal la tiene | `waiting_payment` (con indicador "en terminal") |
| `action_required` | Sólo PDV. Requiere confirmar en la terminal | `waiting_payment` (con alerta) |
| `processed` (`accredited`) | Pagada | `paid`, con `payments` reconciliado |
| `processed` (`partially_refunded`) | Pagada y reembolsada en parte | `paid` + reembolso registrado |
| `refunded` | Reembolsada total | `paid` + reembolso total registrado |
| `failed` | Rechazada | `waiting_payment` (permite reintentar con nueva order) |
| `canceled` | Cancelada por API o terminal | `locally_closed` |
| `expired` | Venció el `expiration_time` | `expired` |

Regla de negocio que se mantiene: sólo un pago `reconciled` suma a ventas (RN-16).

### 5.2 Montos: centavos a texto

Mismo criterio que `centsToPeyAmountToken`, con enteros:

```ts
export function centsToMpAmount(cents: number): string {
  const whole = Math.trunc(Math.abs(cents) / 100);
  const fraction = String(Math.abs(cents) % 100).padStart(2, "0");
  return `${whole}.${fraction}`;
}

// 15000 -> "150.00"
// 1     -> "0.01"
```

### 5.3 Identificadores cruzados

| CobraVoz | Mercado Pago | Dónde viaja |
| --- | --- | --- |
| `branches.id` | `store.external_id` (y `store.id` numérico) | creación de sucursal |
| id de caja | `pos.external_id` (y `pos.id` numérico) | creación de caja |
| `charges.id` (UUID v4) | `X-Idempotency-Key` | cabecera de `POST /v1/orders` |
| `CV-XXXXXXXX` (`chargeReference`) | `external_reference` (`ticket_number` usa la misma referencia sin guion) | body de la order y webhook |
| — | `order.id` (`ORD…`) | guardar en la nueva tabla de órdenes |
| — | `transactions.payments[].id` (`PAY…`) | guardar; se usa en reembolsos parciales |

---

## 6. Webhooks

### 6.1 Configuración

1. *Tus integraciones* → tu aplicación → **Webhooks → Configurar notificaciones**.
2. Pestaña **Modo productivo**: URL HTTPS, por ejemplo `https://TU_DOMINIO/api/webhooks/mercadopago`.
3. Evento **Order (Mercado Pago)**.
4. **Guardar configuración.** Genera la clave secreta de la aplicación. No expira; se puede renovar con *Restablecer*.
5. Usar **Simular notificación** para probar la URL antes de producción.

Eventos que llegan: `order.processed`, `order.canceled`, `order.refunded`, `order.action_required`, `order.failed`, `order.expired`.

Si el sistema atiende a varios vendedores con OAuth, la documentación indica agregar `?client=<nombre>` a la URL para identificarlos.

### 6.2 Firma

- Cabecera `x-signature`: `ts=<timestamp>,v1=<hex>`.
- Cabecera `x-request-id`.
- `data.id` viene en el query string (`?data.id=ORD…&type=order`).
- Manifest: `id:<data.id>;request-id:<x-request-id>;ts:<ts>;`
- `v1` = HMAC-SHA256 del manifest con la clave secreta, en hexadecimal.

Implementación propuesta (Node, sin dependencias):

```ts
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyMercadoPagoSignature(input: {
  xSignature: string | null;
  xRequestId: string | null;
  dataId: string | null;
  secret: string;
}): boolean {
  const { xSignature, xRequestId, dataId, secret } = input;
  if (!xSignature || !xRequestId || !dataId) return false;
  const parts = Object.fromEntries(
    xSignature.split(",").map((p) => p.trim().split("=") as [string, string]),
  );
  const { ts, v1 } = parts;
  if (!ts || !v1) return false;
  const manifest = `id:${dataId};request-id:${xRequestId};ts:${ts};`;
  const expected = createHmac("sha256", secret).update(manifest).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(v1);
  return a.length === b.length && timingSafeEqual(a, b);
}
```

**Atención:** el SDK oficial de Go pone en **minúsculas** el `data.id` antes de firmar. Las órdenes tienen mayúsculas (`ORD01…`). Hay que comprobar en el simulador si el manifest usa el id tal cual o en minúsculas. Es el punto más fácil de equivocar.

### 6.3 Buenas prácticas que se derivan de la documentación

- Validar la firma **antes** de leer el cuerpo. Una firma inválida se rechaza sin guardar nada, igual que el webhook de Pey.
- Responder `200` rápido y procesar después.
- Deduplicar por `data.id` + tipo + `action`. Un mismo evento puede llegar más de una vez.
- Tratar el webhook como señal y no como fuente final: si hay duda, consultar `GET /v1/orders/{id}` una vez, dentro de la ruta de reconciliación manual (como `/api/charges/[id]/reconcile`).

---

## 7. Pruebas

### 7.1 Sin terminal física

- Al crear la aplicación se genera una **cuenta de prueba** (máx. 15). Sus datos están en *Credenciales → Prueba → Cuenta de prueba*.
- Se usa el **Access Token de prueba** (prefijo `APP_USR`, igual que el de producción; el entorno lo define la credencial, no el prefijo). Va sólo en el backend.
- Ya no se usa el header `x-test-scope: sandbox`. Esa era la forma de Payment Intents.
- Dispositivo virtual estándar: serial `SBX0000001`. Su id es `NEWLAND_N950__SBX0000001`.
- Simular estados sin pagar:

```bash
curl -X POST 'https://api.mercadopago.com/v1/orders/{ORDER_ID}/events' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer {ACCESS_TOKEN_DE_PRUEBA}' \
  -d '{
    "status": "processed",
    "payment_method_type": "credit_card",
    "installments": 1,
    "payment_method_id": "visa",
    "status_detail": "accredited"
  }'
```

  Responde `204`. Llega `order.processed` al webhook. El cambio puede tardar hasta 10 s (40 s para `action_required`), y la order pasa por `at_terminal` antes del estado final. `refunded` es directo.

### 7.2 Con terminal física en pruebas

- Se puede vincular una terminal física a la cuenta de prueba. Esto sirve para validar el flujo de terminal, pero **no** procesa pagos reales. Para pagos reales hay que usar una cuenta productiva.

### 7.3 Paso a producción

Según *Salir a producción*:

1. Reemplazar el token de prueba por el de producción en el backend.
2. Crear de nuevo sucursal y caja con el token de producción. Las de prueba quedan asociadas a la cuenta de prueba.
3. **Reasociar la terminal:** cerrar sesión en la terminal, escanear el QR con la cuenta productiva. Confirmar el modo `PDV` por API.
4. Configurar los webhooks en **modo productivo** con la URL de producción.
5. En OAuth para terceros: los webhooks van en la aplicación de la cuenta principal.

---

## 8. Propuesta de implementación (no ejecutada)

Siguiendo el patrón de Pey. Nada de esto está escrito todavía.

### 8.1 Adaptador

```
adapters/mercadopago-point/
  README.md      contrato, reglas y simulador
  types.ts       PointAdapter: createOrder, cancelOrder, refundOrder, getOrder, listTerminals, setOperatingMode
  contract.ts    centsToMpAmount, mapOrderStatus, validación de external_reference
  real.ts        cliente HTTP con timeout; resultados tipados, nunca lanza por negocio
  mock.ts        simulador solo en local/preview (igual que Pey)
  index.ts       getPointAdapter(): falla cerrado si no hay token o si es producción sin configurar
  *.test.ts
```

Reglas del adaptador:
- Una llamada por intención, con `X-Idempotency-Key` estable. Sin reintentos automáticos hasta validar el comportamiento (CU-6).
- Timeout y errores 5xx: resultado `uncertain`, igual que Pey.
- El token nunca se loguea. Los logs usan sólo `chargeId` y `order.id`.

### 8.2 Dominio y base de datos

- Nuevo método de cobro `terminal` en `modules/charges` (hoy `qr`, `pn`, `link`).
- Tabla **`point_terminals`**: `merchant_id`, `branch_id`, `caja_id`, `mp_store_id`, `mp_pos_id`, `terminal_id`, `operating_mode`, `environment`, `last_verified_at`.
- Tabla **`point_orders`**: `charge_id` (único), `mp_order_id` (único), `external_reference` (único), `terminal_id`, `status`, `status_detail`, `expires_at`, `created_at`, `updated_at`.
- Tabla **`mercadopago_credentials`** (solo servidor, cifrada): `merchant_id`, `mp_user_id`, `access_token_enc`, `refresh_token_enc`, `expires_at`. Si la fase inicial es de una sola cuenta, puede omitirse y usar sólo variables de entorno.
- En `payments`, ampliar la regla "exactamente uno de" para incluir `point_order_id`. Requiere migración con Drizzle y actualizar el check.
- Pendiente: decidir si un cobro admite varias orders (CU-4). Mi recomendación es sí, para reintentos.

### 8.3 Rutas

| Método | Ruta | Uso |
| --- | --- | --- |
| GET | `/api/point/terminals` | Lista terminales de la cuenta y sus modos |
| POST | `/api/point/terminals` | Asocia una caja con una terminal y verifica modo `PDV` |
| POST | `/api/charges` (método `terminal`) | Crea cobro y order |
| POST | `/api/point/orders/[id]/cancel` | Cancela según estado |
| POST | `/api/point/orders/[id]/refund` | Reembolso total o parcial |
| POST | `/api/webhooks/mercadopago` | Firma, dedupe y conciliación |
| GET | `/api/mercadopago/oauth/start` y `/callback` | Sólo si es multi-comercio |

### 8.4 Variables de entorno (solo servidor)

| Variable | Para qué | Notas |
| --- | --- | --- |
| `MERCADOPAGO_ACCESS_TOKEN` | Token de la cuenta propia (prueba o producción) | Nunca `NEXT_PUBLIC_` |
| `MERCADOPAGO_CLIENT_ID` | OAuth | Sólo multi-comercio |
| `MERCADOPAGO_CLIENT_SECRET` | OAuth | Sólo multi-comercio |
| `MERCADOPAGO_WEBHOOK_SECRET` | Firma `x-signature` | Igual que `PEY_WEBHOOK_SECRET` en su propósito |
| `MERCADOPAGO_PLATFORM_ID` / `MERCADOPAGO_INTEGRATOR_ID` | `integration_data` | Los asigna Mercado Pago. Pendiente de obtener |

Se añadirían a `.env.example` sin valores, igual que las de Pey.

### 8.5 Pruebas

- Unitarias: `centsToMpAmount`, verificación de firma (con firmas de ejemplo), mapeo de estados, validación de `external_reference`.
- Adaptador: respuestas simuladas de éxito, `409`, `422` y timeout.
- Base de datos: transiciones de cobro con webhooks duplicados y fuera de orden.
- E2E en prueba: crear, `processed`, `canceled`, `refunded` y `expired` con el simulador de Mercado Pago.

---

## 9. Riesgos y puntos abiertos

| # | Tema | Estado | Qué hacer |
| --- | --- | --- | --- |
| 1 | Modos `SELF_SERVICE` por modelo en México | La tabla del sitio mexicano no deja claro qué modelo admite qué modo | Confirmar con Mercado Pago antes de comprar |
| 2 | `platform_id` e `integrator_id` | Los asigna Mercado Pago. No están en la documentación pública | Solicitarlos en el alta |
| 3 | Reintento con la misma `X-Idempotency-Key` tras timeout | La documentación dice que devuelve el resultado original | Probar en el entorno de prueba (CU-6) |
| 4 | `data.id` en mayúsculas o minúsculas dentro del manifest | El SDK de Go normaliza a minúsculas | Probar con el simulador (sección 6.2) |
| 5 | Política de reintentos de webhooks | No la encontré en la documentación oficial | Diseñar como si pudieran llegar duplicados o tarde |
| 6 | Pre-configuración de cuotas por API | Requiere activación comercial | Contactar al equipo comercial si el piloto la necesita |
| 7 | Costo de la terminal y tasas | Hay que consultar la página oficial | Calcular antes de fijar precios |
| 8 | Ubicación de la sucursal | Errores afectan impuestos y facturación | Revisar dirección y coordenadas al crear la sucursal |
| 9 | Alcance de la arquitectura v1.0 | Dice "No POS completo" | Registrar un ADR antes de implementar |
| 10 | Versión de la documentación | La mayoría se consultó en `.com.ar`. Endpoints globales | Revisar de nuevo el sitio de México al implementar |

**Ventaja de seguridad:** el cobro con tarjeta lo procesa la terminal. CobraVoz sólo crea órdenes y recibe estados, así que no recibe datos de tarjeta. Esto reduce el alcance de cumplimiento frente a un cobro con tarjeta en línea. No es una evaluación de cumplimiento PCI.

---

## 10. Próximos pasos sugeridos

1. Crear la aplicación en Mercado Pago (prueba) y obtener el token de prueba y la cuenta de prueba.
2. Probar en el entorno de prueba: crear sucursal, caja, `terminals/v1/list`, crear order contra `SBX0000001`, simular `processed`, `canceled`, `refunded`, `expired`.
3. Confirmar los puntos 1 a 5 de la sección 9 con las pruebas.
4. Decidir multi-comercio (OAuth) o cuenta propia, y registrar un ADR.
5. Preparar el alta de producción (credenciales, terminal, webhooks).
6. Cuando se apruebe, convertir la sección 8 en work items del proyecto CobraVoz en Plane.

---

## 11. Fuentes

Documentación oficial de Mercado Pago Developers (consultada el 2026-12-20):

**Mercado Pago Point**
- Resumen (MX): https://www.mercadopago.com.mx/developers/es/docs/mp-point/overview
- Resumen (AR): https://www.mercadopago.com.ar/developers/es/docs/mp-point/overview
- Crear aplicación: https://www.mercadopago.com.ar/developers/es/docs/mp-point/create-application
- Configurar terminal (sucursal, caja, vinculación, modo): https://www.mercadopago.com.ar/developers/es/docs/mp-point/configure-terminal
- Integrar el procesamiento de pagos (orders, cancelar, reembolsar, consultar): https://www.mercadopago.com.ar/developers/es/docs/mp-point/payment-processing
- Configurar notificaciones (webhooks y firma): https://www.mercadopago.com.ar/developers/es/docs/mp-point/notifications
- Probar la integración (dispositivo virtual, simulación): https://www.mercadopago.com.ar/developers/es/docs/mp-point/integration-test
- Salir a producción: https://www.mercadopago.com.ar/developers/es/docs/mp-point/go-to-production
- Credenciales: https://www.mercadopago.com.ar/developers/es/docs/mp-point/resources/credentials (MX: https://www.mercadopago.com.mx/developers/es/docs/mp-point/resources/credentials)
- Cuentas de prueba: https://www.mercadopago.com.ar/developers/es/docs/mp-point/resources/test-accounts
- Estados de una order y de una transacción: https://www.mercadopago.com.ar/developers/es/docs/mp-point/resources/status-order-transaction
- Migración de Payment Intent API a Orders API: https://www.mercadopago.com.ar/developers/es/docs/mp-point/resources/migrate-payment-intent-to-orders
- Seguridad: https://www.mercadopago.com.ar/developers/es/docs/mp-point/resources/security/landing-hub

**Referencias de API**
- Crear order: https://www.mercadopago.com.ar/developers/es/reference/in-person-payments/point/orders/create-order/post
- Reembolsar una order: https://www.mercadopago.com.ar/developers/es/reference/in-person-payments/point/orders/refund-order/post
- Cancelar order: https://www.mercadopago.com.ar/developers/es/reference/in-person-payments/point/orders/cancel-order/post
- Obtener terminales: https://www.mercadopago.com.ar/developers/es/reference/in-person-payments/point/terminals/get-terminals/get
- Actualizar modo de operación: https://www.mercadopago.com.ar/developers/es/reference/in-person-payments/point/terminals/update-operation-mode/patch

**Autenticación y aplicaciones**
- Integraciones, introducción: https://www.mercadopago.com.ar/developers/es/docs/your-integrations/introduction
- OAuth, introducción: https://www.mercadopago.com.ar/developers/es/docs/security/oauth/introduction
- OAuth, obtener Access Token (authorization code y client credentials): https://www.mercadopago.com.ar/developers/es/docs/security/oauth/creation

**Código de referencia (firma de webhooks)**
- SDK oficial de Go, `pkg/webhook`: https://github.com/mercadopago/sdk-go/blob/v1.11.0/pkg/webhook/webhook.go

**Documentos internos del repo consultados**
- `adapters/pey/README.md`, `adapters/pey/index.ts`, `adapters/pey/contract.ts`, `adapters/pey/types.ts`
- `modules/charges/service.ts`, `modules/charges/types.ts`
- `adapters/db/schema/enums.ts`, `adapters/db/schema/merchants.ts`
- `docs/CobraVoz_Architecture_Specification_v1.0.md`
- `.env.example`
