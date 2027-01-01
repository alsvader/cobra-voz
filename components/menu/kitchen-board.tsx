"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, X } from "lucide-react";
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

type PaymentAttempt = {
  idempotencyKey: string;
  amountCents: number;
  method: "cash" | "transfer";
};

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
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selectedCard = cards.find((card) => card.id === selectedId);
  const detailTrigger = useRef<HTMLButtonElement | null>(null);
  const paymentAttempts = useRef(new Map<string, PaymentAttempt>());
  const [messages, setMessages] = useState<Record<string, string>>({});
  const [pendingIds, setPendingIds] = useState<string[]>([]);
  const [awaitingIds, setAwaitingIds] = useState<string[]>([]);
  const boardRef = useRef<HTMLDivElement>(null);
  const focusAfterRefresh = useRef<{
    id: string;
    status: (typeof COLUMNS)[number];
  } | null>(null);
  const pendingRef = useRef(new Set<string>());
  const awaitingRefresh = useRef(new Map<string, KitchenCard["fulfillment"]>());

  function focusStage() {
    const targets = boardRef.current?.querySelectorAll<HTMLElement>(
      `[data-stage-focus="${tab}"]`,
    );
    Array.from(targets ?? [])
      .find((element) => element.getClientRects().length > 0)
      ?.focus();
  }

  function closeDetail() {
    setSelectedId(null);
    requestAnimationFrame(() => {
      const trigger = detailTrigger.current;
      if (trigger?.isConnected && trigger.getClientRects().length)
        trigger.focus();
      else focusStage();
    });
  }

  useEffect(() => {
    if (selectedId && !cards.some((card) => card.id === selectedId)) {
      // The server removed the order, e.g. after cancellation.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedId(null);
      requestAnimationFrame(() => {
        const targets = boardRef.current?.querySelectorAll<HTMLElement>(
          `[data-stage-focus="${tab}"]`,
        );
        Array.from(targets ?? [])
          .find((element) => element.getClientRects().length > 0)
          ?.focus();
      });
    }
  }, [cards, selectedId, tab]);

  useEffect(() => {
    const handleFocus = (event: FocusEvent) => {
      const focus = focusAfterRefresh.current;
      if (
        focus &&
        event.target instanceof Element &&
        !event.target.closest(`[data-order-id="${focus.id}"]`)
      ) {
        focusAfterRefresh.current = null;
      }
    };
    document.addEventListener("focusin", handleFocus);
    return () => document.removeEventListener("focusin", handleFocus);
  }, []);

  useEffect(() => {
    const released: string[] = [];
    for (const [id, previousStatus] of awaitingRefresh.current) {
      const card = cards.find((item) => item.id === id);
      if (!card || card.fulfillment !== previousStatus) {
        awaitingRefresh.current.delete(id);
        pendingRef.current.delete(id);
        released.push(id);
      }
    }
    const focus = focusAfterRefresh.current;
    if (focus && released.includes(focus.id)) {
      focusAfterRefresh.current = null;
      const targets = boardRef.current?.querySelectorAll<HTMLElement>(
        `[data-stage-focus="${focus.status}"]`,
      );
      const target =
        targets &&
        Array.from(targets).find(
          (element) => element.getClientRects().length > 0,
        );
      target?.focus();
    }
    if (released.length)
      // Synchronize the in-flight lock with the server-rendered order state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setPendingIds((ids) => ids.filter((id) => !released.includes(id)));
    if (released.length)
      setAwaitingIds((ids) => ids.filter((id) => !released.includes(id)));
  }, [cards]);

  async function advance(
    orderId: string,
    step: "confirmed" | "preparing" | "ready" | "delivered" | "cancelled",
  ) {
    if (pendingRef.current.has(orderId)) return;
    const active = document.activeElement;
    const shouldRestoreFocus =
      active instanceof HTMLElement &&
      !active.closest("dialog") &&
      Boolean(active.closest(`[data-order-id="${orderId}"]`));
    if (shouldRestoreFocus) {
      const current = cards.find((card) => card.id === orderId);
      if (current)
        focusAfterRefresh.current = {
          id: orderId,
          status: step === "cancelled" ? current.fulfillment : step,
        };
    }
    pendingRef.current.add(orderId);
    setPendingIds((ids) => [...ids, orderId]);
    setMessages((messages) => ({ ...messages, [orderId]: "" }));
    let succeeded = false;
    try {
      const response = await fetch("/api/comandas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, step }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => null);
        setMessages((messages) => ({
          ...messages,
          [orderId]:
            data?.error?.message ??
            "No pudimos actualizar la comanda. Inténtalo de nuevo.",
        }));
        return;
      }
      const current = cards.find((card) => card.id === orderId);
      if (current) {
        awaitingRefresh.current.set(orderId, current.fulfillment);
      }
      succeeded = Boolean(current);
      if (succeeded) setAwaitingIds((ids) => [...ids, orderId]);
      router.refresh();
    } catch {
      setMessages((messages) => ({
        ...messages,
        [orderId]: "No hay conexión. Intenta actualizar la comanda de nuevo.",
      }));
    } finally {
      if (!succeeded) {
        if (focusAfterRefresh.current?.id === orderId)
          focusAfterRefresh.current = null;
        pendingRef.current.delete(orderId);
        setPendingIds((ids) => ids.filter((id) => id !== orderId));
      }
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
        originLabel={labels.noun}
        onOpen={(trigger) => {
          detailTrigger.current = trigger;
          setSelectedId(card.id);
        }}
        pending={pendingIds.includes(card.id)}
        message={messages[card.id]}
        awaiting={awaitingIds.includes(card.id)}
        onRefresh={() => router.refresh()}
        onAdvance={advance}
      />
    ));
  }

  return (
    <div
      ref={boardRef}
      className="flex flex-col gap-4 py-4 lg:min-h-0 lg:flex-1 lg:pb-0"
    >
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
              data-stage-focus={status}
              aria-pressed={tab === status}
              onClick={() => setTab(status)}
              className={
                tab === status
                  ? "min-h-11 cursor-pointer rounded-md bg-primary px-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  : "min-h-11 cursor-pointer rounded-md border border-border bg-surface px-3 text-sm font-semibold transition-colors hover:border-primary hover:bg-primary-soft active:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              }
            >
              {`${names[status]} ·\u00a0${count}`}
            </button>
          );
        })}
      </div>
      <div className="flex flex-col gap-3 lg:hidden">{tickets(tab)}</div>
      <div className="hidden lg:flex lg:min-h-0 lg:flex-1 lg:flex-col">
        <p
          id="board-scroll-help"
          className="mb-2 text-sm text-muted-foreground"
        >
          Desplázate horizontalmente para ver todas las etapas.
        </p>
        <div
          role="region"
          aria-label="Tablero de comandas"
          aria-describedby="board-scroll-help"
          tabIndex={0}
          className="min-h-0 flex-1 overflow-x-auto overflow-y-hidden overscroll-x-contain rounded-lg focus-visible:outline-2 focus-visible:outline-primary"
        >
          <div className="grid h-full min-w-[80rem] grid-cols-5 gap-3">
            {COLUMNS.map((status) => {
              const count = cards.filter(
                (card) => card.fulfillment === status,
              ).length;
              return (
                <section
                  key={status}
                  aria-label={names[status]}
                  data-stage-focus={status}
                  tabIndex={-1}
                  className="flex h-full min-h-0 min-w-[15rem] flex-col gap-3 overflow-hidden rounded-lg border border-border bg-[#EFF4F1] p-3"
                >
                  <h2 className="flex shrink-0 flex-wrap items-center gap-2 bg-[#EFF4F1] py-1 text-base font-bold leading-6 text-foreground">
                    <span>{names[status]}</span>
                    <span className="rounded-full bg-[#dfeae6] px-2 text-sm font-semibold tabular-nums">
                      {count}
                    </span>
                  </h2>
                  <KitchenColumnScroll status={status} label={names[status]}>
                    {tickets(status)}
                  </KitchenColumnScroll>
                </section>
              );
            })}
          </div>
        </div>
      </div>
      {selectedCard ? (
        <KitchenDetail
          key={selectedCard.id}
          card={selectedCard}
          appUrl={appUrl}
          originLabel={labels.noun}
          kind={kind}
          paymentAttempts={paymentAttempts}
          pending={pendingIds.includes(selectedCard.id)}
          message={messages[selectedCard.id]}
          awaiting={awaitingIds.includes(selectedCard.id)}
          onRefresh={() => router.refresh()}
          onAdvance={advance}
          onClose={closeDetail}
        />
      ) : null}
    </div>
  );
}

function KitchenColumnScroll({
  status,
  label,
  children,
}: {
  status: (typeof COLUMNS)[number];
  label: string;
  children: ReactNode;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const dragOffset = useRef<number | null>(null);
  const [metrics, setMetrics] = useState({ viewport: 0, content: 0, top: 0 });
  const overflow = metrics.viewport > 0 && metrics.content > metrics.viewport;
  const maxScroll = Math.max(0, metrics.content - metrics.viewport);
  const thumbHeight = overflow
    ? Math.min(
        metrics.viewport,
        Math.max(32, metrics.viewport ** 2 / metrics.content),
      )
    : 0;
  const thumbTop = maxScroll
    ? ((metrics.viewport - thumbHeight) * metrics.top) / maxScroll
    : 0;

  function updateMetrics() {
    const scroll = scrollRef.current;
    if (!scroll) return;
    const next = {
      viewport: scroll.clientHeight,
      content: scroll.scrollHeight,
      top: scroll.scrollTop,
    };
    setMetrics((previous) =>
      previous.viewport === next.viewport &&
      previous.content === next.content &&
      previous.top === next.top
        ? previous
        : next,
    );
  }

  function moveThumb(event: React.PointerEvent<HTMLDivElement>) {
    if (dragOffset.current === null || !scrollRef.current) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const available = bounds.height - thumbHeight;
    if (available <= 0) return;
    const position = Math.max(
      0,
      Math.min(available, event.clientY - bounds.top - dragOffset.current),
    );
    scrollRef.current.scrollTop = (position / available) * maxScroll;
  }

  useEffect(() => {
    const scroll = scrollRef.current;
    const content = contentRef.current;
    if (!scroll || !content) return;
    const update = () => {
      const next = {
        viewport: scroll.clientHeight,
        content: scroll.scrollHeight,
        top: scroll.scrollTop,
      };
      setMetrics((previous) =>
        previous.viewport === next.viewport &&
        previous.content === next.content &&
        previous.top === next.top
          ? previous
          : next,
      );
    };
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(update);
    observer?.observe(scroll);
    observer?.observe(content);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <div className="flex min-h-0 flex-1 gap-1">
      <div
        id={`kitchen-column-${status}`}
        ref={scrollRef}
        data-column-scroll={status}
        data-overflow={overflow}
        role={overflow ? "region" : undefined}
        aria-label={overflow ? `Comandas: ${label}` : undefined}
        tabIndex={overflow ? 0 : undefined}
        onScroll={updateMetrics}
        className="kitchen-column-scroll min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-y-contain focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary"
      >
        <div ref={contentRef} className="flex flex-col gap-3">
          {children}
        </div>
      </div>
      {overflow ? (
        <div
          role="scrollbar"
          aria-label={`Desplazamiento vertical: ${label}`}
          aria-controls={`kitchen-column-${status}`}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={maxScroll}
          aria-valuenow={Math.min(maxScroll, Math.round(metrics.top))}
          tabIndex={0}
          className="relative w-3 shrink-0 cursor-pointer touch-none rounded-full focus-visible:outline-2 focus-visible:outline-primary"
          onPointerDown={(event) => {
            const thumb = event.currentTarget.firstElementChild;
            dragOffset.current =
              event.target === thumb
                ? event.clientY - thumb.getBoundingClientRect().top
                : thumbHeight / 2;
            event.currentTarget.setPointerCapture(event.pointerId);
            moveThumb(event);
          }}
          onPointerMove={moveThumb}
          onPointerUp={() => {
            dragOffset.current = null;
          }}
          onPointerCancel={() => {
            dragOffset.current = null;
          }}
          onKeyDown={(event) => {
            const scroll = scrollRef.current;
            if (!scroll) return;
            const deltas: Record<string, number> = {
              ArrowDown: 40,
              ArrowUp: -40,
              PageDown: metrics.viewport,
              PageUp: -metrics.viewport,
            };
            if (event.key === "Home") scroll.scrollTop = 0;
            else if (event.key === "End") scroll.scrollTop = maxScroll;
            else if (event.key in deltas) scroll.scrollTop += deltas[event.key];
            else return;
            event.preventDefault();
          }}
        >
          <div
            aria-hidden="true"
            className="absolute inset-x-[3px] rounded-full bg-[#9aada6] hover:bg-[#6c8780]"
            style={{ top: thumbTop, height: thumbHeight }}
          />
        </div>
      ) : null}
    </div>
  );
}

type TicketProps = {
  card: KitchenCard;
  pending: boolean;
  message?: string;
  awaiting: boolean;
  onRefresh: () => void;
  onAdvance: (
    orderId: string,
    step: "confirmed" | "preparing" | "ready" | "delivered" | "cancelled",
  ) => Promise<void>;
};

function PaymentBadge({ card }: { card: KitchenCard }) {
  return (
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
  );
}

function OrderLines({
  card,
  compact = false,
}: {
  card: KitchenCard;
  compact?: boolean;
}) {
  const shown = compact ? card.lines.slice(0, 3) : card.lines;
  return (
    <ul className={compact ? "space-y-2" : "space-y-3"}>
      {shown.map((line, index) => (
        <li
          key={`${line.name}-${index}`}
          className="flex items-start gap-2 text-base leading-6 text-foreground"
        >
          <span className="shrink-0 font-bold tabular-nums text-primary">
            {line.quantity} ×
          </span>{" "}
          <span className="min-w-0 break-words font-semibold">{line.name}</span>
        </li>
      ))}
      {compact && card.lines.length > shown.length ? (
        <li className="text-sm text-muted-foreground">
          +{card.lines.length - shown.length} productos más en el detalle
        </li>
      ) : null}
    </ul>
  );
}

function StageActions({
  card,
  pending,
  onAdvance,
}: Pick<TicketProps, "card" | "pending" | "onAdvance">) {
  return (
    <div className="flex flex-wrap gap-2 [&_button:enabled]:cursor-pointer [&_button:focus-visible]:outline-2 [&_button:focus-visible]:outline-offset-2 [&_button:focus-visible]:outline-primary">
      {card.fulfillment === "pending" ? (
        <Button
          className="w-full hover:bg-primary-hover active:bg-primary-pressed"
          size="md"
          disabled={pending}
          onClick={() => void onAdvance(card.id, "confirmed")}
        >
          {pending ? "Actualizando…" : "Confirmar pedido"}
        </Button>
      ) : null}
      {card.fulfillment === "confirmed" ? (
        <Button
          className="min-w-0 flex-1 hover:bg-primary-hover active:bg-primary-pressed"
          size="md"
          disabled={pending}
          onClick={() => void onAdvance(card.id, "preparing")}
        >
          {pending ? "Actualizando…" : "Empezar"}
        </Button>
      ) : null}
      {card.fulfillment === "confirmed" || card.fulfillment === "preparing" ? (
        <Button
          className={
            card.fulfillment === "preparing"
              ? "min-w-0 flex-1 hover:bg-primary-hover active:bg-primary-pressed"
              : "min-w-0 flex-1 hover:bg-[#c5e3df] active:bg-[#b6d9d4]"
          }
          size="md"
          variant={card.fulfillment === "preparing" ? "primary" : "secondary"}
          disabled={pending}
          onClick={() => void onAdvance(card.id, "ready")}
        >
          {pending ? "Actualizando…" : "Listo"}
        </Button>
      ) : null}
      {card.fulfillment === "ready" ? (
        <Button
          className="w-full hover:bg-primary-hover active:bg-primary-pressed"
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
    </div>
  );
}

function OrderFeedback({
  message,
  awaiting,
  onRefresh,
}: Pick<TicketProps, "message" | "awaiting" | "onRefresh">) {
  return (
    <>
      {awaiting ? (
        <div className="space-y-2" role="status">
          <p className="text-sm">
            Cambio enviado. Esperando el estado actualizado.
          </p>
          <Button
            type="button"
            variant="secondary"
            onClick={onRefresh}
            className="cursor-pointer hover:bg-[#c5e3df] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Volver a consultar
          </Button>
        </div>
      ) : null}
      {message ? (
        <p role="alert" className="text-sm text-status-error">
          {message}
        </p>
      ) : null}
    </>
  );
}

function KitchenTicket({
  card,
  originLabel,
  pending,
  message,
  awaiting,
  onRefresh,
  onAdvance,
  onOpen,
}: TicketProps & {
  originLabel: string;
  onOpen: (trigger: HTMLButtonElement) => void;
}) {
  return (
    <article
      data-order-id={card.id}
      className="flex min-w-0 flex-col gap-3 rounded-lg border border-border bg-surface p-4"
    >
      <header className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
        <h3 className="min-w-0 break-all font-semibold">{card.reference}</h3>
        <span className="text-sm text-muted-foreground">
          {card.waitingMinutes} min
        </span>
      </header>
      <PaymentBadge card={card} />
      <p className="text-sm text-muted-foreground">
        {card.origin === "comanda_caja" ? "Creado en caja" : originLabel}
      </p>
      <OrderLines card={card} compact />
      <OrderFeedback
        message={message}
        awaiting={awaiting}
        onRefresh={onRefresh}
      />
      <StageActions card={card} pending={pending} onAdvance={onAdvance} />
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={`Ver detalle de ${card.reference}`}
        onClick={(event) => onOpen(event.currentTarget)}
        className="min-h-11 cursor-pointer rounded-md text-sm font-semibold text-primary underline underline-offset-2 transition-colors hover:bg-primary-soft hover:text-primary-hover active:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        Ver detalle
      </button>
    </article>
  );
}

function KitchenDetail({
  card,
  appUrl,
  originLabel,
  kind,
  paymentAttempts,
  pending,
  message,
  awaiting,
  onRefresh,
  onAdvance,
  onClose,
}: TicketProps & {
  appUrl: string;
  originLabel: string;
  kind: "menu" | "catalog";
  paymentAttempts: React.RefObject<Map<string, PaymentAttempt>>;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pointerDownOutside = useRef(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const labels = catalogLabels(kind);
  const stageName = {
    pending: "Por confirmar",
    confirmed: labels.confirmed,
    preparing: labels.preparing,
    ready: labels.ready,
    delivered: labels.delivered,
  }[card.fulfillment];
  const router = useRouter();
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"cash" | "transfer">("cash");
  const [paymentMessage, setPaymentMessage] = useState("");
  const [paymentBusy, setPaymentBusy] = useState(false);
  async function recordPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{1,7}(?:\.\d{1,2})?$/.test(amount)) {
      setPaymentMessage("Escribe un importe válido.");
      return;
    }
    const [whole, fraction = ""] = amount.split(".");
    const amountCents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
    const storageKey = `cobravoz.abono.${card.id}`;
    let paymentAttempt = paymentAttempts.current.get(card.id);
    try {
      const saved = window.sessionStorage.getItem(storageKey);
      if (!paymentAttempt && saved) paymentAttempt = JSON.parse(saved);
    } catch {
      /* El respaldo en memoria conserva el intento en esta vista. */
    }
    if (
      paymentAttempt &&
      (paymentAttempt.amountCents !== amountCents ||
        paymentAttempt.method !== method)
    ) {
      setPaymentMessage(
        "Hay un intento pendiente. Reintenta con el mismo importe y método.",
      );
      return;
    }
    paymentAttempt ??= {
      idempotencyKey: crypto.randomUUID(),
      amountCents,
      method,
    };
    paymentAttempts.current.set(card.id, paymentAttempt);
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(paymentAttempt));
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
          idempotencyKey: paymentAttempt.idempotencyKey,
        }),
      });
      if (!response.ok) {
        if (response.status < 500) {
          paymentAttempts.current.delete(card.id);
          try {
            window.sessionStorage.removeItem(storageKey);
          } catch {
            /* No disponible. */
          }
        }
        setPaymentMessage("No se pudo registrar el pago; revisa el saldo.");
        return;
      }
      paymentAttempts.current.delete(card.id);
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

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    closeRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="kitchen-detail-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!paymentBusy) onClose();
      }}
      onPointerDown={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        pointerDownOutside.current =
          event.target === event.currentTarget &&
          (event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom);
      }}
      onClick={(event) => {
        const bounds = event.currentTarget.getBoundingClientRect();
        const outside =
          event.target === event.currentTarget &&
          (event.clientX < bounds.left ||
            event.clientX > bounds.right ||
            event.clientY < bounds.top ||
            event.clientY > bounds.bottom);
        if (pointerDownOutside.current && outside && !paymentBusy) onClose();
        pointerDownOutside.current = false;
      }}
      className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border-0 bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/50 md:inset-y-0 md:left-auto md:right-0 md:h-dvh md:max-h-none md:w-[min(30rem,90vw)] md:rounded-none"
    >
      <div
        data-order-id={card.id}
        className="flex flex-col gap-4 p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:p-6"
      >
        <header className="flex items-start justify-between gap-4">
          <div>
            <h2 id="kitchen-detail-title" className="text-xl font-bold">
              Detalle de comanda
            </h2>
            <p className="mt-2 break-all text-2xl font-bold">
              {card.reference}
            </p>
          </div>
          <button
            ref={closeRef}
            type="button"
            aria-label="Cerrar detalle"
            disabled={paymentBusy}
            onClick={onClose}
            className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-foreground transition-colors hover:border-primary hover:bg-primary-soft hover:text-primary-hover active:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            <X aria-hidden="true" className="size-7" strokeWidth={2.25} />
          </button>
        </header>
        <div className="flex flex-wrap gap-2">
          <p className="w-fit rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
            {stageName}
          </p>
          <PaymentBadge card={card} />
        </div>
        <section className="space-y-2 rounded-lg border border-border p-4">
          <h3 className="font-semibold">Pedido</h3>
          <p className="text-sm text-muted-foreground">
            {card.origin === "comanda_caja" ? "Creado en caja" : originLabel} ·{" "}
            {card.waitingMinutes} min
          </p>
          <p className="text-sm text-muted-foreground">
            Recibido:{" "}
            <time dateTime={card.createdAt}>{card.createdAtLabel}</time>
          </p>
          <OrderLines card={card} />
        </section>
        <section className="space-y-2 rounded-lg border border-border p-4">
          <h3 className="font-semibold">Cliente y entrega</h3>
          <p className="text-sm">
            Nombre: {card.customerName ?? "No disponible"}
          </p>
          {card.deliveryMethod === "delivery" ? (
            <p className="break-words text-sm">
              Entrega a domicilio: {card.deliveryAddress}
            </p>
          ) : (
            <p className="text-sm">Pasar a recoger</p>
          )}
        </section>
        <section className="flex flex-col gap-4 rounded-xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
              <CreditCard aria-hidden="true" className="size-5" />
            </span>
            <h3 className="text-lg font-bold">Pago</h3>
          </div>
          {card.paymentMethod !== "codi" ? (
            <>
              <dl
                aria-label="Resumen del pago"
                className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-lg bg-surface-subtle p-4"
              >
                <div className="min-w-0">
                  <dt className="text-sm font-medium text-muted-foreground">
                    Total:
                  </dt>
                  <dd className="mt-1 break-words text-base font-semibold tabular-nums">
                    {formatMxn(card.totalCents)}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-sm font-medium text-muted-foreground">
                    Pagado:
                  </dt>
                  <dd className="mt-1 break-words text-base font-semibold tabular-nums">
                    {formatMxn(card.paidCents)}
                  </dd>
                </div>
                <div className="col-span-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 border-t border-border pt-3">
                  <dt className="text-sm font-semibold">Falta:</dt>
                  <dd className="break-all text-xl font-bold tabular-nums text-foreground">
                    {formatMxn(card.totalCents - card.paidCents)}
                  </dd>
                </div>
              </dl>
              {card.payments.length ? (
                <details className="rounded-lg border border-border px-3 py-2">
                  <summary className="cursor-pointer rounded-md py-1 text-sm font-semibold text-primary transition-colors hover:text-primary-hover hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                    Ver abonos
                  </summary>
                  <ul className="mt-2 divide-y divide-border border-t border-border">
                    {card.payments.map((payment) => (
                      <li
                        key={payment.id}
                        className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-3"
                      >
                        <p className="text-base font-bold tabular-nums text-foreground">
                          {formatMxn(payment.amountCents)}
                        </p>
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                          <span className="font-semibold text-foreground">
                            {payment.method === "cash"
                              ? "Efectivo"
                              : "Transferencia"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <time dateTime={payment.createdAt}>
                            {payment.createdAt.slice(0, 10)}
                          </time>
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : null}
              {card.paidCents < card.totalCents ? (
                <form
                  onSubmit={recordPayment}
                  className="flex flex-col gap-3 border-t border-border pt-4"
                >
                  <label className="text-sm font-semibold">
                    Importe recibido{" "}
                    <input
                      aria-label="Importe recibido"
                      className="mt-2 min-h-12 w-full rounded-md border border-border-interactive bg-surface px-3 text-base font-normal text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      inputMode="decimal"
                      value={amount}
                      onChange={(event) => {
                        const next = event.target.value.replace(",", ".");
                        if (/^\d{0,7}(?:\.\d{0,2})?$/.test(next))
                          setAmount(next);
                      }}
                    />
                  </label>
                  <select
                    aria-label="Método recibido"
                    className="min-h-12 w-full cursor-pointer rounded-md border border-border-interactive bg-surface px-3 text-base text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    value={method}
                    onChange={(event) =>
                      setMethod(event.target.value as "cash" | "transfer")
                    }
                  >
                    <option value="cash">Efectivo</option>
                    <option value="transfer">Transferencia</option>
                  </select>
                  <Button
                    type="submit"
                    disabled={paymentBusy || amount.length === 0}
                    className="cursor-pointer hover:bg-primary-hover active:bg-primary-pressed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    {paymentBusy ? "Registrando…" : "Registrar pago"}
                  </Button>
                </form>
              ) : null}
              {paymentMessage ? <p role="status">{paymentMessage}</p> : null}
            </>
          ) : (
            <p className="text-sm">Método: CoDi</p>
          )}
        </section>
        <OrderFeedback
          message={message}
          awaiting={awaiting}
          onRefresh={onRefresh}
        />
        <StageActions
          card={card}
          pending={pending || paymentBusy}
          onAdvance={onAdvance}
        />
        {notice ? (
          <a
            href={notice}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-button bg-[#25D366] px-5 py-2 text-center text-sm font-semibold text-white transition-colors hover:bg-[#20bd5a] active:bg-[#1ca750] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            {/* WhatsApp glyph from Simple Icons (CC0-1.0). */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="size-5 shrink-0"
            >
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
            </svg>
            Compartir por WhatsApp
          </a>
        ) : null}
        {card.fulfillment !== "delivered" ? (
          <button
            type="button"
            className="min-h-11 cursor-pointer rounded-md text-sm text-status-error underline underline-offset-2 transition-colors hover:bg-status-error-soft hover:text-danger-ink active:bg-status-error-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-status-error disabled:cursor-not-allowed disabled:opacity-60"
            disabled={pending || paymentBusy}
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
      </div>
    </dialog>
  );
}
