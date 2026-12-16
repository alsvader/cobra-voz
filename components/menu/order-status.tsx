"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatMxn } from "@/modules/charges/amount";
import { catalogLabels } from "@/modules/menu/labels";
import type { TrackedOrder } from "@/modules/menu/tracking";
import { customerShareText, whatsAppLink } from "@/modules/menu/whatsapp";

const PAYMENT = {
  missing: "Pago pendiente",
  created: "Pago pendiente",
  qr_uncertain: "Pago pendiente",
  waiting_payment: "Pago pendiente",
  paid: "Pago confirmado",
  expired: "Pago pendiente",
  locally_closed: "Pago pendiente",
  incident: "Pago en revisión",
} as const;

export function OrderStatus({
  order,
  trackingUrl,
}: {
  order: TrackedOrder;
  trackingUrl: string;
}) {
  const [copied, setCopied] = useState(false);
  const labels = catalogLabels(order.catalogKind);
  const steps = [
    labels.confirmed,
    labels.preparing,
    labels.ready,
    labels.delivered,
  ] as const;
  const current =
    order.fulfillment === "pending"
      ? -1
      : ["confirmed", "preparing", "ready", "delivered"].indexOf(
          order.fulfillment,
        );
  const paid = order.paymentStatus === "paid";
  const share =
    paid && order.businessWhatsapp && order.reference
      ? whatsAppLink(
          order.businessWhatsapp,
          customerShareText({
            reference: order.reference,
            branchName: order.branchName,
            lines: order.lines,
            totalCents: order.totalCents,
            receivedCents: order.receivedCents,
            statusLabel: PAYMENT[order.paymentStatus],
            trackingUrl,
          }),
        )
      : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 py-4">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">{order.merchantName}</h1>
        <p className="text-lg font-semibold">
          {order.reference ?? "Pedido guardado"}
        </p>
        <p className="text-sm text-muted-foreground">
          {order.branchName}
          {order.address ? ` · ${order.address}` : ""}
        </p>
      </header>

      <p className="text-base font-semibold">{PAYMENT[order.paymentStatus]}</p>
      {current >= 0 ? (
        <ol className="flex flex-col gap-2">
          {steps.map((label, index) => (
            <li
              key={label}
              className={
                index <= current
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground"
              }
              aria-current={index === current ? "step" : undefined}
            >
              {label}
            </li>
          ))}
        </ol>
      ) : null}

      <ul className="flex flex-col gap-2">
        {order.lines.map((line) => (
          <li
            key={`${line.name}-${line.unitPriceCents}`}
            className="flex justify-between gap-3"
          >
            <span>
              {line.quantity} {line.name}
            </span>
            <span className="tabular-nums">
              {formatMxn(line.lineTotalCents)}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-lg font-semibold tabular-nums">
        {`Total del pedido ${formatMxn(order.totalCents)}`}
      </p>
      {paid && order.receivedCents != null ? (
        <p className="text-sm font-semibold tabular-nums">
          {`Importe recibido ${formatMxn(order.receivedCents)}`}
        </p>
      ) : null}

      {order.paymentUrl && !paid ? (
        <a
          href={order.paymentUrl}
          className="inline-flex h-14 w-full items-center justify-center rounded-button bg-primary text-base font-semibold text-primary-foreground"
        >
          Continuar al pago
        </a>
      ) : null}

      <Button
        type="button"
        variant="outline"
        size="md"
        onClick={() => void copy()}
      >
        {copied ? "Enlace copiado" : "Copiar enlace de seguimiento"}
      </Button>
      <p className="pt-4 text-center text-sm text-ink-500">Powered by CobraVoz</p>
      {share ? (
        <a
          href={share}
          className="inline-flex h-12 items-center justify-center rounded-button border border-border px-5 text-base font-semibold"
        >
          Enviar pedido por WhatsApp
        </a>
      ) : null}
    </div>
  );
}
