"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChevronRight,
  MapPin,
  Plus,
  QrCode,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  CatalogSearch,
  ProductThumb,
} from "@/components/catalog/catalog-parts";
import {
  CategoryChips,
  categoriesOf,
} from "@/components/catalog/category-chips";
import { ShowMoreFooter, useShowMore } from "@/components/catalog/show-more";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { requestedProviderCents } from "@/components/charge/provider-amount";
import { ConfirmSkeletonContent } from "@/components/menu/loading-skeletons";
import { formatMxn } from "@/modules/charges/amount";
import { newIdempotencyKey } from "@/modules/charges/client";
import { normalizeMxPhone } from "@/modules/charges/phone";
import type { PublicBranch, PublicOffer } from "@/modules/menu/service";
import { cn } from "@/lib/utils";
import { orderPath, publicMenuPath } from "@/lib/routes";
import {
  ORDERS_EVENT,
  orderTimestamp,
  rememberStoredOrder,
  storedOrdersKey,
  storedOrderTokens,
} from "@/modules/menu/stored-orders";
import { fetchPurchases } from "@/modules/menu/purchases-client";

const subscribeHydration = () => () => {};

function syncReviewUrl(reviewing: boolean) {
  const url = new URL(window.location.href);
  if (reviewing) url.searchParams.set("vista", "pedido");
  else url.searchParams.delete("vista");
  if (url.href !== window.location.href)
    window.history.replaceState(window.history.state, "", url);
}

export function PublicMenu({
  publicCode,
  merchantName,
  title,
  branches,
  branch,
  offers,
  preview = false,
  pilotFixedCent = false,
  initialReviewing = false,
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
  initialReviewing?: boolean;
}) {
  const router = useRouter();
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pendingBranchId, setPendingBranchId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const cartKey = `cobravoz.carrito.${preview ? "preview." : ""}${publicCode}.${branch.id}`;
  const phoneKey = `${cartKey}.whatsapp`;
  const phoneFallback = useRef<Record<string, string>>({});
  const whatsapp = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("cobravoz-phone", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("cobravoz-phone", onChange);
      };
    },
    () => {
      try {
        return window.sessionStorage.getItem(phoneKey) ?? "";
      } catch {
        return phoneFallback.current[phoneKey] ?? "";
      }
    },
    () => "",
  );
  const validPhone = /^[0-9\s-]+$/.test(whatsapp)
    ? normalizeMxPhone(whatsapp)
    : null;
  function setWhatsapp(value: string) {
    phoneFallback.current[phoneKey] = value;
    try {
      if (value) window.sessionStorage.setItem(phoneKey, value);
      else window.sessionStorage.removeItem(phoneKey);
    } catch {
      /* Si se bloquea el almacenamiento, el número solo vive en memoria. */
    }
    window.dispatchEvent(new Event("cobravoz-phone"));
  }
  const reviewKey = `${cartKey}.confirmar`;
  const reviewFallback = useRef<Record<string, boolean>>({});
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
  const reviewing = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("cobravoz-review", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("cobravoz-review", onChange);
      };
    },
    () => {
      try {
        return window.sessionStorage.getItem(reviewKey) === "1";
      } catch {
        return reviewFallback.current[reviewKey] ?? false;
      }
    },
    () => initialReviewing,
  );
  function setReviewing(value: boolean) {
    reviewFallback.current[reviewKey] = value;
    try {
      const loadingKey = `cobravoz.vista.confirmar.${publicCode}`;
      if (value) {
        window.sessionStorage.setItem(reviewKey, "1");
        if (!preview) window.sessionStorage.setItem(loadingKey, branch.id);
      } else {
        window.sessionStorage.removeItem(reviewKey);
        if (!preview && window.sessionStorage.getItem(loadingKey) === branch.id)
          window.sessionStorage.removeItem(loadingKey);
      }
    } catch {
      /* La vista sigue disponible en memoria si se bloquea el almacenamiento. */
    }
    if (!preview) syncReviewUrl(value);
    window.dispatchEvent(new Event("cobravoz-review"));
  }
  const cartFallback = useRef<Record<string, string>>({});
  const cartSnapshot = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("cobravoz-cart", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("cobravoz-cart", onChange);
      };
    },
    () => {
      try {
        return window.localStorage.getItem(cartKey) ?? "{}";
      } catch {
        return cartFallback.current[cartKey] ?? "{}";
      }
    },
    () => "{}",
  );
  function saveCart(value: Record<string, number>, key = cartKey) {
    const serialized = JSON.stringify(value);
    cartFallback.current[key] = serialized;
    try {
      if (Object.keys(value).length === 0) window.localStorage.removeItem(key);
      else window.localStorage.setItem(key, serialized);
    } catch {
      /* Si el navegador bloquea el almacenamiento, la cesta vive en memoria. */
    }
    window.dispatchEvent(new Event("cobravoz-cart"));
  }
  let saved: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(cartSnapshot);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      saved = parsed as Record<string, unknown>;
  } catch {
    /* Un borrador inválido no debe romper el menú. */
  }
  const quantities: Record<string, number> = {};
  for (const offer of offers) {
    const value = saved[offer.productId];
    if (
      typeof value === "number" &&
      Number.isSafeInteger(value) &&
      value > 0 &&
      !offer.soldOut
    ) {
      quantities[offer.productId] = Math.min(
        value,
        99,
        Math.max(0, offer.availableUnits ?? 99),
      );
    }
  }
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
  const purchasesSnapshot = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener(ORDERS_EVENT, onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener(ORDERS_EVENT, onChange);
      };
    },
    () => {
      try {
        return JSON.stringify([
          window.localStorage.getItem(storedOrdersKey(publicCode)),
          window.localStorage.getItem(storageKey),
        ]);
      } catch {
        return "";
      }
    },
    () => "",
  );
  const [validatedPurchases, setValidatedPurchases] = useState<{
    publicCode: string;
    snapshot: string;
    found: boolean;
  } | null>(null);
  const [purchasesRevision, setPurchasesRevision] = useState(0);
  useEffect(() => {
    if (preview) return;
    const revalidate = () => setPurchasesRevision((revision) => revision + 1);
    window.addEventListener("focus", revalidate);
    window.addEventListener("online", revalidate);
    return () => {
      window.removeEventListener("focus", revalidate);
      window.removeEventListener("online", revalidate);
    };
  }, [preview]);
  useEffect(() => {
    if (preview || !purchasesSnapshot) return;
    const tokens = storedOrderTokens(publicCode);
    if (!tokens.length) return;
    const controller = new AbortController();
    fetchPurchases(publicCode, tokens, controller.signal, true)
      .then((orders) => {
        if (!controller.signal.aborted)
          setValidatedPurchases({
            publicCode,
            snapshot: purchasesSnapshot,
            found: orders.length > 0,
          });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setValidatedPurchases({
            publicCode,
            snapshot: purchasesSnapshot,
            found: false,
          });
      });
    return () => controller.abort();
  }, [publicCode, purchasesSnapshot, purchasesRevision, preview]);
  const hasOrders =
    validatedPurchases?.publicCode === publicCode &&
    validatedPurchases.snapshot === purchasesSnapshot &&
    validatedPurchases.found;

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
  const categories = categoriesOf(offers);
  const searchText = query.trim().toLocaleLowerCase("es-MX");
  const visibleOffers = offers.filter(
    (offer) =>
      (category == null || offer.category === category) &&
      (!searchText ||
        `${offer.name} ${offer.category}`
          .toLocaleLowerCase("es-MX")
          .includes(searchText)),
  );
  const { shown, containerRef, reset, showMore } = useShowMore(visibleOffers);
  const others = branches.filter((item) => item.id !== branch.id);
  const trialCents =
    pilotFixedCent && totalCents > 0
      ? requestedProviderCents(totalCents, { pilotFixedCent: true })
      : null;

  useEffect(() => {
    if (!reviewing) return;
    document.getElementById("pedido")?.closest("main")?.scrollTo?.({ top: 0 });
  }, [reviewing]);

  useEffect(() => {
    if (hydrated && !preview) syncReviewUrl(reviewing);
  }, [hydrated, preview, reviewing]);

  function setQuantity(productId: string, quantity: number) {
    const offer = offers.find((item) => item.productId === productId);
    if (!offer) return;
    const limit = offer.soldOut
      ? 0
      : Math.min(99, Math.max(0, offer.availableUnits ?? 99));
    const next = Math.max(0, Math.min(limit, quantity));
    const updated = { ...quantities };
    if (next === 0) delete updated[productId];
    else updated[productId] = next;
    setIdempotencyKey(null);
    saveCart(updated);
    if (!Object.keys(updated).length) {
      setWhatsapp("");
      setPhoneError(null);
    }
  }

  function clearCart() {
    saveCart({});
    setWhatsapp("");
    setPhoneError(null);
    setIdempotencyKey(null);
  }

  function goToBranch(branchId: string) {
    setPendingBranchId(null);
    setReviewing(false);
    clearCart();
    const destinationKey = `cobravoz.carrito.${preview ? "preview." : ""}${publicCode}.${branchId}`;
    try {
      window.localStorage.removeItem(destinationKey);
    } catch {
      /* La navegación sigue disponible. */
    }
    router.push(publicMenuPath(publicCode, branchId));
  }

  async function pay() {
    if (submitting.current) return;
    const phone = validPhone;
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
        reference?: string | null;
        totalCents?: number | null;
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
      rememberStoredOrder(publicCode, {
        token: body.accessToken,
        reference: typeof body.reference === "string" ? body.reference : null,
        totalCents:
          typeof body.totalCents === "number" ? body.totalCents : null,
        at: orderTimestamp(),
      });
      clearCart();
      setReviewing(false);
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

  if (initialReviewing && !hydrated) return <ConfirmSkeletonContent />;

  return (
    <div className="flex flex-col gap-5 py-2">
      <header
        className={cn("flex flex-col gap-2", reviewing && "hidden lg:flex")}
      >
        <div>
          <h1 className="text-[34px] leading-10 font-bold tracking-tight text-foreground">
            {merchantName}
          </h1>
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
      <div
        className={cn(
          "flex flex-col gap-5",
          reviewing && "hidden",
          !preview && "pb-[calc(7rem+env(safe-area-inset-bottom))]",
          preview &&
            "pb-[calc(11rem+env(safe-area-inset-bottom))] md:pb-[calc(7rem+env(safe-area-inset-bottom))]",
        )}
      >
        {preview ? (
          <p className="rounded-lg bg-primary-soft px-4 py-3 text-sm font-bold text-primary">
            Vista previa · No genera pedidos
          </p>
        ) : null}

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

        {!preview && hasOrders ? (
          <a
            href={`${publicMenuPath(publicCode)}/compras?sucursal=${encodeURIComponent(branch.id)}`}
            className="inline-flex min-h-11 items-center gap-1 self-start font-bold text-primary underline-offset-4 hover:underline"
          >
            <span>Mis compras</span>
            <ChevronRight aria-hidden="true" className="size-5" />
          </a>
        ) : null}

        <h2 className="sr-only">{title}</h2>
        <CatalogSearch
          id="menu-search"
          label="Buscar producto"
          value={query}
          onChange={(value) => {
            setQuery(value);
            reset();
          }}
        />
        {categories.length > 1 ? (
          <CategoryChips
            categories={categories}
            selected={category}
            onSelect={(value) => {
              setCategory(value);
              reset();
            }}
            className="mx-0 scroll-px-0 px-0 min-[360px]:mx-0 min-[360px]:scroll-px-0 min-[360px]:px-0"
          />
        ) : null}

        {offers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Esta sucursal todavía no tiene artículos visibles.
          </p>
        ) : visibleOffers.length === 0 ? (
          <div className="rounded-lg border border-border bg-surface p-5">
            <p>No hay productos que coincidan. El pedido no se modificó.</p>
            <Button
              type="button"
              variant="outline"
              size="md"
              className="mt-3"
              onClick={() => {
                setQuery("");
                setCategory(null);
                reset();
              }}
            >
              Limpiar búsqueda y filtros
            </Button>
          </div>
        ) : (
          <div ref={containerRef} className="flex flex-col gap-4">
            <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5">
              {shown.map((offer, index) => {
                const quantity = quantities[offer.productId] ?? 0;
                const stock = offer.soldOut
                  ? "Agotado"
                  : offer.availableUnits == null
                    ? null
                    : `Quedan ${offer.availableUnits}`;
                return (
                  <li
                    key={offer.productId}
                    data-row={index}
                    tabIndex={-1}
                    className="relative flex min-w-0 flex-col rounded-[12px] border border-border bg-surface p-2 min-[360px]:p-[10px]"
                  >
                    <OfferThumb
                      offer={offer}
                      publicCode={publicCode}
                      preview={preview}
                      className="aspect-square h-auto w-full min-[360px]:h-auto min-[360px]:w-full"
                    />
                    <div className="min-w-0 flex-1 self-stretch py-1">
                      <p className="break-words text-lg leading-6 font-bold">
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
                    <div className="flex shrink-0 flex-col items-start self-stretch py-1">
                      <p className="text-lg font-bold text-primary tabular-nums">
                        {formatMxn(offer.priceCents)}
                      </p>
                      <QuantityControl
                        gridPreview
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
            <div className="[&_button]:scroll-mb-24">
              <ShowMoreFooter
                shown={shown.length}
                total={visibleOffers.length}
                noun={(count) =>
                  count === 1 ? "1 producto" : `${count} productos`
                }
                onShowMore={showMore}
              />
            </div>
          </div>
        )}
        <div className="flex flex-col items-center gap-3 pb-4">
          <p className="text-sm text-ink-500">
            Powered by <strong className="text-foreground">CobraVoz</strong>
          </p>
        </div>
      </div>

      <aside
        className={cn(
          "mx-auto w-full max-w-2xl flex-col gap-4 min-[960px]:max-lg:landscape:max-w-none lg:max-w-none",
          reviewing ? "flex" : "hidden",
        )}
      >
        {preview ? (
          <p className="rounded-lg bg-primary-soft px-4 py-3 text-sm font-bold text-primary">
            Vista previa · No genera pedidos
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => setReviewing(false)}
          className="inline-flex min-h-11 items-center justify-start gap-2 text-lg font-bold text-primary"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          Volver al menú
        </button>
        <section id="pedido" className="flex flex-col gap-4">
          <h2 className="text-[34px] leading-10 font-bold">
            Confirmar tu pedido
          </h2>
          <p className="text-lg leading-6 font-bold text-foreground lg:hidden">
            {`${merchantName} · ${/^sucursal\b/i.test(branch.name) ? branch.name : `Sucursal ${branch.name}`}`}
            {branch.address ? (
              <span className="block text-base font-semibold text-ink-500">
                {branch.address}
              </span>
            ) : null}
          </p>
          <div className="flex flex-col gap-4 min-[960px]:max-lg:landscape:grid min-[960px]:max-lg:landscape:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] min-[960px]:max-lg:landscape:items-start min-[960px]:max-lg:landscape:gap-6 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
            <div className="flex min-w-0 flex-col gap-4">
              <div className="flex min-h-11 items-center justify-end gap-3 min-[960px]:max-lg:landscape:justify-between lg:justify-between">
                <h3 className="hidden text-lg font-bold min-[960px]:max-lg:landscape:block lg:block">
                  Productos
                </h3>
                {lines.length > 0 ? (
                  <button
                    type="button"
                    className="inline-flex min-h-11 items-center justify-end gap-2 self-end font-semibold text-status-error"
                    onClick={() => setConfirmClear(true)}
                  >
                    <Trash2 aria-hidden="true" className="size-5" />
                    Eliminar todos
                  </button>
                ) : null}
              </div>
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
                        <div className="flex items-center justify-end">
                          <p className="text-right text-sm font-bold tabular-nums">
                            <span className="sr-only">Subtotal </span>
                            {formatMxn(line.priceCents * line.quantity)}
                          </p>
                          <button
                            type="button"
                            aria-label={`Eliminar ${line.name} del pedido`}
                            className="flex size-11 shrink-0 items-center justify-center text-status-error"
                            onClick={() => setQuantity(line.productId, 0)}
                          >
                            <Trash2 aria-hidden="true" className="size-5" />
                          </button>
                        </div>
                        <QuantityControl
                          name={line.name}
                          cart
                          quantity={line.quantity}
                          disabled={
                            line.soldOut ||
                            line.quantity >=
                              Math.min(99, line.availableUnits ?? 99)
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
            </div>
            <div className="flex min-w-0 flex-col gap-4 min-[960px]:max-lg:landscape:sticky min-[960px]:max-lg:landscape:top-6 lg:sticky lg:top-6">
              <h3 className="hidden min-h-11 items-center text-lg font-bold min-[960px]:max-lg:landscape:flex lg:flex">
                Resumen del pedido
              </h3>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-financial p-4 text-on-financial">
                <div>
                  <p className="text-xl font-extrabold">Total</p>
                  <p className="mt-1 text-base font-bold">
                    {units} {units === 1 ? "producto" : "productos"}
                  </p>
                </div>
                <span className="text-2xl font-extrabold tabular-nums">
                  {formatMxn(totalCents)}{" "}
                  <span className="text-sm font-normal">MXN</span>
                </span>
              </div>
              {!preview && !branch.ordersPaused ? (
                <form
                  className="flex flex-col gap-4"
                  noValidate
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
                    required
                    onChange={(event) => {
                      setWhatsapp(event.target.value);
                      setPhoneError(null);
                      setIdempotencyKey(null);
                    }}
                    onBlur={() => {
                      if (whatsapp && !validPhone)
                        setPhoneError("Escribe un WhatsApp de 10 dígitos.");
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
                    className="text-lg font-extrabold"
                    disabled={
                      busy || (!attempt && (lines.length === 0 || !validPhone))
                    }
                  >
                    {!busy && !attempt ? <QrCode aria-hidden="true" /> : null}
                    {busy
                      ? "Abriendo el pago…"
                      : attempt
                        ? "Recuperar intento"
                        : "Pagar con CoDi"}
                  </Button>
                </form>
              ) : null}
            </div>
          </div>
        </section>

        <p className="pt-4 text-center text-sm text-ink-500">
          Powered by <strong className="text-foreground">CobraVoz</strong>
        </p>
      </aside>
      {!reviewing ? (
        <button
          type="button"
          aria-label={`Ver pedido, ${units} ${units === 1 ? "producto" : "productos"}, ${formatMxn(totalCents)}`}
          onClick={() => setReviewing(true)}
          disabled={units === 0}
          className={cn(
            "fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-16 max-w-shell items-center justify-between gap-3 rounded-lg bg-financial px-4 py-2 text-left text-on-financial disabled:cursor-not-allowed disabled:opacity-60 lg:min-h-20 lg:max-w-2xl lg:px-6",
            preview &&
              "bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-[max(0.75rem,env(safe-area-inset-bottom))]",
          )}
        >
          <span>
            <span className="block text-sm lg:text-base">
              {units} {units === 1 ? "producto" : "productos"}
            </span>
            <span className="block text-lg font-bold tabular-nums lg:text-2xl">
              {formatMxn(totalCents)}
            </span>
          </span>
          <span className="font-bold lg:text-xl">Ver pedido →</span>
        </button>
      ) : null}

      <ConfirmDialog
        open={confirmClear}
        title="¿Eliminar todos los productos?"
        description="Se vaciará tu pedido y volverás al menú."
        confirmLabel="Eliminar todos"
        cancelLabel="Cancelar"
        onConfirm={() => {
          clearCart();
          setConfirmClear(false);
          setReviewing(false);
        }}
        onCancel={() => setConfirmClear(false)}
      />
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
  className,
}: {
  offer: PublicOffer;
  publicCode: string;
  preview: boolean;
  className?: string;
}) {
  return (
    <ProductThumb
      className={className}
      productId={offer.productId}
      hasPhoto={offer.hasPhoto}
      src={
        preview
          ? `/api/productos/${offer.productId}/foto`
          : `/api/m/${publicCode}/foto/${offer.productId}`
      }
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
  gridPreview = false,
}: {
  name: string;
  quantity: number;
  disabled: boolean;
  onDecrease: () => void;
  onIncrease: () => void;
  cart?: boolean;
  gridPreview?: boolean;
}) {
  return (
    <span
      className={cn(
        "flex items-center text-primary",
        gridPreview &&
          "absolute top-3 right-3 rounded-full border border-primary bg-surface/75 shadow-sm",
      )}
    >
      <button
        type="button"
        aria-label={`Quitar ${name}${cart ? " del pedido" : ""}`}
        disabled={quantity === 0}
        onClick={onDecrease}
        className={cn(
          "flex size-11 items-center justify-center disabled:opacity-40",
          gridPreview && quantity === 0 && "hidden",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 items-center justify-center rounded-[7px] border border-border-interactive text-xl font-bold",
            gridPreview && "border-0",
          )}
        >
          {gridPreview && quantity === 1 ? (
            <>
              <Trash2 className="size-5" />
            </>
          ) : (
            "−"
          )}
        </span>
      </button>
      <span
        className={cn(
          "w-4 text-center font-bold text-foreground tabular-nums",
          gridPreview && quantity === 0 && "hidden",
        )}
      >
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
          className={cn(
            "flex size-8 items-center justify-center rounded-[7px] border border-border-interactive text-xl font-bold",
            gridPreview && "border-0",
          )}
        >
          {gridPreview ? <Plus className="size-[26px]" /> : "+"}
        </span>
      </button>
    </span>
  );
}
