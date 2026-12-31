"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  MapPin,
  Menu,
  X,
  ShoppingBag,
  Plus,
  QrCode,
  ReceiptText,
  Utensils,
  Trash2,
} from "lucide-react";
import {
  FestiveDecorations,
  FestiveSnow,
} from "@/components/menu/festive-decorations";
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
import { menuPreviewPath, orderPath, publicMenuPath } from "@/lib/routes";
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
  if (url.href !== window.location.href) {
    window.history.pushState(null, "", url);
    window.dispatchEvent(new Event("cobravoz-review"));
  }
}

export function PublicMenu({
  publicCode,
  publicSlug = publicCode,
  merchantName,
  logoUrl,
  bannerUrl,
  title,
  branches,
  branch,
  offers,
  preview = false,
  pilotFixedCent = false,
  initialReviewing = false,
  edgeToEdge = false,
  festiveEnabled = false,
  suggestedDepositPercent = 0,
  deliveryFeeCents = 0,
}: {
  publicCode: string;
  publicSlug?: string;
  merchantName: string;
  logoUrl?: string;
  bannerUrl?: string;
  title: string;
  branches: PublicBranch[];
  branch: PublicBranch;
  offers: PublicOffer[];
  preview?: boolean;
  /** En el piloto real el enlace pide un centavo, no el total del pedido. */
  pilotFixedCent?: boolean;
  initialReviewing?: boolean;
  edgeToEdge?: boolean;
  festiveEnabled?: boolean;
  suggestedDepositPercent?: number;
  deliveryFeeCents?: number;
}) {
  const [navigationOpen, setNavigationOpen] = useState(false);
  const navigationRef = useRef<HTMLElement>(null);
  const navigationToggleRef = useRef<HTMLButtonElement>(null);
  const [logoFailed, setLogoFailed] = useState(false);
  const [bannerFailed, setBannerFailed] = useState(false);
  const router = useRouter();
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [pendingBranchId, setPendingBranchId] = useState<string | null>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [selectedPaymentMethod, setPaymentMethod] = useState<
    "codi" | "cash" | "transfer"
  >(
    branch.menuCodiEnabled !== false
      ? "codi"
      : branch.menuCashEnabled !== false
        ? "cash"
        : "transfer",
  );
  const [selectedDeliveryMethod, setDeliveryMethod] = useState<
    "pickup" | "delivery"
  >("pickup");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const allowedPayment =
    (selectedPaymentMethod === "codi" && branch.menuCodiEnabled !== false) ||
    (selectedPaymentMethod === "cash" && branch.menuCashEnabled !== false) ||
    (selectedPaymentMethod === "transfer" &&
      !!branch.menuTransferEnabled &&
      !!branch.menuTransferInstructions);
  const paymentMethod = allowedPayment
    ? selectedPaymentMethod
    : branch.menuCodiEnabled !== false
      ? "codi"
      : branch.menuCashEnabled !== false
        ? "cash"
        : "transfer";
  const deliveryMethod =
    branch.menuDeliveryEnabled === false ? "pickup" : selectedDeliveryMethod;
  const submitting = useRef(false);
  const [idempotencyKey, setIdempotencyKey] = useState<string | null>(null);
  const cartKey = `cobravoz.carrito.${preview ? "preview." : ""}${publicCode}.${branch.id}`;
  const phoneKey = `${cartKey}.whatsapp`;
  const phoneFallback = useRef<Record<string, string>>({});
  const phoneWriteFailed = useRef<Record<string, boolean>>({});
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
      if (phoneWriteFailed.current[phoneKey])
        return phoneFallback.current[phoneKey] ?? "";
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
      phoneWriteFailed.current[phoneKey] = false;
    } catch {
      phoneWriteFailed.current[phoneKey] = true;
      /* Si se bloquea el almacenamiento, el número solo vive en memoria. */
    }
    window.dispatchEvent(new Event("cobravoz-phone"));
  }
  const [previewReviewing, setPreviewReviewing] = useState(false);
  const hydrated = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
  const urlReviewing = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("popstate", onChange);
      window.addEventListener("cobravoz-review", onChange);
      return () => {
        window.removeEventListener("popstate", onChange);
        window.removeEventListener("cobravoz-review", onChange);
      };
    },
    () => new URLSearchParams(window.location.search).get("vista") === "pedido",
    () => initialReviewing,
  );
  const reviewing = preview ? previewReviewing : urlReviewing;
  function setReviewing(value: boolean) {
    if (preview) setPreviewReviewing(value);
    else syncReviewUrl(value);
  }
  const cartFallback = useRef<Record<string, string>>({});
  const cartWriteFailed = useRef<Record<string, boolean>>({});
  const pricesKey = `${cartKey}.precios`;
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
      if (cartWriteFailed.current[cartKey])
        return cartFallback.current[cartKey] ?? "{}";
      try {
        return window.localStorage.getItem(cartKey) ?? "{}";
      } catch {
        return cartFallback.current[cartKey] ?? "{}";
      }
    },
    () => "{}",
  );
  const pricesSnapshot = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("cobravoz-cart", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("cobravoz-cart", onChange);
      };
    },
    () => {
      if (cartWriteFailed.current[cartKey])
        return cartFallback.current[pricesKey] ?? "{}";
      try {
        return window.localStorage.getItem(pricesKey) ?? "{}";
      } catch {
        return cartFallback.current[pricesKey] ?? "{}";
      }
    },
    () => "{}",
  );
  function saveCart(value: Record<string, number>, key = cartKey) {
    const serialized = JSON.stringify(value);
    const priceKey = `${key}.precios`;
    const prices = JSON.stringify(
      Object.fromEntries(
        offers
          .filter((offer) => value[offer.productId] > 0)
          .map((offer) => [offer.productId, offer.priceCents]),
      ),
    );
    cartFallback.current[key] = serialized;
    cartFallback.current[priceKey] = prices;
    try {
      if (Object.keys(value).length === 0) {
        window.localStorage.removeItem(key);
        window.localStorage.removeItem(priceKey);
      } else {
        window.localStorage.setItem(key, serialized);
        window.localStorage.setItem(priceKey, prices);
      }
      cartWriteFailed.current[key] = false;
    } catch {
      cartWriteFailed.current[key] = true;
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
  let savedPrices: Record<string, unknown> = {};
  try {
    const parsed: unknown = JSON.parse(pricesSnapshot);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
      savedPrices = parsed as Record<string, unknown>;
  } catch {
    /* Un borrador anterior puede no tener precios. */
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
  const cartChanges = Object.entries(saved).flatMap(([productId, original]) => {
    if (
      typeof original !== "number" ||
      !Number.isSafeInteger(original) ||
      original <= 0
    )
      return [];
    const current = quantities[productId] ?? 0;
    if (current === original) {
      const offer = offers.find((item) => item.productId === productId);
      const previous = savedPrices[productId];
      return offer &&
        typeof previous === "number" &&
        previous !== offer.priceCents
        ? [
            `${offer.name}: precio de ${formatMxn(previous)} a ${formatMxn(offer.priceCents)}`,
          ]
        : [];
    }
    const name =
      offers.find((offer) => offer.productId === productId)?.name ??
      "Producto no disponible";
    return [
      current
        ? `${name}: de ${original} a ${current}`
        : `${name}: retirado del pedido`,
    ];
  });
  const storageKey = `cobravoz.pedido.${publicCode}`;
  const attemptKey = `${storageKey}.${branch.id}.intento`;
  const attemptFallback = useRef<Record<string, string | null>>({});
  const attemptWriteFailed = useRef<Record<string, boolean>>({});
  const attempt = useSyncExternalStore(
    (onChange) => {
      window.addEventListener("storage", onChange);
      window.addEventListener("cobravoz-attempt", onChange);
      return () => {
        window.removeEventListener("storage", onChange);
        window.removeEventListener("cobravoz-attempt", onChange);
      };
    },
    () => {
      if (preview) return null;
      if (attemptWriteFailed.current[attemptKey])
        return attemptFallback.current[attemptKey] ?? null;
      try {
        return window.sessionStorage.getItem(attemptKey);
      } catch {
        return attemptFallback.current[attemptKey] ?? null;
      }
    },
    () => null,
  );
  useEffect(() => {
    if (preview) return;
    const legacyKey = `${storageKey}.intento`;
    try {
      const legacy = window.localStorage.getItem(legacyKey);
      if (!legacy) return;
      const parsed: unknown = JSON.parse(legacy);
      if (
        !parsed ||
        typeof parsed !== "object" ||
        !("branchId" in parsed) ||
        typeof parsed.branchId !== "string"
      )
        return;
      const destination = `${storageKey}.${parsed.branchId}.intento`;
      if (!window.sessionStorage.getItem(destination))
        window.sessionStorage.setItem(destination, legacy);
      window.localStorage.removeItem(legacyKey);
      window.dispatchEvent(new Event("cobravoz-attempt"));
    } catch {
      /* Se conserva el intento anterior si no se puede migrar. */
    }
  }, [preview, storageKey]);
  function saveAttempt(value: string | null) {
    attemptFallback.current[attemptKey] = value;
    try {
      if (value === null) window.sessionStorage.removeItem(attemptKey);
      else window.sessionStorage.setItem(attemptKey, value);
      attemptWriteFailed.current[attemptKey] = false;
    } catch {
      attemptWriteFailed.current[attemptKey] = true;
      /* La recuperación permanece disponible durante esta visita. */
    }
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
  const { shown, containerRef, reset, showMore, showMoreAutomatically } =
    useShowMore(visibleOffers);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (
      reviewing ||
      !sentinel ||
      shown.length >= visibleOffers.length ||
      typeof IntersectionObserver === "undefined"
    )
      return;
    let loaded = false;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!loaded && entries.some((entry) => entry.isIntersecting)) {
          loaded = true;
          observer.disconnect();
          showMoreAutomatically();
        }
      },
      { rootMargin: "0px 0px 200px 0px" },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [reviewing, shown.length, visibleOffers.length, showMoreAutomatically]);
  const others = branches.filter((item) => item.id !== branch.id);
  const trialCents =
    pilotFixedCent && totalCents > 0
      ? requestedProviderCents(totalCents, { pilotFixedCent: true })
      : null;
  const reservationMinutes = branch.menuReservationMinutes;
  const reservationDuration = reservationMinutes
    ? reservationMinutes % 1440 === 0
      ? `${reservationMinutes / 1440} ${reservationMinutes === 1440 ? "día" : "días"}`
      : reservationMinutes % 60 === 0
        ? `${reservationMinutes / 60} ${reservationMinutes === 60 ? "hora" : "horas"}`
        : `${reservationMinutes} minutos`
    : null;

  useEffect(() => {
    if (!reviewing) return;
    document.getElementById("pedido")?.closest("main")?.scrollTo?.({ top: 0 });
  }, [reviewing]);

  useEffect(() => {
    if (!navigationOpen) return;
    function onPointerDown(event: PointerEvent) {
      const target = event.target as Node | null;
      if (!target) return;
      if (navigationRef.current?.contains(target)) return;
      if (navigationToggleRef.current?.contains(target)) return;
      setNavigationOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setNavigationOpen(false);
      navigationToggleRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [navigationOpen]);

  useEffect(() => {
    if (!navigationOpen || typeof window.matchMedia !== "function") return;
    const desktop = window.matchMedia("(min-width: 768px)");
    function closeOnDesktop() {
      if (desktop.matches) setNavigationOpen(false);
    }
    closeOnDesktop();
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, [navigationOpen]);

  function setQuantity(productId: string, quantity: number) {
    if (attempt) {
      setMessage("Recupera el pedido anterior antes de modificar el carrito.");
      setReviewing(true);
      return;
    }
    if (cartChanges.length && !attempt) {
      setMessage(
        "Revisa y acepta los cambios en tu pedido antes de continuar.",
      );
      setReviewing(true);
      return;
    }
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
    clearCart();
    router.push(
      preview
        ? menuPreviewPath(branchId)
        : publicMenuPath(publicSlug, branchId),
    );
  }

  async function pay() {
    if (preview || submitting.current) return;
    if (!attempt && cartChanges.length) {
      setMessage(
        "Revisa y acepta los cambios en tu pedido antes de continuar.",
      );
      return;
    }
    if (!attempt && lines.length > 40) {
      setMessage("Puedes pedir hasta 40 productos diferentes por pedido.");
      return;
    }
    if (!attempt && !customerName.trim()) {
      setNameError("Escribe tu nombre.");
      return;
    }
    const phone = validPhone;
    if (!attempt && !phone) {
      setPhoneError("Escribe un WhatsApp de 10 dígitos.");
      return;
    }
    if (
      !attempt &&
      deliveryMethod === "delivery" &&
      deliveryAddress.trim().length < 2
    ) {
      setMessage("Escribe la dirección de entrega.");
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
        customerName: customerName.trim(),
        paymentMethod,
        deliveryMethod,
        deliveryAddress:
          deliveryMethod === "delivery" ? deliveryAddress.trim() : null,
        expectedDeliveryFeeCents: deliveryFeeCents,
        expectedDepositPercent: suggestedDepositPercent,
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
            "invalid_request",
            "idempotency_conflict",
            "paused",
            "unavailable",
            "not_found",
            "provider_not_configured",
          ].includes(body.error?.code ?? "")
        )
          saveAttempt(null);
        if (body.error?.code === "stale") router.refresh();
        const stale = body.stale?.map((line) => line.name).join(", ");
        setMessage(
          stale
            ? `Revisa ${stale} antes de pagar.`
            : (body.error?.message ?? "No pudimos abrir el pago."),
        );
        return;
      }
      try {
        window.localStorage.setItem(storageKey, body.accessToken);
      } catch {
        /* El seguimiento sigue disponible aunque no se pueda guardar localmente. */
      }
      rememberStoredOrder(publicCode, {
        token: body.accessToken,
        reference: typeof body.reference === "string" ? body.reference : null,
        totalCents:
          typeof body.totalCents === "number" ? body.totalCents : null,
        at: orderTimestamp(),
      });
      clearCart();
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
    <div className={cn("flex flex-col", !edgeToEdge && "gap-5 py-2")}>
      {festiveEnabled && <FestiveSnow />}
      <header className="bg-[#102e2b] text-white">
        <div className="relative z-30 bg-[#062d2b]">
          <div className="relative z-40 mx-auto flex min-h-16 max-w-[1600px] items-center gap-3 px-4 sm:px-6 lg:px-6">
            {logoUrl && !logoFailed ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={logoUrl}
                alt={`Logo de ${merchantName}`}
                onError={() => setLogoFailed(true)}
                className="max-h-12 max-w-36 object-contain object-left"
              />
            ) : (
              <span className="text-lg font-bold">{merchantName}</span>
            )}
            <div className="ml-auto hidden items-center gap-5 md:flex">
              {others.length > 0 ? (
                <label className="flex min-h-11 items-center gap-2 text-sm font-semibold">
                  <MapPin aria-hidden="true" className="size-4" />
                  <span className="sr-only">Cambiar sucursal</span>
                  <select
                    aria-label="Cambiar sucursal"
                    value={branch.id}
                    onChange={(event) => askBranch(event.target.value)}
                    className="max-w-48 bg-transparent text-white [&_option]:text-black"
                  >
                    {branches.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <MapPin aria-hidden="true" className="size-4" />
                  {branch.name}
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  setReviewing(false);
                  document.querySelector("main")?.scrollTo?.({ top: 0 });
                }}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-semibold transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Utensils aria-hidden="true" className="size-4" />
                Menú
              </button>
              {!preview && hasOrders ? (
                <a
                  href={`${publicMenuPath(publicSlug)}/compras?sucursal=${encodeURIComponent(branch.id)}`}
                  className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-[background-color,border-color,scale] duration-150 ease-out-strong hover:bg-white/15 active:scale-[0.97] active:bg-white/25"
                >
                  <ReceiptText aria-hidden="true" className="size-4" />
                  Mis compras
                </a>
              ) : null}
              <button
                type="button"
                disabled={units === 0}
                onClick={() => setReviewing(true)}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-full border border-white/40 px-4 text-sm font-semibold transition-[background-color,border-color,scale] duration-150 ease-out-strong hover:border-white/80 hover:bg-white/15 active:scale-[0.97] active:bg-white/25 disabled:pointer-events-none disabled:opacity-50"
              >
                <ShoppingBag aria-hidden="true" className="size-4" />
                Tu pedido ({units})
              </button>
            </div>
            <button
              ref={navigationToggleRef}
              type="button"
              aria-label={navigationOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={navigationOpen}
              aria-controls="menu-navegacion"
              onClick={() => setNavigationOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === "Escape") setNavigationOpen(false);
              }}
              className="ml-auto flex size-11 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 ease-out-strong hover:bg-white/10 active:bg-white/15 md:hidden"
            >
              {navigationOpen ? (
                <X aria-hidden="true" />
              ) : (
                <Menu aria-hidden="true" />
              )}
            </button>
          </div>
          {navigationOpen ? (
            <div className="absolute inset-x-0 top-full z-40 md:hidden">
              <nav
                ref={navigationRef}
                id="menu-navegacion"
                aria-label="Navegación del menú"
                className="menu-panel rounded-b-2xl border-t border-white/15 bg-[#062d2b] px-4 pt-2 pb-3 shadow-card"
              >
                <p className="px-2 py-2 text-xs font-bold uppercase tracking-wide text-white/70">
                  Sucursal
                </p>
                {branches.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={item.id === branch.id ? "true" : undefined}
                    onClick={() => {
                      setNavigationOpen(false);
                      if (item.id !== branch.id) askBranch(item.id);
                    }}
                    className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left font-semibold transition-colors duration-150 ease-out-strong hover:bg-white/10 active:bg-white/15"
                  >
                    <MapPin aria-hidden="true" className="size-4" />
                    {item.name}
                    {item.id === branch.id ? (
                      <span className="ml-auto text-xs text-white/70">
                        Actual
                      </span>
                    ) : null}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setNavigationOpen(false);
                    setReviewing(false);
                    document.querySelector("main")?.scrollTo?.({ top: 0 });
                  }}
                  className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Utensils aria-hidden="true" className="size-4" />
                  Menú
                </button>
                {!preview ? (
                  <a
                    href={`${publicMenuPath(publicSlug)}/compras?sucursal=${encodeURIComponent(branch.id)}`}
                    className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 font-semibold transition-colors duration-150 ease-out-strong hover:bg-white/10 active:bg-white/15"
                  >
                    <ReceiptText aria-hidden="true" className="size-4" />
                    Mis compras
                  </a>
                ) : null}
                <button
                  type="button"
                  disabled={units === 0}
                  onClick={() => {
                    setNavigationOpen(false);
                    setReviewing(true);
                  }}
                  className="flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-2 text-left font-semibold transition-colors duration-150 ease-out-strong hover:bg-white/10 active:bg-white/15 disabled:pointer-events-none disabled:opacity-50"
                >
                  <ShoppingBag aria-hidden="true" className="size-4" />
                  Tu pedido ({units})
                </button>
              </nav>
            </div>
          ) : null}
        </div>
        <div
          className={cn(
            "relative min-h-44 overflow-hidden py-8 sm:min-h-56 sm:py-12 lg:min-h-64",
            reviewing && "hidden",
          )}
        >
          {bannerUrl && !bannerFailed ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={bannerUrl}
                alt=""
                onError={() => setBannerFailed(true)}
                className="absolute inset-0 size-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/55 to-black/20" />
            </>
          ) : null}
          {festiveEnabled && <FestiveDecorations />}
          <div
            className={cn(
              "relative mx-auto w-full max-w-[1600px] px-4 sm:px-6 lg:px-6",
              festiveEnabled && "pt-7",
            )}
          >
            <h1 className="font-serif text-[34px] leading-tight font-semibold text-white sm:text-5xl">
              {merchantName}
            </h1>
            {others.length > 0 ? (
              <label className="relative mt-4 flex min-h-12 max-w-sm items-center gap-2 rounded-[10px] border border-white/25 bg-white/10 px-3">
                <MapPin
                  aria-hidden="true"
                  className="size-5 shrink-0 text-white"
                />
                <span className="sr-only">Sucursal</span>
                <select
                  className="min-h-11 w-full bg-transparent font-bold text-white [&_option]:text-black"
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
              <p className="relative mt-3 flex items-center gap-2 font-semibold text-white/90">
                <MapPin aria-hidden="true" className="size-5 text-white/80" />
                {branch.name}
              </p>
            )}
            {festiveEnabled && (
              <p className="mt-4 inline-block rounded-full border border-[#d5ad62] bg-[#731f2a] px-4 py-1 font-serif text-base text-[#fff4db]">
                ¡Felices fiestas!
              </p>
            )}
            {branch.address ? (
              <p className="relative mt-1 text-sm text-white/75">
                {branch.address}
              </p>
            ) : null}
          </div>
        </div>
      </header>
      {navigationOpen ? (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 top-16 z-20 bg-black/40 md:hidden"
        />
      ) : null}
      <div
        className={cn(
          "mx-auto flex w-full max-w-[1600px] flex-col gap-5",
          edgeToEdge ? "px-4 pt-5 sm:px-6 lg:px-6" : "",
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
              className="cursor-pointer rounded font-bold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60"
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

        <h2 className="sr-only">{title}</h2>
        <CatalogSearch
          className="w-full lg:mx-auto lg:max-w-xl"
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
            <ul className="grid grid-cols-2 gap-x-4 gap-y-8 md:grid-cols-3 lg:grid-cols-4 lg:gap-x-8 lg:gap-y-10">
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
                    className="relative flex min-w-0 flex-col"
                  >
                    <OfferThumb
                      offer={offer}
                      publicCode={publicCode}
                      preview={preview}
                      className="aspect-[4/3] h-auto w-full rounded-xl min-[360px]:h-auto min-[360px]:w-full"
                    />
                    <div className="min-w-0 flex-1 self-stretch pt-2 pr-12">
                      <p className="break-words text-base leading-5 font-bold lg:text-lg lg:leading-6">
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
                    <div className="flex shrink-0 flex-col items-start self-stretch pb-1 pr-12">
                      <p className="text-lg font-bold text-primary tabular-nums lg:text-xl">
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
            <div ref={loadMoreRef} className="mt-10 [&_button]:scroll-mb-24">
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
          "mx-auto w-full max-w-2xl flex-col gap-4 pb-8 min-[960px]:max-lg:landscape:max-w-[1600px] lg:max-w-[1600px]",
          edgeToEdge && "px-4 pt-5 sm:px-6 lg:px-6",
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
          className="inline-flex min-h-11 cursor-pointer items-center justify-start gap-2 self-start rounded-md text-sm font-semibold text-primary transition-colors hover:text-teal-700 hover:underline active:text-[#103b36] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          Volver al menú
        </button>
        <section id="pedido" className="flex flex-col gap-4">
          <h2 className="flex items-center gap-2 text-2xl font-bold text-[#173b38]">
            <ShoppingBag aria-hidden="true" className="size-6" />
            Tu pedido
          </h2>
          {cartChanges.length && !attempt ? (
            <Notice tone="warning" label="Cambios en tu pedido">
              {cartChanges.join("; ")}. Revisa el total y{" "}
              <button
                type="button"
                className="font-bold underline"
                onClick={() => saveCart(quantities)}
              >
                aceptar cambios
              </button>
              .
            </Notice>
          ) : null}
          <p className="text-sm font-medium text-ink-500 lg:hidden">
            {`${merchantName} · ${/^sucursal\b/i.test(branch.name) ? branch.name : `Sucursal ${branch.name}`}`}
            {branch.address ? (
              <span className="block text-base font-semibold text-ink-500">
                {branch.address}
              </span>
            ) : null}
          </p>
          {branch.ordersPaused ? (
            <Notice tone="warning" label="Pedidos en pausa">
              Por el momento esta sucursal no acepta pedidos nuevos.
            </Notice>
          ) : null}
          <div className="flex flex-col gap-4 min-[960px]:max-lg:landscape:grid min-[960px]:max-lg:landscape:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] min-[960px]:max-lg:landscape:items-start min-[960px]:max-lg:landscape:gap-6 lg:grid lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex min-h-11 items-center justify-end gap-3 min-[960px]:max-lg:landscape:justify-between lg:justify-between">
                <h3 className="mr-auto text-base font-bold text-[#173b38]">
                  Productos
                </h3>
                {lines.length > 0 ? (
                  <button
                    type="button"
                    disabled={!!attempt}
                    className="inline-flex min-h-11 cursor-pointer items-center justify-end gap-2 self-end rounded-md text-sm font-semibold text-status-error transition-colors hover:underline active:text-red-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-status-error"
                    onClick={() => setConfirmClear(true)}
                  >
                    <Trash2 aria-hidden="true" className="size-5" />
                    Eliminar todos
                  </button>
                ) : null}
              </div>
              {lines.length === 0 ? (
                <p className="rounded-xl border border-[#e7e1d7] bg-white/70 p-5 text-sm text-muted-foreground">
                  Todavía no agregas nada.
                </p>
              ) : (
                <ul className="divide-y divide-[#ddd7ce] border-y border-[#ddd7ce]">
                  {lines.map((line) => (
                    <li
                      key={line.productId}
                      className="flex min-w-0 items-start gap-2 py-3 sm:gap-4"
                    >
                      <OfferThumb
                        offer={line}
                        publicCode={publicCode}
                        preview={preview}
                        className="size-14 rounded-lg object-cover sm:size-[72px]"
                      />
                      <div className="min-w-0 flex-1 self-stretch pt-1">
                        <p className="break-words text-lg leading-6 font-bold">
                          {line.name}
                        </p>
                        <p className="mt-1 text-base font-semibold text-primary tabular-nums">
                          {formatMxn(line.priceCents)}{" "}
                          <span className="text-xs font-normal">c/u</span>
                        </p>
                        {line.quantity > 1 ? (
                          <p className="mt-1 text-xs text-ink-500">
                            Subtotal:{" "}
                            {formatMxn(line.priceCents * line.quantity)}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex w-[104px] shrink-0 flex-col items-end justify-between self-stretch">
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
                        <button
                          type="button"
                          aria-label={`Eliminar ${line.name} del pedido`}
                          className="inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-md px-2 text-sm font-semibold text-ink-500 transition-colors hover:bg-red-50 hover:text-status-error active:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                          onClick={() => setQuantity(line.productId, 0)}
                        >
                          <X aria-hidden="true" className="size-4" /> Eliminar
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex min-w-0 flex-col gap-3 min-[960px]:max-lg:landscape:sticky min-[960px]:max-lg:landscape:top-6 min-[960px]:max-lg:landscape:rounded-xl min-[960px]:max-lg:landscape:border min-[960px]:max-lg:landscape:border-[#ded8ce] min-[960px]:max-lg:landscape:p-5 lg:sticky lg:top-6 lg:rounded-xl lg:border lg:border-[#ded8ce] lg:p-5">
              <div className="flex items-center justify-between gap-3 border-b border-[#ddd7ce] pb-3">
                <h3 className="text-lg font-bold text-[#173b38]">
                  Resumen del pedido
                </h3>
                <span className="shrink-0 rounded-full bg-[#e6eee7] px-3 py-1 text-xs font-semibold text-[#315b50]">
                  {units} {units === 1 ? "producto" : "productos"}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 py-1 text-sm text-ink-500">
                <span>Subtotal</span>
                <span className="font-semibold text-foreground tabular-nums">
                  {formatMxn(totalCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-[#e1ebe3] px-4 py-3 text-[#173b38]">
                <p className="text-base font-bold">Total</p>
                <span className="text-xl font-extrabold tabular-nums sm:text-2xl">
                  {formatMxn(
                    totalCents +
                      (deliveryMethod === "delivery" ? deliveryFeeCents : 0),
                  )}{" "}
                  <span className="text-xs font-semibold">MXN</span>
                </span>
              </div>
              {!branch.ordersPaused || attempt ? (
                <form
                  className="mt-1 flex flex-col gap-4 border-t border-[#ddd7ce] pt-4"
                  noValidate
                  onSubmit={(event) => {
                    event.preventDefault();
                    void pay();
                  }}
                >
                  <TextField
                    label="Nombre"
                    name="customerName"
                    autoComplete="name"
                    maxLength={100}
                    value={customerName}
                    error={nameError ?? undefined}
                    required
                    disabled={!!attempt}
                    onChange={(event) => {
                      setCustomerName(event.target.value);
                      setNameError(null);
                      setIdempotencyKey(null);
                    }}
                    onBlur={() => {
                      if (customerName && !customerName.trim())
                        setNameError("Escribe tu nombre.");
                    }}
                  />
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
                  <label className="flex flex-col gap-2 font-bold">
                    Modalidad de entrega
                    <select
                      className="h-12 rounded-md border border-border bg-surface px-3"
                      value={deliveryMethod}
                      disabled={!!attempt}
                      onChange={(event) => {
                        setDeliveryMethod(
                          event.target.value as "pickup" | "delivery",
                        );
                        setIdempotencyKey(null);
                      }}
                    >
                      <option value="pickup">Pasar a recoger</option>
                      {branch.menuDeliveryEnabled !== false ? (
                        <option value="delivery">Entrega a domicilio</option>
                      ) : null}
                    </select>
                  </label>
                  {deliveryMethod === "delivery" ? (
                    <>
                      <TextField
                        label="Dirección de entrega"
                        name="deliveryAddress"
                        value={deliveryAddress}
                        maxLength={500}
                        required
                        onChange={(event) => {
                          setDeliveryAddress(event.target.value);
                          setIdempotencyKey(null);
                        }}
                      />
                      <p>Entrega: {formatMxn(deliveryFeeCents)}</p>
                    </>
                  ) : null}
                  <label className="flex flex-col gap-2 font-bold">
                    Método de pago
                    <select
                      className="h-12 rounded-md border border-border bg-surface px-3"
                      value={paymentMethod}
                      disabled={!!attempt}
                      onChange={(event) => {
                        setPaymentMethod(
                          event.target.value as "codi" | "cash" | "transfer",
                        );
                        setIdempotencyKey(null);
                      }}
                    >
                      {branch.menuCodiEnabled !== false ? (
                        <option value="codi">CoDi</option>
                      ) : null}
                      {branch.menuCashEnabled !== false ? (
                        <option value="cash">Efectivo</option>
                      ) : null}
                      {branch.menuTransferEnabled !== false &&
                      branch.menuTransferInstructions ? (
                        <option value="transfer">Transferencia</option>
                      ) : null}
                    </select>
                  </label>
                  {paymentMethod === "transfer" &&
                  branch.menuTransferInstructions ? (
                    <p className="whitespace-pre-wrap">
                      {branch.menuTransferInstructions}
                    </p>
                  ) : null}
                  {paymentMethod === "cash" ? (
                    <p>Paga en efectivo al recoger o recibir tu pedido.</p>
                  ) : null}
                  {paymentMethod !== "codi" && reservationDuration ? (
                    <p className="text-sm">
                      El inventario se apartará durante {reservationDuration},
                      mientras el negocio confirma el pedido.
                    </p>
                  ) : null}
                  {suggestedDepositPercent > 0 ? (
                    <p>
                      Anticipo sugerido ({suggestedDepositPercent}%):{" "}
                      {formatMxn(
                        Math.round(
                          ((totalCents +
                            (deliveryMethod === "delivery"
                              ? deliveryFeeCents
                              : 0)) *
                            suggestedDepositPercent) /
                            100,
                        ),
                      )}
                      . Es una referencia.
                    </p>
                  ) : null}
                  {trialCents != null ? (
                    <p className="rounded-[10px] bg-[#FEF3C7] px-4 py-3 text-sm font-bold text-[#854D0E]">{`Importe de prueba: ${formatMxn(trialCents)} MXN`}</p>
                  ) : null}
                  {message ? (
                    <Notice
                      tone={attempt ? "warning" : "error"}
                      label={
                        attempt
                          ? "Pedido pendiente de recuperar"
                          : "Revisa el pedido"
                      }
                    >
                      {message}
                    </Notice>
                  ) : null}
                  <Button
                    type="submit"
                    size="lg"
                    className="cursor-pointer bg-[#103b36] text-base font-bold hover:bg-[#1c514b] active:bg-[#062d2b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-auto disabled:cursor-not-allowed"
                    disabled={
                      preview ||
                      busy ||
                      (!attempt && (lines.length === 0 || !validPhone))
                    }
                  >
                    {!busy && !attempt ? <QrCode aria-hidden="true" /> : null}
                    {busy
                      ? "Abriendo el pago…"
                      : attempt
                        ? "Recuperar intento"
                        : paymentMethod === "codi"
                          ? "Pagar con CoDi"
                          : "Registrar pedido"}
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
      {!reviewing && units > 0 ? (
        <button
          type="button"
          aria-label={`Ver pedido, ${units} ${units === 1 ? "producto" : "productos"}, ${formatMxn(totalCents)}`}
          onClick={() => setReviewing(true)}
          disabled={units === 0}
          className={cn(
            "fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto flex min-h-16 max-w-shell cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#103b36] px-4 py-2 text-left text-white shadow-lg transition-colors hover:bg-[#1c514b] active:bg-[#062d2b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 lg:max-w-2xl lg:px-6",
            preview &&
              "bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-[max(0.75rem,env(safe-area-inset-bottom))]",
          )}
        >
          <span>
            <span className="block text-sm lg:text-base">
              {units} {units === 1 ? "producto" : "productos"}
            </span>
            <span className="block text-lg font-bold tabular-nums">
              {formatMxn(totalCents)}
            </span>
          </span>
          <span className="font-bold">Ver pedido →</span>
        </button>
      ) : null}

      <ConfirmDialog
        open={confirmClear}
        cartClear
        icon={Trash2}
        buttonClassName="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-auto disabled:cursor-not-allowed"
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
        buttonClassName="cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-auto disabled:cursor-not-allowed"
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
      quietFallback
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
          "absolute right-0 bottom-0 rounded-full bg-[#103b36] text-white shadow-sm",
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
          gridPreview &&
            "cursor-pointer rounded-full transition-colors enabled:hover:bg-white/20 enabled:active:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed",
          cart &&
            "cursor-pointer rounded-full transition-colors enabled:hover:bg-[#dce9e3] enabled:active:bg-[#c9ddd3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 items-center justify-center rounded-[7px] border border-border-interactive text-xl font-bold",
            gridPreview && "border-0",
            cart && "size-9 rounded-full text-xl font-medium",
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
          "w-4 text-center font-bold tabular-nums",
          gridPreview ? "text-white" : "text-foreground",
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
        className={cn(
          "flex size-11 items-center justify-center disabled:opacity-40",
          gridPreview &&
            "cursor-pointer rounded-full transition-colors enabled:hover:bg-white/20 enabled:active:bg-white/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed",
          cart &&
            "cursor-pointer rounded-full transition-colors enabled:hover:bg-[#dce9e3] enabled:active:bg-[#c9ddd3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex size-8 items-center justify-center rounded-[7px] border border-border-interactive text-xl font-bold",
            gridPreview && "border-0",
            cart &&
              "size-9 rounded-full border-[#103b36] bg-[#103b36] text-xl text-white",
          )}
        >
          {gridPreview ? <Plus className="size-[26px]" /> : "+"}
        </span>
      </button>
    </span>
  );
}
