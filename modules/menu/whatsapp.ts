import { formatMxn } from "@/modules/charges/amount";

/** Abre WhatsApp con el texto listo. El cliente o el operador pulsa Enviar. */
export function whatsAppLink(phone: string | null, text: string): string {
  return `https://wa.me/${phone ? `52${phone}` : ""}?text=${encodeURIComponent(text)}`;
}

export function customerShareText(input: {
  reference: string;
  branchName: string;
  lines: Array<{ name: string; quantity: number; lineTotalCents?: number }>;
  totalCents: number;
  receivedCents: number | null;
  statusLabel: string;
  trackingUrl: string;
  paymentMethod?: "codi" | "cash" | "transfer" | "pending";
  delivery?: {
    method: "pickup" | "delivery";
    address?: string | null;
    feeCents: number;
    suggestedDepositCents: number;
  };
}): string {
  const items = input.lines
    .map(
      (line) =>
        `${line.quantity} ${line.name}${line.lineTotalCents != null ? ` — ${formatMxn(line.lineTotalCents)}` : ""}`,
    )
    .join(", ");
  const money = [`Total del pedido: ${formatMxn(input.totalCents)}`];
  if (input.delivery) {
    money.unshift(`Entrega: ${formatMxn(input.delivery.feeCents)}`);
    money.push(
      `Anticipo sugerido: ${formatMxn(input.delivery.suggestedDepositCents)}`,
    );
  }
  if (input.paymentMethod && input.paymentMethod !== "codi") {
    const paid = input.receivedCents ?? 0;
    money.push(`Pagado: ${formatMxn(paid)}`);
    money.push(`Saldo pendiente: ${formatMxn(input.totalCents - paid)}`);
  } else if (
    input.receivedCents != null &&
    input.receivedCents !== input.totalCents
  ) {
    money.push(`Importe liquidado: ${formatMxn(input.receivedCents)}`);
  }
  return [
    `Pedido ${input.reference}`,
    `Sucursal: ${input.branchName}`,
    items,
    ...(input.delivery
      ? [
          input.delivery.method === "delivery"
            ? "Entrega a domicilio"
            : "Pasar a recoger",
          ...(input.delivery.method === "delivery" && input.delivery.address
            ? [`Dirección: ${input.delivery.address}`]
            : []),
        ]
      : []),
    ...money,
    ...(input.paymentMethod
      ? [
          `Método de pago: ${{ codi: "CoDi", cash: "Efectivo", transfer: "Transferencia", pending: "Por definir" }[input.paymentMethod]}`,
        ]
      : []),
    `Pago: ${input.statusLabel}`,
    input.trackingUrl,
  ].join("\n");
}

export function readyNoticeText(input: {
  reference: string;
  branchName: string;
  trackingUrl: string;
  deliveryMethod?: "pickup" | "delivery";
}): string {
  return [
    input.deliveryMethod === "delivery"
      ? `Tu pedido ${input.reference} está listo para entrega a domicilio desde ${input.branchName}.`
      : `Tu pedido ${input.reference} está listo para recoger en ${input.branchName}.`,
    input.trackingUrl,
  ].join("\n");
}

/** Mensaje que el comercio comparte desde cualquier etapa del tablero. */
export function merchantOrderShareText(input: {
  reference: string;
  branchName: string;
  fulfillment: "pending" | "confirmed" | "preparing" | "ready" | "delivered";
  catalogKind: "menu" | "catalog";
  deliveryMethod: "pickup" | "delivery";
  totalCents: number;
  paidCents: number;
  paymentMethod: string;
  paymentConfirmed: boolean;
  trackingUrl: string;
}): string {
  const stages = {
    pending: "Por confirmar",
    confirmed: input.catalogKind === "catalog" ? "Recibido" : "Confirmado",
    preparing:
      input.catalogKind === "catalog" ? "En surtido" : "En preparación",
    ready:
      input.deliveryMethod === "delivery"
        ? "Listo para entrega a domicilio"
        : "Listo para recoger",
    delivered: "Entregado",
  };
  const payment =
    input.paymentMethod === "codi"
      ? [`Pago: ${input.paymentConfirmed ? "Confirmado" : "En revisión"}`]
      : [
          `Pagado: ${formatMxn(input.paidCents)}`,
          `Saldo pendiente: ${formatMxn(Math.max(0, input.totalCents - input.paidCents))}`,
        ];
  return [
    `Pedido ${input.reference} · ${input.branchName}`,
    `Estado: ${stages[input.fulfillment]}`,
    `Total: ${formatMxn(input.totalCents)}`,
    ...payment,
    `Consulta tu pedido y su estado actualizado: ${input.trackingUrl}`,
  ].join("\n");
}
