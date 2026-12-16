"use client";

import { useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { requestedProviderCents } from "@/components/charge/provider-amount";
import { formatMxn } from "@/modules/charges/amount";
import { newIdempotencyKey } from "@/modules/charges/client";
import { normalizeMxPhone } from "@/modules/charges/phone";
import type { PublicBranch, PublicOffer } from "@/modules/menu/service";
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
  const [pendingBranchId, setPendingBranchId] = useState<string | null>(null);
  const [whatsapp, setWhatsapp] = useState("");
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const storageKey = `cobravoz.pedido.${publicCode}`;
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

  function setQuantity(productId: string, quantity: number) {
    setIdempotencyKey(null);
    setQuantities((current) => ({
      ...current,
      [productId]: Math.max(0, Math.min(99, quantity)),
    }));
  }

  function goToBranch(branchId: string) {
    setPendingBranchId(null);
    setQuantities({});
    setIdempotencyKey(null);
    router.push(publicMenuPath(publicCode, branchId));
  }

  async function pay() {
    const phone = normalizeMxPhone(whatsapp);
    if (!phone) {
      setPhoneError("Escribe un WhatsApp de 10 dígitos.");
      return;
    }
    const key = idempotencyKey ?? newIdempotencyKey();
    setIdempotencyKey(key);
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch(`/api/m/${publicCode}/pedido`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId: branch.id,
          idempotencyKey: key,
          whatsapp: phone,
          lines: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitPriceCents: line.priceCents,
          })),
        }),
      });
      const body = (await response.json()) as {
        accessToken?: string;
        paymentUrl?: string | null;
        error?: { message?: string };
        stale?: { name: string }[];
      };
      if (!response.ok || !body.accessToken) {
        const stale = body.stale?.map((line) => line.name).join(", ");
        setMessage(
          stale
            ? `Revisa ${stale} antes de pagar.`
            : (body.error?.message ?? "No pudimos abrir el pago."),
        );
        return;
      }
      window.localStorage.setItem(storageKey, body.accessToken);
      if (body.paymentUrl) {
        window.location.assign(body.paymentUrl);
        return;
      }
      router.push(orderPath(body.accessToken));
    } catch {
      setMessage("No pudimos abrir el pago. Inténtalo de nuevo.");
    } finally {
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
    <div className="flex flex-col gap-5 py-4 lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
      <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold text-foreground">{merchantName}</h1>
        <p className="text-base text-ink-500">{`${title} · ${branch.name}`}</p>
        {branch.address ? (
          <p className="text-sm text-muted-foreground">{branch.address}</p>
        ) : null}
      </header>

      {preview ? (
        <Notice tone="info" label="Vista previa · No genera pedidos">
          Muestra los artículos visibles de esta sucursal. No crea pedidos ni
          publica el enlace.
        </Notice>
      ) : null}

      {branch.ordersPaused ? (
        <Notice tone="warning" label="Pedidos en pausa">
          El menú sigue visible. Por el momento esta sucursal no acepta pedidos
          nuevos.
        </Notice>
      ) : null}

      {others.length > 0 ? (
        <div className="flex flex-col gap-2">
          <p className="text-sm font-semibold">Otra sucursal</p>
          {others.map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="outline"
              size="md"
              className="justify-start"
              onClick={() => askBranch(item.id)}
            >
              <span className="flex flex-col items-start">
                <span>{item.name}</span>
                {item.address ? (
                  <span className="text-sm font-normal text-muted-foreground">
                    {item.address}
                  </span>
                ) : null}
              </span>
            </Button>
          ))}
        </div>
      ) : null}

      {categories.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Categoría">
          <FilterChip
            label="Todos"
            selected={category == null}
            onClick={() => setCategory(null)}
          />
          {categories.map((name) => (
            <FilterChip
              key={name}
              label={name}
              selected={category === name}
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
                className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3"
              >
                <span className="min-w-0">
                  {offer.hasPhoto && !preview ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      alt=""
                      src={`/api/m/${publicCode}/foto/${offer.productId}`}
                      className="mb-2 size-16 rounded-md object-cover"
                    />
                  ) : null}
                  <span className="block font-semibold">{offer.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatMxn(offer.priceCents)}
                    {stock ? ` · ${stock}` : ""}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Quitar ${offer.name}`}
                    disabled={quantity === 0}
                    onClick={() => setQuantity(offer.productId, quantity - 1)}
                  >
                    −
                  </Button>
                  <span className="w-6 text-center tabular-nums">
                    {quantity}
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={`Agregar ${offer.name}`}
                    disabled={offer.soldOut || quantity >= 99}
                    onClick={() => setQuantity(offer.productId, quantity + 1)}
                  >
                    +
                  </Button>
                </span>
              </li>
            );
          })}
        </ul>
      )}
      </div>

      <aside className="flex flex-col gap-4 lg:sticky lg:top-4">
      <section id="pedido" className="flex flex-col gap-3">
        <h2 className="text-lg font-semibold">Tu pedido</h2>
        {lines.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no agregas nada.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {lines.map((line) => (
              <li key={line.productId} className="flex flex-col gap-1">
                <span className="font-semibold">
                  {line.quantity} × {line.name}
                </span>
                <span className="text-sm text-ink-500 tabular-nums">
                  {`Precio unitario ${formatMxn(line.priceCents)} · Subtotal ${formatMxn(line.priceCents * line.quantity)}`}
                </span>
              </li>
            ))}
          </ul>
        )}
        {units > 0 ? (
          <p className="text-sm font-semibold text-ink-500">{`${units} unidades`}</p>
        ) : null}
        <p className="text-lg font-semibold tabular-nums">
          {`Total ${formatMxn(totalCents)}`}
        </p>
        {trialCents != null ? (
          <p className="text-sm text-ink-500">
            {`Importe de prueba ${formatMxn(trialCents)}. No es el total del pedido.`}
          </p>
        ) : null}
      </section>

      {lastOrder ? (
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
          {message ? (
            <Notice tone="warning" label="Revisa el pedido">
              {message}
            </Notice>
          ) : null}
          <Button type="submit" size="lg" disabled={busy || lines.length === 0}>
            {busy ? "Abriendo el pago…" : "Pagar con CoDi"}
          </Button>
        </form>
      ) : null}

      <p className="pt-4 text-center text-sm text-ink-500">Powered by CobraVoz</p>
      {units > 0 ? (
        <a
          href="#pedido"
          className="fixed inset-x-0 bottom-0 z-20 mx-auto flex min-h-12 max-w-shell items-center justify-between bg-financial px-4 text-sm font-semibold text-on-financial lg:hidden"
        >
          <span>Ver pedido</span>
          <span className="tabular-nums">{`${units} unidades · ${formatMxn(totalCents)}`}</span>
        </a>
      ) : null}
      </aside>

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

function FilterChip({
  label,
  selected,
  onClick,
}: {
  label: string;
  selected: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={
        selected
          ? "min-h-11 rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary"
          : "min-h-11 rounded-full border border-border bg-surface px-4 text-sm font-semibold"
      }
    >
      {label}
    </button>
  );
}
