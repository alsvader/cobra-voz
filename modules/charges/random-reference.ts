import { randomInt } from "node:crypto";
import { MAX_NUM_REF } from "./reference";

/** La generación aleatoria solo se usa en el servidor. */
export function randomNumRef(): number {
  return randomInt(0, MAX_NUM_REF + 1);
}
