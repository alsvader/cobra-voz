"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Check,
  CircleCheck,
  Clock,
  Copy,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductThumb } from "@/components/catalog/catalog-parts";
import { formatMxn } from "@/modules/charges/amount";
import type { TrackedOrder } from "@/modules/menu/tracking";
import { customerShareText, whatsAppLink } from "@/modules/menu/whatsapp";
import { rememberViewedOrder } from "@/modules/menu/stored-orders";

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
  purchasesPath = null,
}: {
  order: TrackedOrder;
  trackingUrl: string;
  simulatorUrl?: string | null;
  purchasesPath?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    const publicCode = /^\/m\/([0-9a-f]{32})(?:\?|$)/.exec(order.menuPath)?.[1];
    if (!publicCode) return;
    const timestamp = Date.parse(order.createdAt);
    rememberViewedOrder(publicCode, {
      token: order.accessToken,
      reference: order.reference,
      totalCents: order.totalCents,
      at: Number.isNaN(timestamp) ? null : timestamp,
    });
  }, [
    order.menuPath,
    order.accessToken,
    order.createdAt,
    order.reference,
    order.totalCents,
  ]);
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
      <a
        href={purchasesPath ?? order.menuPath}
        className="inline-flex min-h-11 items-center justify-start gap-2 text-lg font-bold text-primary"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        {purchasesPath ? "Volver a mis pedidos" : "Volver al menú"}
      </a>
      <header className="flex flex-col gap-2 lg:order-first">
        <h1 className="text-[34px] leading-10 font-bold tracking-tight">
          {order.merchantName}
        </h1>
        <p className="flex items-center gap-2 text-base font-bold">
          <MapPin aria-hidden="true" className="size-5 text-primary" />
          {order.branchName}
        </p>
        {order.address ? (
          <p className="text-base font-semibold text-muted-foreground">
            {order.address}
          </p>
        ) : null}
      </header>
      <section className="flex flex-col gap-4 rounded-[12px] border border-border bg-surface p-3 lg:border-0 lg:bg-transparent lg:p-0">
        <h2 className="text-xl font-extrabold">
          {order.reference ? `Pedido #${order.reference}` : "Pedido guardado"}
        </h2>
        <div className="contents lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4 lg:rounded-[12px] lg:border lg:border-border lg:bg-surface lg:p-4">
            <p
              className={`flex items-center gap-2 rounded-[10px] px-3 py-3 text-lg font-bold ${paid ? "bg-status-success text-white" : "bg-[#FEF3C7] text-[#854D0E]"}`}
            >
              {paid ? (
                <CircleCheck aria-hidden="true" className="size-5" />
              ) : (
                <Clock aria-hidden="true" className="size-5" />
              )}
              {PAYMENT[order.paymentStatus]}
            </p>
            {paid && order.receivedCents != null ? (
              <p className="text-center text-base tabular-nums">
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
                Este enlace de pago ya no está vigente. Conserva este
                seguimiento para consultar cualquier actualización.
              </p>
            ) : null}
            {order.paymentStatus === "incident" ? (
              <p className="text-sm">
                Estamos revisando el estado de este pago.
              </p>
            ) : null}
            <p className="rounded-[10px] bg-financial px-4 py-4 text-center text-on-financial">
              <span className="text-base font-bold">Total del pedido</span>
              <br />
              <strong className="text-3xl font-extrabold tabular-nums">
                {formatMxn(order.totalCents)} MXN
              </strong>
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
                    className={`flex min-h-10 items-center gap-3 rounded-lg px-2 ${index === current ? "bg-status-success font-bold text-white" : ""}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`relative flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                        index === current
                          ? "border-white bg-white text-status-success"
                          : index < current
                            ? "border-status-confirmed bg-status-confirmed text-white"
                            : "border-border-interactive bg-surface"
                      }`}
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
            {order.paymentUrl && !paid ? (
              <a
                href={order.paymentUrl}
                className="order-last inline-flex min-h-14 w-full items-center justify-center rounded-[10px] bg-primary px-4 text-base font-bold text-primary-foreground lg:order-none"
              >
                Continuar al pago
              </a>
            ) : null}
          </div>
          <div className="contents lg:flex lg:min-w-0 lg:flex-col lg:gap-4 lg:rounded-[12px] lg:border lg:border-border lg:bg-surface lg:p-4">
            <h3 className="hidden text-xl font-extrabold lg:block">
              Productos
            </h3>
            <ul className="divide-y divide-border">
              {order.lines.map((line) => (
                <li
                  key={`${line.name}-${line.unitPriceCents}`}
                  className="flex min-w-0 items-center gap-3 py-3"
                >
                  <ProductThumb
                    hasPhoto={line.photoUrl != null}
                    src={line.photoUrl ?? undefined}
                  />
                  <span className="min-w-0 flex-1">
                    <strong className="block text-lg leading-6 font-extrabold break-words">
                      {line.name}
                    </strong>
                    <span className="text-base text-ink-500">
                      {line.quantity} × {formatMxn(line.unitPriceCents)}
                    </span>
                  </span>
                  <strong className="shrink-0 text-lg font-extrabold tabular-nums">
                    {formatMxn(line.lineTotalCents)}
                  </strong>
                </li>
              ))}
            </ul>
          </div>
        </div>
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
        className="w-full rounded-[10px] border-primary px-2 text-sm text-primary min-[360px]:text-base lg:w-auto lg:self-start lg:px-6"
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
