"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import {
  ArrowLeft,
  Check,
  CircleCheck,
  Clock,
  Copy,
  MapPin,
  Menu,
  X,
  ReceiptText,
  ShoppingBag,
  ChevronDown,
  Utensils,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProductThumb } from "@/components/catalog/catalog-parts";
import { formatMxn } from "@/modules/charges/amount";
import type { TrackedOrder } from "@/modules/menu/tracking";
import { customerShareText, whatsAppLink } from "@/modules/menu/whatsapp";
import { rememberViewedOrder } from "@/modules/menu/stored-orders";

const PAYMENT = {
  missing: "Pago pendiente",
  created: "Pago pendiente",
  qr_uncertain: "Pago pendiente",
  waiting_payment: "Pago pendiente",
  paid: "Pago confirmado",
  expired: "Enlace de pago vencido",
  locally_closed: "Enlace de pago no vigente",
  incident: "Pago en revisión",
} as const;

export function OrderStatus({
  order,
  trackingUrl,
  simulatorUrl = null,
  purchasesPath = null,
}: {
  order: TrackedOrder;
  trackingUrl: string;
  simulatorUrl?: string | null;
  purchasesPath?: string | null;
}) {
  const [copied, setCopied] = useState(false);
  const [navigationOpen, setNavigationOpen] = useState(false);
  const navigationRef = useRef<HTMLElement>(null);
  const navigationToggleRef = useRef<HTMLButtonElement>(null);
  const menuBase = order.menuPath.split("?")[0];
  const branchId = new URLSearchParams(order.menuPath.split("?")[1] ?? "").get(
    "sucursal",
  );
  const purchasesHref = `${menuBase}/compras${branchId ? `?sucursal=${encodeURIComponent(branchId)}` : ""}`;
  const menuBranches = order.menuBranches ?? [];
  const publicCode =
    order.publicCode ?? /^\/m\/([0-9a-f]{32})$/.exec(menuBase)?.[1];
  const draftKey =
    publicCode && branchId
      ? `cobravoz.carrito.${publicCode}.${branchId}`
      : null;
  const draftSnapshot = useSyncExternalStore(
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
        return draftKey
          ? (window.localStorage.getItem(draftKey) ?? "{}")
          : "{}";
      } catch {
        return "{}";
      }
    },
    () => "{}",
  );
  let draftUnits = 0;
  try {
    const parsed: unknown = JSON.parse(draftSnapshot);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      draftUnits = Object.values(parsed).reduce<number>(
        (sum, value) =>
          sum +
          (typeof value === "number" && Number.isSafeInteger(value) && value > 0
            ? Math.min(value, 99)
            : 0),
        0,
      );
    }
  } catch {
    /* Un borrador inválido no bloquea el seguimiento. */
  }
  const cartHref = `${order.menuPath}${order.menuPath.includes("?") ? "&" : "?"}vista=pedido`;
  useEffect(() => {
    if (!navigationOpen) return;
    function closeOutside(event: PointerEvent) {
      const target = event.target as Node | null;
      if (
        target &&
        !navigationRef.current?.contains(target) &&
        !navigationToggleRef.current?.contains(target)
      )
        setNavigationOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setNavigationOpen(false);
        navigationToggleRef.current?.focus();
      }
    }
    const desktop =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(min-width: 768px)")
        : null;
    const closeOnDesktop = () => {
      if (desktop?.matches) setNavigationOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    desktop?.addEventListener("change", closeOnDesktop);
    closeOnDesktop();
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      desktop?.removeEventListener("change", closeOnDesktop);
    };
  }, [navigationOpen]);
  const [logoFailed, setLogoFailed] = useState(false);
  useEffect(() => {
    const publicCode =
      order.publicCode ??
      /^\/m\/([0-9a-f]{32})(?:\?|$)/.exec(order.menuPath)?.[1];
    if (!publicCode) return;
    const timestamp = Date.parse(order.createdAt);
    rememberViewedOrder(publicCode, {
      token: order.accessToken,
      reference: order.reference,
      totalCents: order.totalCents,
      at: Number.isNaN(timestamp) ? null : timestamp,
    });
  }, [
    order.menuPath,
    order.publicCode,
    order.accessToken,
    order.createdAt,
    order.reference,
    order.totalCents,
  ]);
  const steps = [
    "Confirmado",
    "En preparación",
    "Listo para entregar",
    "Entregado",
  ] as const;
  const current =
    order.fulfillment === "pending"
      ? -1
      : ["confirmed", "preparing", "ready", "delivered"].indexOf(
          order.fulfillment,
        );
  const paid = order.paymentStatus === "paid";
  const paymentLabel =
    order.paymentStatus !== "incident" &&
    order.paymentMethod &&
    order.paymentMethod !== "codi" &&
    !paid &&
    (order.receivedCents ?? 0) > 0
      ? "Pago parcial"
      : PAYMENT[order.paymentStatus];
  const share =
    order.businessWhatsapp && order.reference
      ? whatsAppLink(
          order.businessWhatsapp,
          customerShareText({
            reference: order.reference,
            branchName: order.branchName,
            lines: order.lines,
            totalCents: order.totalCents,
            receivedCents: order.receivedCents,
            statusLabel: paymentLabel,
            trackingUrl,
            paymentMethod: order.paymentMethod,
            ...(order.deliveryMethod
              ? {
                  delivery: {
                    method: order.deliveryMethod,
                    address: order.deliveryAddress,
                    feeCents: order.deliveryFeeCents ?? 0,
                    suggestedDepositCents: order.suggestedDepositCents ?? 0,
                  },
                }
              : {}),
          }),
        )
      : null;

  async function copy() {
    try {
      await navigator.clipboard.writeText(trackingUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const waiting = ["created", "waiting_payment", "qr_uncertain"].includes(
    order.paymentStatus,
  );
  const closed =
    order.paymentStatus === "expired" ||
    order.paymentStatus === "locally_closed";
  const description = order.cancelledAt
    ? "El negocio canceló este pedido. Contacta al negocio si hay pagos pendientes de devolver."
    : order.paymentMethod !== "codi" && order.paymentStatus === "incident"
      ? "El pago llegó después de vencer el apartado. El negocio debe confirmar la disponibilidad o acordar la devolución."
      : order.paymentMethod && order.paymentMethod !== "codi"
        ? paid
          ? "El negocio registró el pago completo."
          : "El negocio registrará los pagos recibidos."
        : paid
          ? "Tu pago fue confirmado por el banco."
          : waiting
            ? "Esperamos la confirmación de tu banco."
            : closed
              ? "Este enlace de pago ya no está vigente. Conserva este seguimiento para consultar cualquier actualización."
              : order.paymentStatus === "incident"
                ? "Estamos revisando el estado de este pago."
                : "Consulta este seguimiento para conocer el estado de tu pago.";

  return (
    <div className="flex min-h-full flex-col bg-[#f8f5ef] text-[#173b38]">
      <header className="bg-[#102e2b] text-white">
        <div className="relative z-30 bg-[#062d2b]">
          <div className="relative z-40 mx-auto flex min-h-16 max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            {order.logoUrl && !logoFailed ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={order.logoUrl}
                alt={`Logo de ${order.merchantName}`}
                onError={() => setLogoFailed(true)}
                className="max-h-12 max-w-36 object-contain object-left"
              />
            ) : (
              <span className="min-w-0 truncate text-lg font-bold">
                {order.merchantName}
              </span>
            )}
            <nav
              aria-label="Navegación del seguimiento"
              className="ml-auto hidden shrink-0 items-center gap-1 md:flex lg:gap-4"
            >
              {menuBranches.some((branch) => branch.id !== branchId) ? (
                <details className="relative">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full px-3 text-sm font-semibold hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
                    <MapPin aria-hidden="true" className="size-4" />
                    <span className="max-w-28 truncate lg:max-w-48">
                      {order.branchName}
                    </span>
                    <ChevronDown aria-hidden="true" className="size-4" />
                  </summary>
                  <div className="absolute right-0 top-full z-40 min-w-56 rounded-xl border border-white/15 bg-[#062d2b] p-2 shadow-card">
                    {menuBranches.map((branch) => (
                      <a
                        key={branch.id}
                        href={`${menuBase}?sucursal=${encodeURIComponent(branch.id)}`}
                        className="flex min-h-11 items-center rounded-lg px-3 text-sm font-semibold hover:bg-white/15"
                      >
                        {branch.name}
                        {branch.id === branchId ? " · Actual" : ""}
                      </a>
                    ))}
                  </div>
                </details>
              ) : (
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <MapPin aria-hidden="true" className="size-4" />
                  <span className="max-w-28 truncate lg:max-w-48">
                    {order.branchName}
                  </span>
                </span>
              )}
              <a
                href={order.menuPath}
                className="flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <Utensils aria-hidden="true" className="size-4" />
                Menú
              </a>
              <a
                href={purchasesHref}
                className="flex min-h-11 items-center gap-2 rounded-full px-2 text-sm font-semibold transition-colors hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <ReceiptText aria-hidden="true" className="size-4" />
                Mis compras
              </a>
              {draftUnits > 0 ? (
                <a
                  href={cartHref}
                  className="flex min-h-11 items-center gap-2 rounded-full border border-white/40 px-2 text-sm font-semibold transition-colors hover:border-white/80 hover:bg-white/15 active:bg-white/25 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ShoppingBag aria-hidden="true" className="size-4" />
                  Tu pedido ({draftUnits})
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="flex min-h-11 cursor-not-allowed items-center gap-2 rounded-full border border-white/40 px-2 text-sm font-semibold opacity-50"
                >
                  <ShoppingBag aria-hidden="true" className="size-4" />
                  Tu pedido (0)
                </button>
              )}
            </nav>
            <button
              ref={navigationToggleRef}
              type="button"
              aria-label={navigationOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={navigationOpen}
              aria-controls="seguimiento-navegacion"
              onClick={() => setNavigationOpen((open) => !open)}
              className="ml-auto flex size-11 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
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
                id="seguimiento-navegacion"
                aria-label="Navegación del seguimiento"
                className="menu-panel rounded-b-2xl border-t border-white/15 bg-[#062d2b] px-4 pt-2 pb-3 shadow-card"
              >
                <p className="px-2 py-2 text-xs font-bold uppercase tracking-wide text-white/70">
                  Sucursal
                </p>
                {menuBranches.length > 0 &&
                !menuBranches.some((branch) => branch.id === branchId) ? (
                  <p className="flex min-h-11 items-center gap-2 px-2 font-semibold">
                    <MapPin aria-hidden="true" className="size-4" />
                    {order.branchName}
                    <span className="ml-auto text-xs text-white/70">
                      Sucursal del pedido
                    </span>
                  </p>
                ) : null}
                {menuBranches.length > 0 ? (
                  menuBranches.map((branch) => (
                    <a
                      key={branch.id}
                      href={`${menuBase}?sucursal=${encodeURIComponent(branch.id)}`}
                      aria-current={
                        branch.id === branchId ? "location" : undefined
                      }
                      className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                    >
                      <MapPin aria-hidden="true" className="size-4" />
                      {branch.name}
                      {branch.id === branchId ? (
                        <span className="ml-auto text-xs text-white/70">
                          Actual
                        </span>
                      ) : null}
                    </a>
                  ))
                ) : (
                  <p className="flex min-h-11 items-center gap-2 px-2 font-semibold">
                    <MapPin aria-hidden="true" className="size-4" />
                    {order.branchName}
                    <span className="ml-auto text-xs text-white/70">
                      Actual
                    </span>
                  </p>
                )}
                <a
                  href={order.menuPath}
                  className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <Utensils aria-hidden="true" className="size-4" />
                  Menú
                </a>
                <a
                  href={purchasesHref}
                  className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <ReceiptText aria-hidden="true" className="size-4" />
                  Mis compras
                </a>
                {draftUnits > 0 ? (
                  <a
                    href={cartHref}
                    className="flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold transition-colors hover:bg-white/10 active:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <ShoppingBag aria-hidden="true" className="size-4" />
                    Tu pedido ({draftUnits})
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex min-h-11 cursor-not-allowed items-center gap-2 rounded-lg px-2 font-semibold opacity-50"
                  >
                    <ShoppingBag aria-hidden="true" className="size-4" />
                    Tu pedido (0)
                  </button>
                )}
              </nav>
            </div>
          ) : null}
        </div>
      </header>
      {navigationOpen ? (
        <div
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 top-16 z-20 bg-black/40 md:hidden"
        />
      ) : null}
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-4 px-4 py-5 sm:px-6 lg:px-8">
        <a
          href={purchasesPath ?? order.menuPath}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          {purchasesPath ? "Volver a mis pedidos" : "Volver al menú"}
        </a>
        <h1 className="text-2xl font-bold">
          {order.reference ? `Pedido #${order.reference}` : "Pedido guardado"}
        </h1>
        {order.cancelledAt ? (
          <p role="status" className="font-bold">
            Pedido cancelado
          </p>
        ) : null}
        <p className="text-sm font-medium text-ink-500 lg:hidden">
          {order.merchantName} · {order.branchName}
          {order.address ? (
            <span className="block text-base font-semibold">
              {order.address}
            </span>
          ) : null}
        </p>
        <div className="grid items-start gap-5 lg:grid-cols-2 lg:gap-8">
          <section
            aria-label="Estado del pago y pedido"
            className="flex min-w-0 flex-col gap-4"
          >
            <div
              role="status"
              className={`flex items-start gap-3 rounded-xl border p-4 ${paid ? "border-[#c9e2ce] bg-[#e0f0e2] text-[#175d35]" : "border-[#f2d597] bg-[#fff1d5] text-[#805100]"}`}
            >
              {paid ? (
                <CircleCheck
                  aria-hidden="true"
                  className="mt-0.5 size-6 shrink-0"
                />
              ) : (
                <Clock aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
              )}
              <div>
                <p className="text-lg font-bold">{paymentLabel}</p>
                <p className="mt-1 text-base leading-6">{description}</p>
              </div>
            </div>
            {paid && order.receivedCents != null ? (
              <p className="text-base tabular-nums">
                Importe recibido:{" "}
                <strong>{formatMxn(order.receivedCents)} MXN</strong>
              </p>
            ) : null}
            <div className="flex items-center justify-between gap-4 rounded-xl border border-[#ded8ce] px-4 py-4">
              <span className="text-base font-semibold">Total del pedido</span>
              <strong className="text-xl font-bold tabular-nums">
                {formatMxn(order.totalCents)} MXN
              </strong>
            </div>
            {order.catalogKind === "menu" &&
            current >= 0 &&
            !order.cancelledAt ? (
              <div>
                <h3 className="mb-3 text-lg font-bold">Progreso del pedido</h3>
                <ol
                  className="relative flex flex-col gap-1 before:absolute before:top-5 before:bottom-5 before:left-[19px] before:w-px before:bg-border-interactive"
                  aria-label="Progreso del pedido"
                >
                  {steps.map((label, index) => (
                    <li
                      key={label}
                      aria-current={index === current ? "step" : undefined}
                      className={`flex min-h-10 items-center gap-3 rounded-lg px-2 ${index === current ? "bg-status-success font-bold text-white" : ""}`}
                    >
                      <span
                        aria-hidden="true"
                        className={`relative flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${index === current ? "border-white bg-white text-status-success" : index < current ? "border-status-confirmed bg-status-confirmed text-white" : "border-border-interactive bg-[#f8f5ef]"}`}
                      >
                        {index < current ? (
                          <Check className="size-4" />
                        ) : index === current ? (
                          "•"
                        ) : (
                          ""
                        )}
                      </span>
                      {label}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            {order.paymentUrl && !paid ? (
              <a
                href={order.paymentUrl}
                className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-lg bg-[#103b36] px-4 font-bold text-white transition-colors hover:bg-[#1c514b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                Continuar al pago
              </a>
            ) : null}
            {order.paymentMethod === "transfer" &&
            order.transferInstructions ? (
              <p className="whitespace-pre-wrap">
                Instrucciones de transferencia: {order.transferInstructions}
              </p>
            ) : null}
            {order.paymentMethod === "cash" ? (
              <p className="text-sm">
                Paga en efectivo al recoger o recibir tu pedido.
              </p>
            ) : null}
            {order.paymentMethod !== "codi" &&
            order.reservationStatus === "held" &&
            order.reservationExpiresAt ? (
              <p className="text-sm">
                El negocio debe confirmar el pedido antes del{" "}
                {new Intl.DateTimeFormat("es-MX", {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(new Date(order.reservationExpiresAt))}{" "}
                para conservar el apartado.
              </p>
            ) : order.paymentMethod !== "codi" &&
              order.reservationStatus === "released" &&
              order.fulfillment === "pending" ? (
              <p className="text-sm">
                El apartado venció. Contacta al negocio para confirmar
                disponibilidad o acordar la devolución de cualquier pago.
              </p>
            ) : null}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button
                type="button"
                variant="outline"
                size="md"
                className="cursor-pointer rounded-lg border-primary text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                onClick={() => void copy()}
              >
                <Copy aria-hidden="true" />
                {copied ? "Enlace copiado" : "Copiar enlace de seguimiento"}
              </Button>
              {share ? (
                <a
                  href={share}
                  className="inline-flex min-h-12 cursor-pointer items-center justify-center rounded-lg bg-[#25D366] px-5 text-base font-semibold text-[#103b26] hover:bg-[#20bd5a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  Enviar pedido por WhatsApp
                </a>
              ) : !order.businessWhatsapp ? (
                <p className="text-sm text-muted-foreground">
                  El negocio no tiene un número de WhatsApp configurado para
                  recibir el pedido.
                </p>
              ) : null}
              {simulatorUrl && paid ? (
                <a
                  href={simulatorUrl}
                  className="inline-flex min-h-12 items-center text-sm font-semibold text-primary underline"
                >
                  Abrir simulador de prueba local
                </a>
              ) : null}
            </div>
            <p className="text-sm text-muted-foreground">
              Guarda el enlace de seguimiento para consultar tu pedido desde
              otro dispositivo o si tu navegador no guarda el historial.
            </p>
          </section>
          <section
            aria-label="Productos del pedido"
            className="flex min-w-0 flex-col gap-3 rounded-xl border border-[#ded8ce] p-4 sm:p-5"
          >
            <h3 className="text-lg font-bold">Productos</h3>
            <ul className="divide-y divide-[#ddd7ce] border-t border-[#ddd7ce]">
              {order.lines.map((line) => (
                <li
                  key={`${line.name}-${line.unitPriceCents}`}
                  className="flex min-w-0 items-center gap-3 py-3"
                >
                  <ProductThumb
                    hasPhoto={line.photoUrl != null}
                    src={line.photoUrl ?? undefined}
                    quietFallback
                    className="size-14 rounded-lg sm:size-[72px]"
                  />
                  <span className="min-w-0 flex-1">
                    <strong className="block break-words text-lg font-bold leading-6">
                      {line.name}
                    </strong>
                    <span className="mt-1 block text-base text-ink-500">
                      {line.quantity} × {formatMxn(line.unitPriceCents)}
                    </span>
                  </span>
                  <strong className="shrink-0 text-base font-bold tabular-nums">
                    {formatMxn(line.lineTotalCents)}
                  </strong>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-3 rounded-lg bg-[#e1ebe3] px-4 py-3">
              <span className="font-bold">Total del pedido</span>
              <strong className="text-lg tabular-nums">
                {formatMxn(order.totalCents)} MXN
              </strong>
            </div>
            {order.deliveryMethod ? (
              <div className="text-sm">
                <p>
                  {order.deliveryMethod === "delivery"
                    ? `Entrega a domicilio: ${order.deliveryAddress ?? ""}`
                    : "Pasar a recoger"}
                </p>
                <p>Entrega: {formatMxn(order.deliveryFeeCents ?? 0)}</p>
                <p>
                  Anticipo sugerido:{" "}
                  {formatMxn(order.suggestedDepositCents ?? 0)}
                </p>
                {order.paymentMethod !== "codi" ? (
                  <p>
                    Pagado: {formatMxn(order.receivedCents ?? 0)} · Falta:{" "}
                    {formatMxn(order.totalCents - (order.receivedCents ?? 0))}
                  </p>
                ) : null}
              </div>
            ) : null}
          </section>
        </div>
        <p className="mt-auto pt-5 text-center text-sm text-ink-500">
          Powered by <strong className="text-foreground">CobraVoz</strong>
        </p>
      </div>
    </div>
  );
}
