/** Calcula importes en centavos; el anticipo es una referencia, no un cobro. */
export function menuOrderAmounts(input: {
  subtotalCents: number;
  deliveryFeeCents: number;
  delivery: boolean;
  suggestedDepositPercent: number;
}) {
  const { subtotalCents, deliveryFeeCents, delivery, suggestedDepositPercent } =
    input;
  if (
    !Number.isSafeInteger(subtotalCents) ||
    subtotalCents < 0 ||
    !Number.isSafeInteger(deliveryFeeCents) ||
    deliveryFeeCents < 0 ||
    !Number.isInteger(suggestedDepositPercent) ||
    suggestedDepositPercent < 0 ||
    suggestedDepositPercent > 100
  )
    throw new RangeError("Importes o porcentaje inválidos");

  const appliedDeliveryFeeCents = delivery ? deliveryFeeCents : 0;
  const totalCents = subtotalCents + appliedDeliveryFeeCents;
  if (
    !Number.isSafeInteger(totalCents) ||
    totalCents > Math.floor(Number.MAX_SAFE_INTEGER / 100)
  ) {
    throw new RangeError("Total fuera de rango");
  }
  return {
    subtotalCents,
    deliveryFeeCents: appliedDeliveryFeeCents,
    totalCents,
    suggestedDepositCents: Math.round(
      (totalCents * suggestedDepositPercent) / 100,
    ),
  };
}
