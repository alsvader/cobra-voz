"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { catalogLabels } from "@/modules/menu/labels";
import type { KitchenCard } from "@/modules/menu/kitchen";
import { merchantOrderShareText, whatsAppLink } from "@/modules/menu/whatsapp";
import { orderPath } from "@/lib/routes";
import { formatMxn } from "@/modules/charges/amount";

const COLUMNS = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "delivered",
] as const;

export function KitchenBoard({
  kind,
  cards,
  appUrl,
  initialTab = "confirmed",
}: {
  kind: "menu" | "catalog";
  cards: KitchenCard[];
  appUrl: string;
  initialTab?: "pending" | "confirmed";
}) {
  const router = useRouter();
  const labels = catalogLabels(kind);
  const names = {
    pending: "Por confirmar",
    confirmed: labels.confirmed,
    preparing: labels.preparing,
    ready: labels.ready,
    delivered: labels.delivered,
  };
  const [tab, setTab] = useState<(typeof COLUMNS)[number]>(initialTab);
  const [message, setMessage] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function advance(
    orderId: string,
    step: "confirmed" | "preparing" | "ready" | "delivered" | "cancelled",
  ) {
    if (pendingId) return;
    setPendingId(orderId);
    setMessage(null);
    try {
      const response = await fetch("/api/comandas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, step }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setMessage(data?.error?.message ?? "No pudimos actualizar la comanda.");
        return;
      }
      router.refresh();
    } finally {
      setPendingId(null);
    }
  }

  function tickets(status: (typeof COLUMNS)[number]) {
    const rows = cards.filter((card) => card.fulfillment === status);
    if (rows.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          No hay comandas en esta etapa.
        </p>
      );
    }
    return rows.map((card) => (
      <KitchenTicket
        key={card.id}
        card={card}
        appUrl={appUrl}
        originLabel={labels.noun}
        kind={kind}
        pending={pendingId === card.id}
        onAdvance={advance}
      />
    ));
  }

  return (
    <div className="flex flex-col gap-4 py-4">
      {message ? <p className="text-sm text-status-error">{message}</p> : null}
      <div
        className="grid grid-cols-2 gap-2 lg:hidden"
        role="group"
        aria-label="Etapa"
      >
        {COLUMNS.map((status) => {
          const count = cards.filter(
            (card) => card.fulfillment === status,
          ).length;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={tab === status}
              onClick={() => setTab(status)}
              className={
                tab === status
                  ? "min-h-11 rounded-md bg-primary-soft px-3 text-sm font-semibold text-primary"
                  : "min-h-11 rounded-md border border-border bg-surface px-3 text-sm font-semibold"
              }
            >
              {`${names[status]} · ${count}`}
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 lg:hidden">{tickets(tab)}</div>
      <div className="hidden overflow-x-auto lg:block">
        <div className="grid min-w-[75rem] grid-cols-5 gap-3">
          {COLUMNS.map((status) => {
            const count = cards.filter(
              (card) => card.fulfillment === status,
            ).length;
            return (
              <section
                key={status}
                aria-label={names[status]}
                className="flex min-w-[15rem] flex-col gap-3"
              >
                <h2 className="text-sm font-semibold">
                  {`${names[status]} · ${count}`}
                </h2>
                {tickets(status)}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function KitchenTicket({
  card,
  appUrl,
  originLabel,
  kind,
  pending,
  onAdvance,
}: {
  card: KitchenCard;
  appUrl: string;
  originLabel: string;
  kind: "menu" | "catalog";
  pending: boolean;
  onAdvance: (
    orderId: string,
    step: "confirmed" | "preparing" | "ready" | "delivered" | "cancelled",
  ) => Promise<void>;
}) {
  const minutes = card.waitingMinutes;
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"cash" | "transfer">("cash");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  const paymentAttempt = useRef<{
    idempotencyKey: string;
    amountCents: number;
    method: "cash" | "transfer";
  } | null>(null);
  async function recordPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(amount)) {
      setPaymentMessage("Escribe un importe válido.");
      return;
    }
    const [whole, fraction = ""] = amount.split(".");
    const amountCents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    const storageKey = `cobravoz.abono.${card.id}`;
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (!paymentAttempt.current && saved)
        paymentAttempt.current = JSON.parse(saved);
    } catch {
      /* El respaldo en memoria conserva el intento en esta vista. */
    }
    if (
      paymentAttempt.current &&
      (paymentAttempt.current.amountCents !== amountCents ||
        paymentAttempt.current.method !== method)
    ) {
      setPaymentMessage(
        "Hay un intento pendiente. Reintenta con el mismo importe y método.",
      );
      return;
    }
    paymentAttempt.current ??= {
      idempotencyKey: crypto.randomUUID(),
      amountCents,
      method,
    };
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify(paymentAttempt.current),
      );
    } catch {
      /* Sin almacenamiento, se mantiene en memoria. */
    }
    setPaymentBusy(true);
    try {
      const response = await fetch("/api/comandas/pagos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: card.id,
          amountCents,
          method,
          idempotencyKey: paymentAttempt.current.idempotencyKey,
        }),
      });
      if (!response.ok) {
        if (response.status < 500) {
          paymentAttempt.current = null;
          try {
            window.sessionStorage.removeItem(storageKey);
          } catch {
            /* No disponible. */
          }
        }
        setPaymentMessage("No se pudo registrar el pago; revisa el saldo.");
        return;
      }
      paymentAttempt.current = null;
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        /* No disponible. */
      }
      setPaymentMessage("Pago registrado.");
      setAmount("");
      router.refresh();
    } catch {
      setPaymentMessage(
        "No se pudo verificar el pago. Reintenta con el mismo importe.",
      );
    } finally {
      setPaymentBusy(false);
    }
  }
  const notice = card.accessToken
    ? whatsAppLink(
        card.customerWhatsapp,
        merchantOrderShareText({
          reference: card.reference,
          branchName: card.branchName,
          fulfillment: card.fulfillment,
          catalogKind: kind,
          deliveryMethod:
            card.deliveryMethod === "delivery" ? "delivery" : "pickup",
          totalCents: card.totalCents,
          paidCents: card.paidCents,
          paymentMethod: card.paymentMethod,
          paymentConfirmed: card.paymentConfirmed,
          trackingUrl: `${appUrl.replace(/\/$/, "")}${orderPath(card.accessToken)}`,
        }),
      )
    : null;

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <header className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">{card.reference}</h3>
        <span className="text-sm text-muted-foreground">{minutes} min</span>
      </header>
      <p className="text-sm text-muted-foreground">
        Recibido: <time dateTime={card.createdAt}>{card.createdAtLabel}</time>
      </p>
      <p className="text-sm">Nombre: {card.customerName ?? "No disponible"}</p>
      <ul className="text-sm">
        {card.lines.map((line) => (
          <li key={line.name}>
            {line.quantity} × {line.name}
          </li>
        ))}
      </ul>
      {card.deliveryMethod === "delivery" ? (
        <p className="text-sm">Entrega a domicilio: {card.deliveryAddress}</p>
      ) : (
        <p className="text-sm">Pasar a recoger</p>
      )}
      {card.paymentMethod !== "codi" ? (
        <>
          <p className="text-sm">
            Total: {formatMxn(card.totalCents)} · Pagado:{" "}
            {formatMxn(card.paidCents)} · Falta:{" "}
            {formatMxn(card.totalCents - card.paidCents)}
          </p>
          {card.payments.length ? (
            <details>
              <summary>Ver abonos</summary>
              <ul>
                {card.payments.map((payment) => (
                  <li key={payment.id}>
                    {formatMxn(payment.amountCents)} ·{" "}
                    {payment.method === "cash" ? "Efectivo" : "Transferencia"} ·{" "}
                    {payment.createdAt.slice(0, 10)}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}
          {card.paidCents < card.totalCents ? (
            <form onSubmit={recordPayment} className="flex flex-col gap-2">
              <label className="text-sm">
                Importe recibido{" "}
                <input
                  aria-label="Importe recibido"
                  className="w-full rounded border p-2"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </label>
              <select
                aria-label="Método recibido"
                value={method}
                onChange={(event) =>
                  setMethod(event.target.value as "cash" | "transfer")
                }
              >
                <option value="cash">Efectivo</option>
                <option value="transfer">Transferencia</option>
              </select>
              <Button type="submit" disabled={paymentBusy}>
                {paymentBusy ? "Registrando…" : "Registrar pago"}
              </Button>
            </form>
          ) : null}
          {paymentMessage ? <p role="status">{paymentMessage}</p> : null}
        </>
      ) : null}
      <p
        className={
          card.paymentConfirmed && !card.manualPaymentReview
            ? "w-fit rounded-full bg-status-success-soft px-3 py-1 text-sm font-semibold text-status-success"
            : "w-fit rounded-full bg-status-warning-soft px-3 py-1 text-sm font-semibold text-status-warning"
        }
      >
        {card.manualPaymentReview
          ? "Pago tardío en revisión"
          : card.paymentConfirmed
            ? "Pago confirmado"
            : card.paymentMethod === "codi"
              ? "Pago en revisión"
              : card.paidCents
                ? "Pago parcial"
                : "Pago pendiente"}
      </p>
      <p className="text-sm text-muted-foreground">
        {card.origin === "comanda_caja" ? "Creado en caja" : originLabel}
      </p>
      {card.fulfillment !== "delivered" ? (
        <button
          type="button"
          className="text-sm underline"
          disabled={pending}
          onClick={() => {
            if (
              window.confirm(
                "¿Cancelar este pedido? Si recibió pagos, acuerda la devolución con el cliente.",
              )
            )
              void onAdvance(card.id, "cancelled");
          }}
        >
          Cancelar pedido
        </button>
      ) : null}
      {card.fulfillment === "pending" ? (
        <Button
          type="button"
          disabled={pending}
          onClick={() => void onAdvance(card.id, "confirmed")}
        >
          Confirmar pedido
        </Button>
      ) : null}
      {card.fulfillment === "confirmed" ? (
        <Button
          type="button"
          size="md"
          disabled={pending}
          onClick={() => void onAdvance(card.id, "preparing")}
        >
          {pending ? "Actualizando…" : "Empezar"}
        </Button>
      ) : null}
      {card.fulfillment === "confirmed" || card.fulfillment === "preparing" ? (
        <Button
          type="button"
          size="md"
          variant={card.fulfillment === "preparing" ? "primary" : "secondary"}
          disabled={pending}
          onClick={() => void onAdvance(card.id, "ready")}
        >
          {pending ? "Actualizando…" : "Listo"}
        </Button>
      ) : null}
      {notice ? (
        <a
          href={notice}
          className="inline-flex h-12 items-center justify-center rounded-button border border-border px-5 text-center text-sm font-semibold"
        >
          Compartir por WhatsApp
        </a>
      ) : null}
      {card.fulfillment === "ready" ? (
        <Button
          type="button"
          size="md"
          disabled={pending}
          onClick={() => void onAdvance(card.id, "delivered")}
        >
          {pending ? "Actualizando…" : "Entregar"}
        </Button>
      ) : null}
      {card.fulfillment === "delivered" ? (
        <p className="text-sm font-semibold text-status-success">Entregado</p>
      ) : null}
    </article>
  );
}
