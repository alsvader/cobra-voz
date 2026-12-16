import { REAL_QR_AMOUNT_CENTS } from "@/adapters/pey/contract";

/**
 * Lo que el adaptador pide al banco para QR, notificación y enlace.
 * En local/preview el simulador usa el importe comercial. En el cliente real
 * el piloto pide un centavo. El mostrador no entra: el cliente escribe el monto.
 */
export function requestedProviderCents(
  commercialCents: number,
  options: { pilotFixedCent: boolean; simulatedQr?: boolean; openAmount?: boolean },
): number | null {
  if (options.openAmount) return null;
  if (options.simulatedQr || !options.pilotFixedCent) return commercialCents;
  return REAL_QR_AMOUNT_CENTS;
}
