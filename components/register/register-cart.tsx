"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { requestedProviderCents } from "@/components/charge/provider-amount";
import { formatMxn } from "@/modules/charges/amount";
import { newIdempotencyKey } from "@/modules/charges/client";
import type { BranchCatalogItem } from "@/modules/catalog/service";
import { chargePath } from "@/lib/routes";

type Line = BranchCatalogItem & { quantity: number };

export function RegisterCart({
  branchId,
  branchName,
  offers,
  pilotFixedCent = false,
}: {
  branchId: string;
  branchName: string;
  offers: BranchCatalogItem[];
  pilotFixedCent?: boolean;
}) {
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [cartStartedAt, setCartStartedAt] = useState<string | null>(null);
  const [priceCorrections, setPriceCorrections] = useState(0);

  const categories = useMemo(
    () => [...new Set(offers.map((offer) => offer.category))].sort(),
    [offers],
  );
  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("es-MX");
    return offers.filter((offer) => {
      if (category && offer.category !== category) return false;
      if (!text) return true;
      return `${offer.name} ${offer.category}`
        .toLocaleLowerCase("es-MX")
        .includes(text);
    });
  }, [offers, query, category]);

  const lines: Line[] = offers
    .map((offer) => ({ ...offer, quantity: quantities[offer.productId] ?? 0 }))
    .filter((line) => line.quantity > 0);
  const totalCents = lines.reduce(
    (sum, line) => sum + line.effectivePriceCents * line.quantity,
    0,
  );
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  const trialCents =
    pilotFixedCent && totalCents > 0
      ? requestedProviderCents(totalCents, { pilotFixedCent: true })
      : null;

  function setQuantity(productId: string, quantity: number) {
    setIdempotencyKey(null);
    setQuantities((current) => {
      const next = {
        ...current,
        [productId]: Math.max(0, Math.min(99, quantity)),
      };
      const hadItems = Object.values(current).some((value) => value > 0);
      const hasItems = Object.values(next).some((value) => value > 0);
      if (!hadItems && hasItems) setCartStartedAt(new Date().toISOString());
      if (!hasItems) {
        setCartStartedAt(null);
        setPriceCorrections(0);
      }
      return next;
    });
  }

  function clearCart() {
    setQuantities({});
    setCancelOpen(false);
    setMessage(null);
    setIdempotencyKey(null);
    setCartStartedAt(null);
    setPriceCorrections(0);
  }

  useEffect(() => {
    function emptyCart() {
      setQuantities({});
      setCancelOpen(false);
      setMessage(null);
      setIdempotencyKey(null);
      setCartStartedAt(null);
      setPriceCorrections(0);
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) emptyCart();
    }
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("popstate", emptyCart);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("popstate", emptyCart);
    };
  }, []);

  async function charge() {
    const key = idempotencyKey ?? newIdempotencyKey();
    setIdempotencyKey(key);
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/caja/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          idempotencyKey: key,
          lines: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitPriceCents: line.effectivePriceCents,
          })),
          cartStartedAt,
          priceCorrections,
        }),
      });
      const body = (await response.json()) as {
        charge?: { id: string };
        error?: { message?: string };
        stale?: { name: string }[];
      };
      if (!response.ok || !body.charge) {
        if (body.stale && body.stale.length > 0) {
          setPriceCorrections((count) => count + 1);
        }
        const stale = body.stale?.map((line) => line.name).join(", ");
        setMessage(
          stale
            ? `Revisa ${stale}. El total cambió.`
            : (body.error?.message ?? "No pudimos cobrar."),
        );
        return;
      }
      router.push(chargePath(body.charge.id));
    } catch {
      setMessage("No pudimos cobrar. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
      <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">Sucursal {branchName}</p>
      <TextField
        label="Buscar producto"
        name="query"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {categories.length > 1 ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Categoría">
          <FilterChip
            label="Todos"
            selected={category === null}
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
      <ul className="flex flex-col gap-3">
        {visible.map((offer) => {
          const blocked =
            offer.availability === "sold_out" ||
            (offer.availableUnits != null && offer.availableUnits <= 0);
          const quantity = quantities[offer.productId] ?? 0;
          return (
            <li
              key={offer.productId}
              className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface px-4 py-3"
            >
              <span>
                <span className="block font-semibold">{offer.name}</span>
                <span className="text-sm text-muted-foreground">
                  {formatMxn(offer.effectivePriceCents)}
                  {blocked ? " · Agotado" : ""}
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
                <span className="w-6 text-center tabular-nums">{quantity}</span>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label={`Agregar ${offer.name}`}
                  disabled={blocked || quantity >= 99}
                  onClick={() => setQuantity(offer.productId, quantity + 1)}
                >
                  +
                </Button>
              </span>
            </li>
          );
        })}
      </ul>
      {visible.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Ningún producto coincide. La venta no se modificó.
        </p>
      ) : null}
      </div>

      <aside id="venta" className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Venta actual</h2>
      {lines.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no agregas productos.</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {lines.map((line) => (
            <li key={line.productId} className="flex flex-col gap-1">
              <span className="font-semibold">
                {line.quantity} × {line.name}
              </span>
              <span className="text-sm text-ink-500 tabular-nums">
                {`Precio unitario ${formatMxn(line.effectivePriceCents)} · Subtotal ${formatMxn(line.effectivePriceCents * line.quantity)}`}
              </span>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between">
        <span className="font-semibold">Total comercial</span>
        <span className="text-xl font-bold tabular-nums">
          {formatMxn(totalCents)}
        </span>
      </div>
      {units > 0 ? (
        <p className="text-sm text-ink-500">{`${units} unidades`}</p>
      ) : null}
      {trialCents != null ? (
        <p className="text-sm text-ink-500">
          {`Importe de prueba ${formatMxn(trialCents)}. No es el total de la venta.`}
        </p>
      ) : null}
      {message ? (
        <Notice tone="warning" label="Revisa la venta">
          {message}
        </Notice>
      ) : null}
      <Button
        type="button"
        disabled={lines.length === 0 || busy}
        onClick={charge}
      >
        Cobrar
      </Button>
      <Button
        type="button"
        variant="outline"
        className="border-status-error text-status-error"
        disabled={lines.length === 0 || busy}
        onClick={() => setCancelOpen(true)}
      >
        Cancelar venta
      </Button>
      <ConfirmDialog
        open={cancelOpen}
        title="¿Cancelar la venta?"
        description="Se quitan los productos. No se cobra ni se apartan existencias."
        confirmLabel="Cancelar venta"
        cancelLabel="Seguir con la venta"
        busy={busy}
        onConfirm={clearCart}
        onCancel={() => setCancelOpen(false)}
      />
      {lines.length > 0 ? (
        <a
          href="#venta"
          className="sticky bottom-0 z-10 flex min-h-12 items-center justify-between rounded-lg bg-financial px-4 text-sm font-semibold text-on-financial lg:hidden"
        >
          <span>Ver venta</span>
          <span className="tabular-nums">{`${units} · ${formatMxn(totalCents)}`}</span>
        </a>
      ) : null}
      </aside>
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
