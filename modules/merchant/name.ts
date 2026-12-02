import { z } from "zod";

/** Misma regla que el alta: entre 2 y 80 caracteres, sin espacios de sobra. */
export const MERCHANT_NAME_MESSAGE =
  "Escribe el nombre del comercio, entre 2 y 80 caracteres.";

export const MERCHANT_NAME_TAKEN_MESSAGE =
  "Ya tienes un negocio con ese nombre.";

/** Misma comparación para el alta y el renombre: sin mayúsculas ni espacios de sobra. */
export function sameMerchantName(left: string, right: string): boolean {
  return (
    left.trim().toLocaleLowerCase("es-MX") ===
    right.trim().toLocaleLowerCase("es-MX")
  );
}

export const merchantNameSchema = z.string().trim().min(2).max(80);

/** Cuerpo de `PATCH /api/merchant`. Rechaza campos extra, como el de preferencias. */
export const updateMerchantNameSchema = z.strictObject({
  name: merchantNameSchema,
});
