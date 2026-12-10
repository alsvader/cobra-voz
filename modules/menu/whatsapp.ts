import { formatMxn } from "@/modules/charges/amount";

/** Abre WhatsApp con el texto listo. El cliente o el operador pulsa Enviar. */
export function whatsAppLink(phone: string, text: string): string {
  return `https://wa.me/52${phone}?text=${encodeURIComponent(text)}`;
}

export function customerShareText(input: {
  reference: string;
  branchName: string;
  lines: Array<{ name: string; quantity: number }>;
  totalCents: number;
  receivedCents: number | null;
  statusLabel: string;
  trackingUrl: string;
}): string {
  const items = input.lines
    .map((line) => `${line.quantity} ${line.name}`)
    .join(", ");
  const money = [`Total del pedido: ${formatMxn(input.totalCents)}`];
  if (input.receivedCents != null && input.receivedCents !== input.totalCents) {
    money.push(`Importe liquidado: ${formatMxn(input.receivedCents)}`);
  }
  return [
    `Pedido ${input.reference}`,
    `Sucursal: ${input.branchName}`,
    items,
    ...money,
    `Pago: ${input.statusLabel}`,
    input.trackingUrl,
  ].join("\n");
}

export function readyNoticeText(input: {
  reference: string;
  branchName: string;
  trackingUrl: string;
}): string {
  return [
    `Tu pedido ${input.reference} está listo para recoger en ${input.branchName}.`,
    input.trackingUrl,
  ].join("\n");
}
