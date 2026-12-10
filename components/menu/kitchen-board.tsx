"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { catalogLabels } from "@/modules/menu/labels";
import type { KitchenCard } from "@/modules/menu/kitchen";
import { readyNoticeText, whatsAppLink } from "@/modules/menu/whatsapp";
import { orderPath } from "@/lib/routes";

const COLUMNS = ["confirmed", "preparing", "ready", "delivered"] as const;

export function KitchenBoard({
  kind,
  cards,
  appUrl,
}: {
  kind: "menu" | "catalog";
  cards: KitchenCard[];
  appUrl: string;
}) {
  const router = useRouter();
  const labels = catalogLabels(kind);
  const names = {
    confirmed: labels.confirmed,
    preparing: labels.preparing,
    ready: labels.ready,
    delivered: labels.delivered,
  };
  const [tab, setTab] = useState<(typeof COLUMNS)[number]>("confirmed");
  const [message, setMessage] = useState<string | null>(null);

  async function advance(
    orderId: string,
    step: "preparing" | "ready" | "delivered",
  ) {
    setMessage(null);
    const response = await fetch("/api/comandas", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, step }),
    });
    if (!response.ok) {
      setMessage("No pudimos actualizar la comanda.");
      return;
    }
    router.refresh();
  }

  function tickets(status: (typeof COLUMNS)[number]) {
    const rows = cards.filter((card) => card.fulfillment === status);
    if (rows.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">Nada en esta etapa.</p>
      );
    }
    return rows.map((card) => (
      <KitchenTicket
        key={card.id}
        card={card}
        appUrl={appUrl}
        originLabel={labels.noun}
        onAdvance={advance}
      />
    ));
  }

  return (
    <div className="flex flex-col gap-4 py-4">
      {message ? <p className="text-sm text-status-error">{message}</p> : null}
      <div className="flex gap-2 overflow-x-auto lg:hidden">
        {COLUMNS.map((status) => (
          <Button
            key={status}
            type="button"
            size="md"
            variant={tab === status ? "primary" : "outline"}
            onClick={() => setTab(status)}
          >
            {names[status]}
          </Button>
        ))}
      </div>
      <div className="flex flex-col gap-3 lg:hidden">{tickets(tab)}</div>
      <div className="hidden gap-3 lg:grid lg:grid-cols-4">
        {COLUMNS.map((status) => (
          <section
            key={status}
            aria-label={names[status]}
            className="flex flex-col gap-3"
          >
            <h2 className="text-sm font-semibold">{names[status]}</h2>
            {tickets(status)}
          </section>
        ))}
      </div>
    </div>
  );
}

function KitchenTicket({
  card,
  appUrl,
  originLabel,
  onAdvance,
}: {
  card: KitchenCard;
  appUrl: string;
  originLabel: string;
  onAdvance: (
    orderId: string,
    step: "preparing" | "ready" | "delivered",
  ) => Promise<void>;
}) {
  const minutes = card.waitingMinutes;
  const notice = whatsAppLink(
    card.customerWhatsapp,
    readyNoticeText({
      reference: card.reference,
      branchName: card.branchName,
      trackingUrl: `${appUrl.replace(/\/$/, "")}${orderPath(card.accessToken)}`,
    }),
  );

  return (
    <article className="flex flex-col gap-3 rounded-lg border border-border bg-surface p-4">
      <header className="flex items-start justify-between gap-2">
        <h3 className="font-semibold">{card.reference}</h3>
        <span className="text-sm text-muted-foreground">{minutes} min</span>
      </header>
      <ul className="text-sm">
        {card.lines.map((line) => (
          <li key={line.name}>
            {line.quantity} {line.name}
          </li>
        ))}
      </ul>
      <p className="text-sm font-semibold">
        {card.paymentConfirmed ? "Pago confirmado" : "Pago en revisión"}
      </p>
      <p className="text-sm text-muted-foreground">{originLabel}</p>
      {card.fulfillment === "confirmed" ? (
        <Button
          type="button"
          size="md"
          onClick={() => void onAdvance(card.id, "preparing")}
        >
          Empezar
        </Button>
      ) : null}
      {card.fulfillment === "confirmed" || card.fulfillment === "preparing" ? (
        <Button
          type="button"
          size="md"
          variant="secondary"
          onClick={() => void onAdvance(card.id, "ready")}
        >
          Listo
        </Button>
      ) : null}
      {card.fulfillment === "ready" || card.fulfillment === "delivered" ? (
        <a
          href={notice}
          className="inline-flex h-12 items-center justify-center rounded-button border border-border px-5 text-center text-sm font-semibold"
        >
          Avisar por WhatsApp
        </a>
      ) : null}
      {card.fulfillment === "ready" ? (
        <Button
          type="button"
          size="md"
          onClick={() => void onAdvance(card.id, "delivered")}
        >
          Entregado
        </Button>
      ) : null}
    </article>
  );
}
