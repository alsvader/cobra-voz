"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { formatMxn } from "@/modules/charges/amount";
import { newIdempotencyKey } from "@/modules/charges/client";
import type { BranchCatalogItem } from "@/modules/catalog/service";
import { chargePath } from "@/lib/routes";

type Line = BranchCatalogItem & { quantity: number };

export function RegisterCart({
  branchId,
  branchName,
  offers,
}: {
  branchId: string;
  branchName: string;
  offers: BranchCatalogItem[];
}) {
  const router = useRouter();
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [cancelOpen, setCancelOpen] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [cartStartedAt, setCartStartedAt] = useState<string | null>(null);
  const [priceCorrections, setPriceCorrections] = useState(0);

  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("es-MX");
    if (!text) return offers;
    return offers.filter((offer) =>
      `${offer.name} ${offer.category}`
        .toLocaleLowerCase("es-MX")
        .includes(text),
    );
  }, [offers, query]);

  const lines: Line[] = offers
    .map((offer) => ({ ...offer, quantity: quantities[offer.productId] ?? 0 }))
    .filter((line) => line.quantity > 0);
  const totalCents = lines.reduce(
    (sum, line) => sum + line.effectivePriceCents * line.quantity,
    0,
  );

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
    <div className="flex flex-col gap-5 py-4">
      <p className="text-sm text-muted-foreground">Sucursal {branchName}</p>
      <TextField
        label="Buscar"
        name="query"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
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

      <div className="flex items-center justify-between">
        <span className="font-semibold">Total</span>
        <span className="text-xl font-bold tabular-nums">
          {formatMxn(totalCents)}
        </span>
      </div>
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
    </div>
  );
}
