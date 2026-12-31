"use client";

import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ClipboardList, Info, Plus } from "lucide-react";
import { RegisterViewContext } from "@/components/register/register-frame";
import { CashRegisterIcon } from "@/components/shell/cash-register-icon";
import {
  CatalogSearch,
  ProductThumb,
} from "@/components/catalog/catalog-parts";
import { CategoryChips } from "@/components/catalog/category-chips";
import { ShowMoreFooter, useShowMore } from "@/components/catalog/show-more";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Notice } from "@/components/ui/notice";
import { requestedProviderCents } from "@/components/charge/provider-amount";
import { formatMxn, parseAmountToCents } from "@/modules/charges/amount";
import { newIdempotencyKey } from "@/modules/charges/client";
import type { BranchCatalogItem } from "@/modules/catalog/service";
import { chargePath } from "@/lib/routes";

type Line = BranchCatalogItem & { quantity: number };
type StaleLine = {
  productId: string;
  name: string;
  reason: "missing" | "sold_out" | "price" | "stock";
  effectivePriceCents: number | null;
  availableUnits: number | null;
};

export function RegisterCart({
  branchId,
  branchName,
  offers,
  photoIds = [],
  pilotFixedCent = false,
  deliveryFeeCents = 0,
}: {
  branchId: string;
  branchName: string;
  offers: BranchCatalogItem[];
  photoIds?: string[];
  pilotFixedCent?: boolean;
  deliveryFeeCents?: number;
}) {
  const router = useRouter();
  const [catalog, setCatalog] = useState(offers);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [localSaleView, setLocalSaleView] = useState(false);
  const frame = useContext(RegisterViewContext);
  const saleView = frame?.saleView ?? localSaleView;
  const setSaleView = frame?.setSaleView ?? setLocalSaleView;
  const [cancelOpen, setCancelOpen] = useState(false);
  const [pendingExit, setPendingExit] = useState<
    | { kind: "link"; href: string }
    | { kind: "back" }
    | { kind: "reload" }
    | null
  >(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [orderOpen, setOrderOpen] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [deliveryMethod, setDeliveryMethod] = useState<"pickup" | "delivery">(
    "pickup",
  );
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [orderKey, setOrderKey] = useState<string | null>(null);
  const [orderUncertain, setOrderUncertain] = useState(false);

  const [paymentStep, setPaymentStep] = useState<
    "closed" | "method" | "cash" | "success"
  >("closed");
  const [cashInput, setCashInput] = useState("");
  const [cashError, setCashError] = useState<string | null>(null);
  const [cashResult, setCashResult] = useState<{
    totalCents: number;
    tenderedCents: number;
    changeCents: number;
  } | null>(null);
  const [cashPending, setCashPending] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cashStorageKey = `cobra-cash-pending:${branchId}`;
  const [uncertain, setUncertain] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const [cartStartedAt, setCartStartedAt] = useState<string | null>(null);
  const [priceCorrections, setPriceCorrections] = useState(0);
  const inFlight = useRef(false);
  const navigatingToCharge = useRef(false);
  const saleHeading = useRef<HTMLHeadingElement>(null);
  const catalogHeading = useRef<HTMLHeadingElement>(null);

  const categories = useMemo(
    () =>
      [...new Set(catalog.map((offer) => offer.category).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b, "es-MX"),
      ),
    [catalog],
  );
  const visible = useMemo(() => {
    const text = query.trim().toLocaleLowerCase("es-MX");
    return catalog.filter(
      (offer) =>
        (!category || offer.category === category) &&
        (!text ||
          `${offer.name} ${offer.category}`
            .toLocaleLowerCase("es-MX")
            .includes(text)),
    );
  }, [catalog, query, category]);
  const { shown, containerRef, reset, showMore } = useShowMore(visible);
  const lines: Line[] = catalog
    .map((offer) => ({ ...offer, quantity: quantities[offer.productId] ?? 0 }))
    .filter((line) => line.quantity > 0);
  const totalCents = lines.reduce(
    (sum, line) => sum + line.effectivePriceCents * line.quantity,
    0,
  );
  const units = lines.reduce((sum, line) => sum + line.quantity, 0);
  const receivedAmount = parseAmountToCents(cashInput);
  const receivedError = cashInput.trim()
    ? !receivedAmount.ok
      ? "Escribe un importe válido con hasta dos decimales."
      : receivedAmount.cents < totalCents
        ? "El importe recibido debe cubrir el total."
        : null
    : null;
  const trialCents =
    pilotFixedCent && totalCents > 0
      ? requestedProviderCents(totalCents, { pilotFixedCent: true })
      : null;
  const locked = busy || uncertain || orderUncertain || cashPending;
  const hasItems = units > 0;
  const lockedRef = useRef(locked);
  useEffect(() => {
    lockedRef.current = locked;
  }, [locked]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (sessionStorage.getItem(cashStorageKey)) {
        setCashPending(true);
        setPaymentStep("cash");
        setCashError(
          "No se confirmó el resultado. Reintenta para recuperar la misma venta.",
        );
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [cashStorageKey]);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (paymentStep !== "closed" && !dialog.open) dialog.showModal();
    if (paymentStep === "closed" && dialog.open) dialog.close();
    if (paymentStep === "cash" && !cashPending)
      dialog.querySelector<HTMLInputElement>("#cash-received")?.focus();
  }, [paymentStep, cashPending]);

  async function submitCash() {
    if (inFlight.current) return;
    const saved = sessionStorage.getItem(cashStorageKey);
    const amount = parseAmountToCents(cashInput);
    if (!saved && (!amount.ok || amount.cents < totalCents)) {
      setCashError("Escribe un importe recibido igual o mayor al total.");
      return;
    }
    const payload = saved
      ? JSON.parse(saved)
      : {
          branchId,
          idempotencyKey: newIdempotencyKey(),
          tenderedCents: amount.ok ? amount.cents : 0,
          lines: lines.map((line) => ({
            productId: line.productId,
            quantity: line.quantity,
            unitPriceCents: line.effectivePriceCents,
          })),
        };
    sessionStorage.setItem(cashStorageKey, JSON.stringify(payload));
    setCashPending(true);
    inFlight.current = true;
    setBusy(true);
    setCashError(null);
    try {
      const response = await fetch("/api/caja/efectivo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const body = await response.json();
      if (!response.ok) {
        if (
          body.error?.code !== "stale" &&
          body.error?.code !== "invalid" &&
          body.error?.code !== "invalid_request"
        ) {
          setCashError(
            body.error?.message ??
              "No se pudo recuperar la venta. Contacta a soporte.",
          );
          return;
        }
        sessionStorage.removeItem(cashStorageKey);
        setCashPending(false);
        setCashError(body.error?.message ?? "No pudimos registrar el pago.");
        if (body.error?.code === "stale") {
          if (Array.isArray(body.stale) && body.stale.length) {
            const stale = body.stale as StaleLine[];
            setCatalog((current) =>
              current.map((offer) => {
                const change = stale.find(
                  (item) => item.productId === offer.productId,
                );
                return change
                  ? {
                      ...offer,
                      effectivePriceCents:
                        change.effectivePriceCents ?? offer.effectivePriceCents,
                      availableUnits: change.availableUnits,
                      availability:
                        change.reason === "sold_out" ||
                        change.reason === "missing"
                          ? "sold_out"
                          : offer.availability,
                    }
                  : offer;
              }),
            );
            setQuantities((current) => {
              const next = { ...current };
              for (const item of stale) {
                if (item.reason === "missing" || item.reason === "sold_out")
                  next[item.productId] = 0;
                else if (item.availableUnits != null)
                  next[item.productId] = Math.min(
                    next[item.productId] ?? 0,
                    Math.max(0, item.availableUnits),
                  );
              }
              return next;
            });
            setCashInput("");
          }
          setPaymentStep("closed");
          setMessage(
            "Los precios o existencias cambiaron. Revisa la venta antes de cobrar nuevamente.",
          );
        }
        return;
      }
      sessionStorage.removeItem(cashStorageKey);
      setCashPending(false);
      setCashResult(body);
      setPaymentStep("success");
    } catch {
      setCashError(
        "No se confirmó el resultado. Reintenta para recuperar la misma venta.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  function setQuantity(productId: string, quantity: number) {
    if (locked) return;
    const offer = catalog.find((item) => item.productId === productId);
    if (!offer) return;
    const max =
      offer.availability === "sold_out"
        ? 0
        : Math.min(99, offer.availableUnits ?? 99);
    const nextQuantity = Math.max(0, Math.min(max, quantity));
    const next = { ...quantities, [productId]: nextQuantity };
    if (units === 0 && nextQuantity > 0) {
      navigatingToCharge.current = false;
      setCartStartedAt(new Date().toISOString());
    }
    if (!Object.values(next).some((value) => value > 0)) {
      setCartStartedAt(null);
      setPriceCorrections(0);
    }
    setIdempotencyKey(null);
    setQuantities(next);
  }
  function clearCart() {
    setQuantities({});
    setCancelOpen(false);
    setMessage(null);
    setIdempotencyKey(null);
    setCartStartedAt(null);
    setPriceCorrections(0);
  }
  function finishCashSale() {
    clearCart();
    setCashResult(null);
    setPaymentStep("closed");
    setSaleView(false);
    requestAnimationFrame(() => catalogHeading.current?.focus());
  }
  function showSale() {
    setSaleView(true);
    requestAnimationFrame(() => saleHeading.current?.focus());
  }

  useEffect(() => {
    function beforeUnload(event: BeforeUnloadEvent) {
      if (units > 0 && !navigatingToCharge.current) {
        event.preventDefault();
        event.returnValue = "";
      }
    }
    function onClick(event: MouseEvent) {
      if (
        units === 0 ||
        navigatingToCharge.current ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const link = target.closest<HTMLAnchorElement>("a[href]");
      if (!link || link.target === "_blank" || link.hasAttribute("download"))
        return;
      const next = new URL(link.href, window.location.href);
      if (
        next.origin === window.location.origin &&
        next.pathname === window.location.pathname &&
        next.search === window.location.search
      )
        return;
      event.preventDefault();
      event.stopPropagation();
      if (lockedRef.current) {
        setMessage("Resuelve el cobro pendiente antes de salir de la venta.");
        return;
      }
      setPendingExit({ kind: "link", href: next.href });
    }
    function onKeyDown(event: KeyboardEvent) {
      if (units === 0 || navigatingToCharge.current) return;
      if (
        event.key === "F5" ||
        ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "r")
      ) {
        event.preventDefault();
        if (lockedRef.current)
          setMessage("Resuelve el cobro pendiente antes de salir de la venta.");
        else setPendingExit({ kind: "reload" });
      }
    }
    window.addEventListener("beforeunload", beforeUnload);
    document.addEventListener("click", onClick, true);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      window.removeEventListener("beforeunload", beforeUnload);
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [units, locked]);

  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) {
        setQuantities({});
        setSaleView(false);
      }
    }
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [setSaleView]);

  useEffect(() => {
    if (!hasItems || navigatingToCharge.current) return;
    // La entrada temporal permite cancelar Atrás sin desmontar el carrito.
    window.history.pushState(
      { ...window.history.state, g04CartGuard: true },
      "",
      window.location.href,
    );
    let restoring = false;
    function onPopState(event: PopStateEvent) {
      if (navigatingToCharge.current) return;
      if (restoring) {
        restoring = false;
        event.stopImmediatePropagation();
        return;
      }
      event.stopImmediatePropagation();
      restoring = true;
      window.history.forward();
      if (lockedRef.current)
        setMessage("Resuelve el cobro pendiente antes de salir de la venta.");
      else setPendingExit({ kind: "back" });
    }
    window.addEventListener("popstate", onPopState, true);
    return () => window.removeEventListener("popstate", onPopState, true);
    // Solo crear una entrada al iniciar la venta, no por cada cambio de cantidad.
  }, [hasItems]);

  async function createOrder() {
    if (inFlight.current || !lines.length) return;
    if (
      !customerName.trim() ||
      (deliveryMethod === "delivery" && deliveryAddress.trim().length < 2)
    ) {
      setMessage(
        "Escribe el nombre del cliente y, para entrega a domicilio, la dirección.",
      );
      return;
    }
    inFlight.current = true;
    const key = orderKey ?? newIdempotencyKey();
    setOrderKey(key);
    setBusy(true);
    setMessage(null);
    try {
      const response = await fetch("/api/caja/comanda", {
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
          customerName,
          whatsapp,
          deliveryMethod,
          deliveryAddress,
          expectedDeliveryFeeCents:
            deliveryMethod === "delivery" ? deliveryFeeCents : 0,
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status >= 500) {
          setOrderUncertain(true);
          setMessage(
            "No pudimos verificar si se creó. Reintenta sin cambiar los datos.",
          );
        } else {
          setOrderUncertain(false);
          setOrderKey(null);
          setMessage(body?.error?.message ?? "No pudimos crear la comanda.");
        }
        return;
      }
      navigatingToCharge.current = true;
      router.push("/comandas?etapa=pendiente");
    } catch {
      setOrderUncertain(true);
      setMessage(
        "No pudimos verificar si se creó. Reintenta sin cambiar los datos.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  async function charge() {
    if (inFlight.current || navigatingToCharge.current || lines.length === 0)
      return;
    inFlight.current = true;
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
        stale?: StaleLine[];
      };
      if (!response.ok || !body.charge) {
        if (body.stale?.length) {
          const stale = body.stale;
          setPriceCorrections((count) => count + 1);
          setCatalog((current) =>
            current.map((offer) => {
              const changed = stale.find(
                (item) => item.productId === offer.productId,
              );
              if (!changed) return offer;
              return {
                ...offer,
                effectivePriceCents:
                  changed.effectivePriceCents ?? offer.effectivePriceCents,
                availableUnits: changed.availableUnits,
                availability:
                  changed.reason === "sold_out" || changed.reason === "missing"
                    ? "sold_out"
                    : offer.availability,
              };
            }),
          );
          setQuantities((current) => {
            const next = { ...current };
            for (const item of stale) {
              if (item.reason === "missing" || item.reason === "sold_out")
                next[item.productId] = 0;
              else if (item.availableUnits != null)
                next[item.productId] = Math.min(
                  next[item.productId] ?? 0,
                  Math.max(0, item.availableUnits),
                );
            }
            return next;
          });
          setIdempotencyKey(null);
          setUncertain(false);
          setMessage(
            `Revisa ${stale.map((line) => line.name).join(", ")}. Se actualizó la venta por cambios de precio o disponibilidad.`,
          );
        } else {
          setUncertain(response.status >= 500 || uncertain);
          setMessage(
            body.error?.message ?? "No pudimos cobrar. Inténtalo de nuevo.",
          );
        }
        return;
      }
      navigatingToCharge.current = true;
      router.push(chargePath(body.charge.id));
    } catch {
      setUncertain(true);
      setMessage(
        "No pudimos confirmar el resultado. Reintenta para recuperar el mismo cobro.",
      );
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col lg:grid lg:min-h-max lg:grid-cols-[minmax(0,1fr)_minmax(360px,420px)] lg:items-start lg:gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(400px,440px)] xl:gap-4 min-[1400px]:grid-cols-[minmax(0,1fr)_440px]">
      <section
        aria-label="Catálogo de productos"
        className={
          saleView
            ? "hidden lg:flex lg:min-w-0 lg:flex-col lg:gap-4 lg:pt-6"
            : "flex min-w-0 flex-1 flex-col gap-4 lg:pt-6"
        }
      >
        <h2
          id="caja-catalog-heading"
          ref={catalogHeading}
          tabIndex={-1}
          className="sr-only lg:not-sr-only lg:text-2xl lg:font-bold xl:hidden"
        >
          <span className="lg:hidden">Catálogo de productos</span>
          <span className="hidden lg:inline">Caja</span>
        </h2>
        <p className="sr-only">Sucursal {branchName}</p>
        <CatalogSearch
          id="caja-search"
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
          />
        ) : null}
        {visible.length ? (
          <div ref={containerRef} className="flex flex-col gap-4">
            <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface lg:grid lg:grid-cols-2 lg:gap-3 xl:grid-cols-4 xl:gap-4 lg:overflow-visible lg:rounded-none lg:border-0 lg:bg-transparent lg:divide-y-0">
              {shown.map((offer, index) => {
                const quantity = quantities[offer.productId] ?? 0;
                const blocked =
                  offer.availability === "sold_out" ||
                  (offer.availableUnits != null &&
                    offer.availableUnits <= quantity) ||
                  quantity >= 99;
                return (
                  <li
                    key={offer.productId}
                    className="flex min-h-20 min-w-0 items-center gap-3 px-3 py-3 lg:flex-wrap xl:content-start xl:items-start lg:gap-2 lg:overflow-hidden lg:rounded-lg lg:border lg:border-border lg:bg-surface lg:p-0 xl:w-full"
                  >
                    <ProductThumb
                      productId={offer.productId}
                      hasPhoto={photoIds.includes(offer.productId)}
                      className="lg:aspect-square lg:h-auto lg:w-full lg:rounded-none xl:mx-0 xl:mt-0 xl:w-full xl:rounded-none"
                    />
                    <div className="flex min-w-0 flex-1 items-center gap-3 lg:mx-3 lg:mb-3 xl:mx-0 xl:mb-0 xl:w-full xl:flex-none xl:gap-2 xl:p-2">
                      <div className="min-w-0 flex-1">
                        <p className="break-words font-semibold">
                          {offer.name}
                        </p>
                        <p className="text-sm font-semibold text-primary tabular-nums xl:break-all xl:text-base xl:font-extrabold">
                          {formatMxn(offer.effectivePriceCents)}
                        </p>
                        {offer.availability === "sold_out" ||
                        offer.availableUnits === 0 ? (
                          <p className="text-sm text-ink-500">Agotado</p>
                        ) : null}
                      </div>
                      <Button
                        variant="primary"
                        size="icon"
                        data-row={index}
                        className="shrink-0"
                        aria-label={`Agregar ${offer.name}`}
                        disabled={blocked || locked}
                        onClick={() =>
                          setQuantity(offer.productId, quantity + 1)
                        }
                      >
                        <Plus aria-hidden="true" />
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
            <ShowMoreFooter
              shown={shown.length}
              total={visible.length}
              noun={(count) =>
                count === 1 ? "1 producto" : `${count} productos`
              }
              onShowMore={showMore}
            />
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-surface p-5">
            <p>No hay productos que coincidan. La venta no se modificó.</p>
            <Button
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
        )}
        <div className="sticky bottom-0 z-10 mt-auto -mx-4 px-4 pt-3 pb-1 min-[360px]:-mx-5 min-[360px]:px-5 lg:hidden">
          <button
            type="button"
            onClick={showSale}
            className="flex min-h-16 w-full items-center justify-between gap-3 rounded-lg bg-financial px-4 py-2 text-left text-on-financial"
          >
            <span>
              <span className="block text-sm">
                {units} {units === 1 ? "unidad" : "unidades"}
              </span>
              <span className="block text-lg font-bold tabular-nums">
                {formatMxn(totalCents)}
              </span>
            </span>
            <span className="font-bold">Ver venta →</span>
          </button>
        </div>
      </section>
      <aside
        id="venta"
        aria-label="Venta actual"
        className={
          saleView
            ? "flex flex-1 flex-col gap-4 lg:sticky lg:top-0 lg:h-[var(--register-panel-height,calc(100dvh-5.5rem))] lg:rounded-lg lg:border lg:border-border lg:bg-surface lg:p-4"
            : "hidden lg:sticky lg:top-0 lg:flex lg:h-[var(--register-panel-height,calc(100dvh-5.5rem))] lg:min-h-0 lg:flex-col lg:gap-4 lg:rounded-lg lg:border lg:border-border lg:bg-surface lg:p-4"
        }
      >
        <h2
          ref={saleHeading}
          tabIndex={-1}
          className="text-[22px] font-extrabold"
        >
          Venta actual
        </h2>
        {lines.length === 0 ? (
          <p className="rounded-lg border border-border bg-surface p-4 text-sm text-muted-foreground">
            Todavía no agregas productos. Vuelve al catálogo para comenzar.
          </p>
        ) : (
          <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface lg:min-h-0 lg:overflow-y-auto">
            {lines.map((line) => (
              <li key={line.productId} className="flex items-center gap-3 p-3">
                <ProductThumb
                  productId={line.productId}
                  hasPhoto={photoIds.includes(line.productId)}
                />
                <div className="min-w-0 flex-1">
                  <p className="break-words font-bold">{line.name}</p>
                  <div className="mt-2 flex flex-wrap items-end justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="outline"
                        size="icon"
                        className="text-2xl font-extrabold text-primary"
                        aria-label={`Quitar ${line.name}`}
                        disabled={locked}
                        onClick={() =>
                          setQuantity(line.productId, line.quantity - 1)
                        }
                      >
                        −
                      </Button>
                      <span className="min-w-6 text-center font-bold tabular-nums">
                        {line.quantity}
                      </span>
                      <Button
                        variant="outline"
                        size="icon"
                        className="text-2xl font-extrabold text-primary"
                        aria-label={`Agregar ${line.name} en venta`}
                        disabled={
                          locked ||
                          line.quantity >= 99 ||
                          (line.availableUnits != null &&
                            line.quantity >= line.availableUnits)
                        }
                        onClick={() =>
                          setQuantity(line.productId, line.quantity + 1)
                        }
                      >
                        +
                      </Button>
                    </div>
                    <div className="ml-auto text-right tabular-nums">
                      <p className="text-base font-semibold text-ink-500">
                        {formatMxn(line.effectivePriceCents)} c/u
                      </p>
                      <p className="text-lg font-extrabold">
                        {formatMxn(line.effectivePriceCents * line.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-auto flex flex-col gap-3 pb-2">
          <div className="flex items-center justify-between gap-3 rounded-lg bg-financial p-4 text-on-financial">
            <div>
              <p className="text-xl font-extrabold">Total</p>
              <p className="mt-1 text-base font-bold">
                {units} {units === 1 ? "unidad" : "unidades"}
              </p>
            </div>
            <span className="text-2xl font-extrabold tabular-nums">
              {formatMxn(totalCents)}{" "}
              <span className="text-sm font-normal">MXN</span>
            </span>
          </div>
          {trialCents != null && !orderOpen ? (
            <div className="flex items-center justify-center gap-2 rounded-lg border border-border bg-surface p-3 text-sm">
              <Info
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <p>
                Importe de prueba: <strong>{formatMxn(trialCents)} MXN</strong>
              </p>
            </div>
          ) : null}
          {message ? (
            <Notice tone="warning" label="Revisa la venta">
              {message}
            </Notice>
          ) : null}
          {orderOpen ? (
            <div className="flex flex-col gap-3 rounded-lg border border-border p-4">
              <h3 className="font-semibold">Datos de la comanda</h3>
              <label className="text-sm">
                Nombre del cliente
                <input
                  className="w-full rounded border p-2"
                  maxLength={100}
                  value={customerName}
                  disabled={locked}
                  onChange={(event) => setCustomerName(event.target.value)}
                />
              </label>
              <label className="text-sm">
                WhatsApp (opcional)
                <input
                  className="w-full rounded border p-2"
                  inputMode="tel"
                  maxLength={30}
                  value={whatsapp}
                  disabled={locked}
                  onChange={(event) => setWhatsapp(event.target.value)}
                />
              </label>
              <label className="text-sm">
                Entrega
                <select
                  className="w-full rounded border p-2"
                  value={deliveryMethod}
                  disabled={locked}
                  onChange={(event) =>
                    setDeliveryMethod(
                      event.target.value as "pickup" | "delivery",
                    )
                  }
                >
                  <option value="pickup">Pasar a recoger</option>
                  <option value="delivery">Entrega a domicilio</option>
                </select>
              </label>
              {deliveryMethod === "delivery" ? (
                <label className="text-sm">
                  Dirección
                  <input
                    className="w-full rounded border p-2"
                    maxLength={500}
                    value={deliveryAddress}
                    disabled={locked}
                    onChange={(event) => setDeliveryAddress(event.target.value)}
                  />
                </label>
              ) : null}
              {deliveryMethod === "delivery" ? (
                <p className="text-sm">
                  Envío: {formatMxn(deliveryFeeCents)} · Total de la comanda:{" "}
                  {formatMxn(totalCents + deliveryFeeCents)}
                </p>
              ) : null}
              <p className="text-sm">
                El pago quedará pendiente; podrás registrar efectivo o
                transferencia en Comandas.
              </p>
              <Button type="button" disabled={busy} onClick={createOrder}>
                {busy
                  ? "Creando…"
                  : orderUncertain
                    ? "Reintentar creación"
                    : "Guardar comanda"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={locked}
                onClick={() => setOrderOpen(false)}
              >
                Volver al carrito
              </Button>
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="border-2 border-primary text-lg font-extrabold text-primary hover:bg-primary-soft"
              disabled={lines.length === 0 || locked}
              onClick={() => setOrderOpen(true)}
            >
              <ClipboardList aria-hidden="true" />
              Crear comanda
            </Button>
          )}
          <Button
            className="text-lg font-extrabold"
            disabled={
              lines.length === 0 ||
              busy ||
              orderOpen ||
              orderUncertain ||
              cashPending
            }
            onClick={() => (uncertain ? charge() : setPaymentStep("method"))}
          >
            <CashRegisterIcon aria-hidden="true" />
            {busy
              ? "Generando cobro…"
              : uncertain
                ? "Reintentar cobro"
                : "Cobrar"}
          </Button>
          <Button
            variant="outline"
            className="border-status-error text-lg font-extrabold text-status-error"
            disabled={lines.length === 0 || locked}
            onClick={() => setCancelOpen(true)}
          >
            Cancelar venta
          </Button>
        </div>
      </aside>
      <dialog
        ref={dialogRef}
        aria-labelledby="payment-dialog-title"
        onCancel={(event) => {
          event.preventDefault();
          if (!busy && !cashPending) {
            if (paymentStep === "success") {
              finishCashSale();
            } else {
              setPaymentStep("closed");
            }
          }
        }}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-xl border border-border bg-surface p-6 text-foreground shadow-card backdrop:bg-black/50"
      >
        <div className="flex flex-col gap-4">
          <h2 id="payment-dialog-title" className="text-xl font-bold">
            {paymentStep === "method"
              ? "¿Cómo te pagan?"
              : paymentStep === "success"
                ? "Pago registrado"
                : "Pago en efectivo"}
          </h2>
          {paymentStep === "method" && (
            <>
              <p className="text-muted-foreground">
                Total: <strong>{formatMxn(totalCents)}</strong>
              </p>
              <Button
                onClick={() => {
                  setCashInput("");
                  setCashError(null);
                  setPaymentStep("cash");
                }}
              >
                Efectivo
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setPaymentStep("closed");
                  void charge();
                }}
              >
                CoDi
              </Button>
              <Button
                variant="outline"
                onClick={() => setPaymentStep("closed")}
              >
                Volver al carrito
              </Button>
            </>
          )}
          {paymentStep === "cash" && (
            <>
              {!cashPending && (
                <>
                  <p className="text-muted-foreground">
                    Total: <strong>{formatMxn(totalCents)}</strong>
                  </p>
                  <label htmlFor="cash-received" className="font-semibold">
                    Recibido
                  </label>
                  <input
                    id="cash-received"
                    inputMode="decimal"
                    autoComplete="off"
                    aria-invalid={receivedError ? true : undefined}
                    aria-describedby={
                      receivedError ? "cash-received-error" : undefined
                    }
                    value={cashInput}
                    onChange={(e) => {
                      setCashInput(e.target.value);
                      setCashError(null);
                    }}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-border bg-surface px-3 py-3 text-lg text-foreground"
                  />
                  {receivedError && (
                    <p
                      id="cash-received-error"
                      role="status"
                      className="text-sm text-status-error"
                    >
                      {receivedError}
                    </p>
                  )}
                  <p className="text-lg font-bold">
                    Cambio:{" "}
                    {(() => {
                      const amount = parseAmountToCents(cashInput);
                      return amount.ok && amount.cents >= totalCents
                        ? formatMxn(amount.cents - totalCents)
                        : "—";
                    })()}
                  </p>
                </>
              )}
              {cashError && (
                <p role="alert" className="text-status-error">
                  {cashError}
                </p>
              )}
              <Button
                disabled={
                  busy ||
                  (!cashPending &&
                    (() => {
                      const amount = parseAmountToCents(cashInput);
                      return !amount.ok || amount.cents < totalCents;
                    })())
                }
                onClick={() => void submitCash()}
              >
                {busy
                  ? "Registrando…"
                  : cashPending
                    ? "Reintentar registro"
                    : "Confirmar pago en efectivo"}
              </Button>
              {!cashPending && (
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => setPaymentStep("method")}
                >
                  Volver
                </Button>
              )}
            </>
          )}
          {paymentStep === "success" && cashResult && (
            <>
              <p>
                Total: <strong>{formatMxn(cashResult.totalCents)}</strong>
              </p>
              <p>
                Recibido: <strong>{formatMxn(cashResult.tenderedCents)}</strong>
              </p>
              <p className="text-lg font-bold">
                Cambio: {formatMxn(cashResult.changeCents)}
              </p>
              <Button onClick={finishCashSale}>Nueva venta</Button>
            </>
          )}
        </div>
      </dialog>
      <ConfirmDialog
        open={pendingExit !== null}
        title="¿Salir de la venta?"
        description="Se quitarán los productos de esta venta. No se cobra ni se apartan existencias."
        confirmLabel="Salir y descartar"
        cancelLabel="Seguir con la venta"
        onCancel={() => setPendingExit(null)}
        onConfirm={() => {
          if (!pendingExit || lockedRef.current) return;
          navigatingToCharge.current = true;
          clearCart();
          setSaleView(false);
          if (pendingExit.kind === "back") window.history.go(-2);
          else if (pendingExit.kind === "reload") window.location.reload();
          else {
            const next = new URL(pendingExit.href);
            if (next.origin === window.location.origin)
              router.push(`${next.pathname}${next.search}${next.hash}`);
            else window.location.assign(next.href);
          }
          setPendingExit(null);
        }}
      />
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
