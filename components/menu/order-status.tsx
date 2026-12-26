"use client";

import { useState } from "react";
import { Check, CircleCheck, Clock, Copy, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatMxn } from "@/modules/charges/amount";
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
  simulatorUrl = null,
}: {
  order: TrackedOrder;
  trackingUrl: string;
  simulatorUrl?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const steps = [
    "Confirmado",
    "En preparación",
    "Listo para entregar",
    "Entregado",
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
    <div className="flex min-h-[calc(100dvh-3rem)] flex-col gap-3 py-2">
      <header className="flex flex-col gap-2">
        <h1 className="text-[34px] leading-10 font-bold tracking-tight">
          {order.merchantName}
        </h1>
        <p className="flex items-center gap-2 font-semibold">
          <MapPin aria-hidden="true" className="size-5 text-primary" />
          {order.branchName}
        </p>
        {order.address ? (
          <p className="text-sm text-muted-foreground">{order.address}</p>
        ) : null}
      </header>
      <section className="flex flex-col gap-4 rounded-[12px] border border-border bg-surface p-3">
        <h2 className="text-xl font-bold">
          {order.reference ? `Pedido #${order.reference}` : "Pedido guardado"}
        </h2>
        <p
          className={`flex items-center gap-2 rounded-[10px] px-3 py-3 font-bold ${paid ? "bg-status-confirmed-soft text-status-confirmed" : "bg-[#FEF3C7] text-[#854D0E]"}`}
        >
          {paid ? (
            <CircleCheck aria-hidden="true" className="size-5" />
          ) : (
            <Clock aria-hidden="true" className="size-5" />
          )}
          {PAYMENT[order.paymentStatus]}
        </p>
        {paid && order.receivedCents != null ? (
          <p className="text-center text-sm tabular-nums">
            Importe recibido:{" "}
            <strong>{formatMxn(order.receivedCents)} MXN</strong>
          </p>
        ) : null}
        {!paid &&
        ["created", "waiting_payment", "qr_uncertain"].includes(
          order.paymentStatus,
        ) ? (
          <p className="text-base leading-6">
            Esperamos la confirmación de tu banco.
          </p>
        ) : null}
        {order.paymentStatus === "expired" ||
        order.paymentStatus === "locally_closed" ? (
          <p className="text-sm">
            Este enlace de pago ya no está vigente. Conserva este seguimiento
            para consultar cualquier actualización.
          </p>
        ) : null}
        {order.paymentStatus === "incident" ? (
          <p className="text-sm">Estamos revisando el estado de este pago.</p>
        ) : null}
        <p className="rounded-[10px] border border-border px-4 py-3 text-center font-semibold tabular-nums">
          Total del pedido
          <br />
          <strong className="text-xl">{formatMxn(order.totalCents)} MXN</strong>
        </p>
        {order.catalogKind === "menu" && current >= 0 ? (
          <ol
            className="relative flex flex-col gap-1 before:absolute before:top-5 before:bottom-5 before:left-[19px] before:w-px before:bg-border-interactive"
            aria-label="Progreso del pedido"
          >
            {steps.map((label, index) => (
              <li
                key={label}
                aria-current={index === current ? "step" : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-lg px-2 ${index === current ? "bg-status-confirmed-soft font-bold text-status-confirmed" : ""}`}
              >
                <span
                  aria-hidden="true"
                  className={`relative flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${index <= current ? "border-status-confirmed bg-status-confirmed text-white" : "border-border-interactive bg-surface"}`}
                >
                  {index < current ? (
                    <Check className="size-4" />
                  ) : index === current ? (
                    "•"
                  ) : (
                    ""
                  )}
                </span>
                {label}
              </li>
            ))}
          </ol>
        ) : null}
        <ul className="divide-y divide-border">
          {order.lines.map((line) => (
            <li
              key={`${line.name}-${line.unitPriceCents}`}
              className="flex justify-between gap-3 py-3"
            >
              <span>
                <strong className="block">{line.name}</strong>
                <span className="text-sm text-ink-500">
                  {line.quantity} × {formatMxn(line.unitPriceCents)}
                </span>
              </span>
              <strong className="tabular-nums">
                {formatMxn(line.lineTotalCents)}
              </strong>
            </li>
          ))}
        </ul>
        {order.paymentUrl && !paid ? (
          <a
            href={order.paymentUrl}
            className="inline-flex min-h-14 w-full items-center justify-center rounded-[10px] bg-primary px-4 text-base font-bold text-primary-foreground"
          >
            Continuar al pago
          </a>
        ) : null}
      </section>
      {simulatorUrl && paid ? (
        <a
          href={simulatorUrl}
          className="text-center text-sm font-semibold text-primary underline"
        >
          Abrir simulador de prueba local
        </a>
      ) : null}
      <Button
        type="button"
        variant="outline"
        size="md"
        className="w-full rounded-[10px] border-primary px-2 text-sm text-primary min-[360px]:text-base"
        onClick={() => void copy()}
      >
        <Copy aria-hidden="true" />{" "}
        {copied ? "Enlace copiado" : "Copiar enlace de seguimiento"}
      </Button>
      {share ? (
        <a
          href={share}
          className="inline-flex min-h-12 items-center justify-center rounded-button border border-border px-5 text-base font-semibold"
        >
          Enviar pedido por WhatsApp
        </a>
      ) : null}
      <p className="mt-auto pt-5 text-center text-sm text-ink-500">
        Powered by <strong className="text-foreground">CobraVoz</strong>
      </p>
    </div>
  );
}
