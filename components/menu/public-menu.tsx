"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, MapPin, ShoppingCart } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { requestedProviderCents } from "@/components/charge/provider-amount";
import { formatMxn } from "@/modules/charges/amount";
import { newIdempotencyKey } from "@/modules/charges/client";
import { normalizeMxPhone } from "@/modules/charges/phone";
import type { PublicBranch, PublicOffer } from "@/modules/menu/service";
import { cn } from "@/lib/utils";
import { orderPath, publicMenuPath } from "@/lib/routes";

export function PublicMenu({
  publicCode,
  merchantName,
  title,
  branches,
  branch,
  offers,
  preview = false,
  pilotFixedCent = false,
}: {
  publicCode: string;
  merchantName: string;
  title: string;
  branches: PublicBranch[];
  branch: PublicBranch;
  offers: PublicOffer[];
  preview?: boolean;
  /** En el piloto real el enlace pide un centavo, no el total del pedido. */
  pilotFixedCent?: boolean;
}) {
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [category, setCategory] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [pendingBranchId, setPendingBranchId] = useState<string | null>(null);
  const [whatsapp, setWhatsapp] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const storageKey = `cobravoz.pedido.${publicCode}`;
  const attemptKey = `${storageKey}.intento`;
  const attempt = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("cobravoz-attempt", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("cobravoz-attempt", onChange);
      };
    },
    () => window.localStorage.getItem(attemptKey),
    () => null,
  );
  function saveAttempt(value: string | null) {
    if (value === null) window.localStorage.removeItem(attemptKey);
    else window.localStorage.setItem(attemptKey, value);
    window.dispatchEvent(new Event("cobravoz-attempt"));
  }
  const lastOrder = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      return () => window.removeEventListener("storage", onChange);
    },
    () => {
      const saved = window.localStorage.getItem(storageKey);
      return saved && /^[0-9a-f]{32}$/.test(saved) ? saved : null;
    },
    () => null,
  );

  const lines = offers
    .map((offer) => ({
      ...offer,
      quantity: quantities[offer.productId] ?? 0,
    }))
    .filter((line) => line.quantity > 0);
  const totalCents = lines.reduce(
    (sum, line) => sum + line.priceCents * line.quantity,
    0,
  );
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  const categories = [...new Set(offers.map((offer) => offer.category))].sort();
  const visibleOffers =
    category == null
      ? offers
      : offers.filter((offer) => offer.category === category);
  const others = branches.filter((item) => item.id !== branch.id);
  const trialCents =
    pilotFixedCent && totalCents > 0
      ? requestedProviderCents(totalCents, { pilotFixedCent: true })
      : null;

  useEffect(() => {
    if (!reviewing) return;
    document.getElementById("pedido")?.scrollIntoView?.({ block: "start" });
  }, [reviewing]);

  function setQuantity(productId: string, quantity: number) {
    const offer = offers.find((item) => item.productId === productId);
    const limit = Math.min(99, offer?.availableUnits ?? 99);
    setIdempotencyKey(null);
    setQuantities((current) => ({
      ...current,
      [productId]: Math.max(0, Math.min(limit, quantity)),
    }));
  }

  function goToBranch(branchId: string) {
    setPendingBranchId(null);
    setQuantities({});
    setIdempotencyKey(null);
    router.push(publicMenuPath(publicCode, branchId));
  }

  async function pay() {
    if (submitting.current) return;
    const phone = normalizeMxPhone(whatsapp);
    if (!attempt && !phone) {
      setPhoneError("Escribe un WhatsApp de 10 dígitos.");
      return;
    }
    const key = idempotencyKey ?? newIdempotencyKey();
    setIdempotencyKey(key);
    const payload =
      attempt ??
      JSON.stringify({
        branchId: branch.id,
        idempotencyKey: key,
        whatsapp: phone,
        lines: lines.map((line) => ({
          productId: line.productId,
          quantity: line.quantity,
          unitPriceCents: line.priceCents,
        })),
      });
    submitting.current = true;
    setBusy(true);
    setMessage(null);
    try {
      if (!attempt) saveAttempt(payload);
      const response = await fetch(`/api/m/${publicCode}/pedido`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
      });
      const body = (await response.json()) as {
        accessToken?: string;
        paymentUrl?: string | null;
        error?: { code?: string; message?: string };
        stale?: { name: string }[];
      };
      if (!response.ok || !body.accessToken) {
        if (
          [
            "stale",
            "invalid_phone",
            "empty",
            "invalid",
            "paused",
            "unavailable",
            "not_found",
            "provider_not_configured",
          ].includes(body.error?.code ?? "")
        )
          saveAttempt(null);
        const stale = body.stale?.map((line) => line.name).join(", ");
        setMessage(
          stale
            ? `Revisa ${stale} antes de pagar.`
            : (body.error?.message ?? "No pudimos abrir el pago."),
        );
        return;
      }
      window.localStorage.setItem(storageKey, body.accessToken);
      saveAttempt(null);
      if (body.paymentUrl) {
        window.location.assign(body.paymentUrl);
        return;
      }
      router.push(orderPath(body.accessToken));
    } catch {
      setMessage(
        "No sabemos si se creó el pedido. Recupera el intento para evitar duplicarlo.",
      );
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  function askBranch(branchId: string) {
    if (lines.length === 0) {
      goToBranch(branchId);
      return;
    }
    setPendingBranchId(branchId);
  }

  return (
    <div className="flex flex-col gap-5 py-2 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div
        className={cn(
          "flex flex-col gap-5",
          reviewing && "hidden lg:flex",
          units > 0 && !preview && "pb-16 lg:pb-0",
          units > 0 && preview && "md:pb-16 lg:pb-0",
        )}
      >
        {preview ? (
          <p className="rounded-lg bg-primary-soft px-4 py-3 text-sm font-bold text-primary">
            Vista previa · No genera pedidos
          </p>
        ) : null}
        <header className="flex flex-col gap-2">
          <div className="flex items-baseline justify-between gap-2 px-2">
            <h1 className="text-[34px] leading-10 font-bold tracking-tight text-foreground">
              {merchantName}
            </h1>
            <p className="text-sm font-semibold text-ink-500">{title}</p>
          </div>
          {others.length > 0 ? (
            <label className="relative flex min-h-12 items-center gap-2 rounded-[10px] border border-border bg-surface px-3">
              <MapPin
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <span className="sr-only">Sucursal</span>
              <select
                className="min-h-11 w-full bg-transparent font-bold"
                value={branch.id}
                onChange={(event) => askBranch(event.target.value)}
              >
                {branches.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <p className="flex items-center gap-2 font-semibold">
              <MapPin aria-hidden="true" className="size-5 text-primary" />
              {branch.name}
            </p>
          )}
          {branch.address ? (
            <p className="text-sm text-muted-foreground">{branch.address}</p>
          ) : null}
        </header>

        {attempt && !preview ? (
          <Notice tone="warning" label="Pedido pendiente de recuperar">
            No sabemos si se creó el pedido anterior.{" "}
            <button
              type="button"
              className="font-bold underline"
              onClick={() => {
                setReviewing(true);
                void pay();
              }}
              disabled={busy}
            >
              Recuperar intento
            </button>
          </Notice>
        ) : null}
        {branch.ordersPaused ? (
          <Notice tone="warning" label="Pedidos en pausa">
            El menú sigue visible. Por el momento esta sucursal no acepta
            pedidos nuevos.
          </Notice>
        ) : null}

        {categories.length > 1 ? (
          <div
            className="flex gap-2 overflow-x-auto pb-1"
            role="group"
            aria-label="Categoría"
          >
            <FilterChip
              label="Todos"
              selected={category == null}
              preview={preview}
              onClick={() => setCategory(null)}
            />
            {categories.map((name) => (
              <FilterChip
                key={name}
                label={name}
                selected={category === name}
                preview={preview}
                onClick={() => setCategory(name)}
              />
            ))}
          </div>
        ) : null}

        {offers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Esta sucursal todavía no tiene artículos visibles.
          </p>
        ) : visibleOffers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Ningún artículo coincide con esta categoría.
          </p>
        ) : (
          <ul className="flex flex-col gap-3 lg:grid lg:grid-cols-2">
            {visibleOffers.map((offer) => {
              const quantity = quantities[offer.productId] ?? 0;
              const stock = offer.soldOut
                ? "Agotado"
                : offer.availableUnits == null
                  ? null
                  : `Quedan ${offer.availableUnits}`;
              return (
                <li
                  key={offer.productId}
                  className="flex min-h-[108px] min-w-0 items-center gap-2 rounded-[12px] border border-border bg-surface p-2 min-[360px]:min-h-[112px] min-[360px]:gap-3 min-[360px]:p-[10px]"
                >
                  <OfferThumb
                    offer={offer}
                    publicCode={publicCode}
                    preview={preview}
                  />
                  <div className="min-w-0 flex-1 self-stretch py-1">
                    <p className="break-words text-base leading-5 font-bold">
                      {offer.name}
                    </p>
                    {offer.description ? (
                      <p className="mt-1 text-sm leading-[18px] text-ink-500">
                        {offer.description}
                      </p>
                    ) : null}
                    {stock ? (
                      <p className="mt-1 text-xs text-ink-500">{stock}</p>
                    ) : null}
                  </div>
                  <div className="flex w-[104px] shrink-0 flex-col items-end justify-between self-stretch py-1">
                    <p className="text-right text-base font-bold tabular-nums">
                      {formatMxn(offer.priceCents)}
                    </p>
                    <QuantityControl
                      name={offer.name}
                      quantity={quantity}
                      disabled={
                        offer.soldOut ||
                        quantity >= Math.min(99, offer.availableUnits ?? 99)
                      }
                      onDecrease={() =>
                        setQuantity(offer.productId, quantity - 1)
                      }
                      onIncrease={() =>
                        setQuantity(offer.productId, quantity + 1)
                      }
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {!preview ? (
          <div className="flex flex-col items-center gap-3 pb-4 lg:hidden">
            {lastOrder ? (
              <a
                href={orderPath(lastOrder)}
                className="font-semibold text-primary underline"
              >
                Ver mi último pedido
              </a>
            ) : null}
            <p className="text-sm text-ink-500">
              Powered by <strong className="text-foreground">CobraVoz</strong>
            </p>
          </div>
        ) : null}
        {preview ? (
          <div className="flex flex-col gap-4 md:hidden">
            <p className="flex justify-between rounded-lg border border-border bg-surface px-4 py-3 text-lg font-bold tabular-nums">
              <span>Total</span>
              <span>{formatMxn(totalCents)}</span>
            </p>
            <p className="text-center text-sm text-ink-500">
              Powered by CobraVoz
            </p>
          </div>
        ) : null}
      </div>

      <aside
        className={cn(
          "flex-col gap-4 lg:sticky lg:top-4",
          reviewing ? "flex" : "hidden lg:flex",
        )}
      >
        <button
          type="button"
          onClick={() => setReviewing(false)}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold lg:hidden"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Volver al menú
        </button>
        <section id="pedido" className="flex flex-col gap-4">
          <h2 className="text-[34px] leading-10 font-bold">Tu pedido</h2>
          <p className="text-sm text-ink-500 lg:hidden">
            {`${merchantName} · ${branch.name}`}
            {branch.address ? (
              <span className="block">{branch.address}</span>
            ) : null}
          </p>
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Todavía no agregas nada.
            </p>
          ) : (
            <ul className="divide-y divide-border overflow-hidden rounded-[12px] border border-border bg-surface px-[10px]">
              {lines.map((line) => (
                <li
                  key={line.productId}
                  className="flex min-w-0 items-center gap-2 py-3"
                >
                  <OfferThumb
                    offer={line}
                    publicCode={publicCode}
                    preview={preview}
                    compact
                  />
                  <div className="min-w-0 flex-1 self-stretch py-1">
                    <p className="break-words text-base leading-5 font-bold">
                      {line.name}
                    </p>
                    <p className="mt-1 text-xs text-ink-500">
                      Precio unitario
                      <br />
                      <span className="text-sm tabular-nums">
                        {formatMxn(line.priceCents)}
                      </span>
                    </p>
                  </div>
                  <div className="flex w-[104px] shrink-0 flex-col items-end justify-between self-stretch py-1">
                    <p className="text-right text-sm font-bold tabular-nums">
                      <span className="sr-only">Subtotal </span>
                      {formatMxn(line.priceCents * line.quantity)}
                    </p>
                    <QuantityControl
                      name={line.name}
                      cart
                      quantity={line.quantity}
                      disabled={
                        line.soldOut ||
                        line.quantity >= Math.min(99, line.availableUnits ?? 99)
                      }
                      onDecrease={() =>
                        setQuantity(line.productId, line.quantity - 1)
                      }
                      onIncrease={() =>
                        setQuantity(line.productId, line.quantity + 1)
                      }
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className="flex items-center justify-between rounded-[10px] border border-border bg-surface-subtle px-4 py-3 text-lg font-bold tabular-nums">
            <span>Total</span>
            <span>{formatMxn(totalCents)} MXN</span>
          </p>
        </section>

        {!preview && lastOrder ? (
          <a
            href={orderPath(lastOrder)}
            className="text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
          >
            Ver mi último pedido
          </a>
        ) : null}

        {!preview && !branch.ordersPaused ? (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              void pay();
            }}
          >
            <TextField
              label="WhatsApp"
              name="whatsapp"
              placeholder="10 dígitos"
              inputMode="tel"
              autoComplete="tel"
              value={whatsapp}
              error={phoneError ?? undefined}
              hint="Lo usaremos para avisarte sobre este pedido."
              onChange={(event) => {
                setWhatsapp(event.target.value);
                setPhoneError(null);
                setIdempotencyKey(null);
              }}
            />
            {trialCents != null ? (
              <p className="rounded-[10px] bg-[#FEF3C7] px-4 py-3 text-sm font-bold text-[#854D0E]">{`Importe de prueba: ${formatMxn(trialCents)} MXN`}</p>
            ) : null}
            {message ? (
              <Notice tone="warning" label="Revisa el pedido">
                {message}
              </Notice>
            ) : null}
            <Button
              type="submit"
              size="lg"
              disabled={busy || (!attempt && lines.length === 0)}
            >
              {busy
                ? "Abriendo el pago…"
                : attempt
                  ? "Recuperar intento"
                  : "Pagar con CoDi"}
            </Button>
          </form>
        ) : null}

        <p className="pt-4 text-center text-sm text-ink-500">
          Powered by <strong className="text-foreground">CobraVoz</strong>
        </p>
      </aside>
      {units > 0 && !reviewing ? (
        <button
          type="button"
          aria-label={`Ver pedido, ${units} unidades, ${formatMxn(totalCents)}`}
          onClick={() => setReviewing(true)}
          className={cn(
            "fixed inset-x-4 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-14 max-w-shell items-center justify-between rounded-[12px] bg-primary px-4 py-2 text-base font-bold text-primary-foreground lg:hidden",
            preview && "hidden md:flex",
          )}
        >
          <span className="flex items-center gap-2">
            <ShoppingCart aria-hidden="true" className="size-5" />
            Ver pedido
          </span>
          <span className="border-l border-white/60 pl-5 text-right tabular-nums">
            <span className="block text-xs">
              {units} {units === 1 ? "unidad" : "unidades"}
            </span>
            <span className="block text-lg">{formatMxn(totalCents)}</span>
          </span>
        </button>
      ) : null}

      <ConfirmDialog
        open={pendingBranchId != null}
        title="Cambiar de sucursal"
        description="Se vaciará el carrito. Los precios y las existencias serán los de la sucursal nueva."
        confirmLabel="Vaciar y cambiar"
        cancelLabel="Seguir aquí"
        onConfirm={() => {
          if (pendingBranchId) goToBranch(pendingBranchId);
        }}
        onCancel={() => setPendingBranchId(null)}
      />
    </div>
  );
}

function OfferThumb({
  offer,
  publicCode,
  preview,
  compact = false,
}: {
  offer: PublicOffer;
  publicCode: string;
  preview: boolean;
  compact?: boolean;
}) {
  if (!offer.hasPhoto) {
    return (
      <span
        aria-hidden="true"
        className={cn(
          "shrink-0 rounded-[10px] bg-surface-subtle",
          compact
            ? "size-12 min-[360px]:size-[76px]"
            : "size-16 min-[360px]:size-[94px]",
        )}
      />
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      alt=""
      src={
        preview
          ? `/api/productos/${offer.productId}/foto`
          : `/api/m/${publicCode}/foto/${offer.productId}`
      }
      className={cn(
        "shrink-0 rounded-[10px] object-cover",
        compact
          ? "size-12 min-[360px]:size-[76px]"
          : "size-16 min-[360px]:size-[94px]",
      )}
    />
  );
}

/** Misma estructura de controles que la venta de Caja; el borde visual es
 * compacto y cada botón conserva un área táctil de 44 px. */
function QuantityControl({
  name,
  quantity,
  disabled,
  onDecrease,
  onIncrease,
  cart = false,
}: {
  name: string;
  quantity: number;
  disabled: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  cart?: boolean;
}) {
  return (
    <span className="flex items-center text-primary">
      <button
        type="button"
        aria-label={`Quitar ${name}${cart ? " del pedido" : ""}`}
        disabled={quantity === 0}
        onClick={onDecrease}
        className="flex size-11 items-center justify-center disabled:opacity-40"
      >
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-[7px] border border-border-interactive text-xl font-bold"
        >
          −
        </span>
      </button>
      <span className="w-4 text-center font-bold text-foreground tabular-nums">
        {quantity}
      </span>
      <button
        type="button"
        aria-label={`Agregar ${name}${cart ? " al pedido" : ""}`}
        disabled={disabled}
        onClick={onIncrease}
        className="flex size-11 items-center justify-center disabled:opacity-40"
      >
        <span
          aria-hidden="true"
          className="flex size-8 items-center justify-center rounded-[7px] border border-border-interactive text-xl font-bold"
        >
          +
        </span>
      </button>
    </span>
  );
}

function FilterChip({
  label,
  selected,
  onClick,
  preview = false,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
  preview?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        selected
          ? "min-h-11 shrink-0 rounded-[10px] bg-primary px-3 text-sm font-bold text-primary-foreground"
          : "min-h-11 shrink-0 rounded-[10px] border border-border bg-surface px-3 text-sm font-semibold",
        preview && selected && "bg-primary text-primary-foreground",
      )}
    >
      {label}
    </button>
  );
}
