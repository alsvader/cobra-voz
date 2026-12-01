import { z } from "zod";

/** Misma regla que el alta: entre 2 y 80 caracteres, sin espacios de sobra. */
export const MERCHANT_NAME_MESSAGE =
  "Escribe el nombre del comercio, entre 2 y 80 caracteres.";

export const merchantNameSchema = z.string().trim().min(2).max(80);

/** Cuerpo de `PATCH /api/merchant`. Rechaza campos extra, como el de preferencias. */
export const updateMerchantNameSchema = z.strictObject({
  name: merchantNameSchema,
});
