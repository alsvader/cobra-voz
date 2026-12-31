"use client";
import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { PurchasesNavigation } from "@/components/menu/purchases-navigation";
import { ProductThumb } from "@/components/catalog/catalog-parts";
import { PurchaseRowsSkeleton } from "@/components/menu/loading-skeletons";
import { formatMxn } from "@/modules/charges/amount";
import { orderPath, publicMenuPath } from "@/lib/routes";
import type { PublicBranch } from "@/modules/menu/service";
import { storedOrderTokens } from "@/modules/menu/stored-orders";
import { fetchPurchases, type Purchase } from "@/modules/menu/purchases-client";

export function Purchases({
  publicCode,
  publicSlug = publicCode,
  branchId,
  header,
}: {
  publicCode: string;
  publicSlug?: string;
  branchId?: string;
  header?: {
    merchantName: string;
    logoUrl?: string;
    branches: PublicBranch[];
    branch: PublicBranch | null;
  } | null;
}) {
  const [orders, setOrders] = useState<Purchase[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve()
      .then(async () => {
        const tokens = storedOrderTokens(publicCode);
        return {
          orders: await fetchPurchases(publicCode, tokens, controller.signal),
        };
      })
      .then((data) => {
        if (!controller.signal.aborted) {
          setOrders(data.orders);
          setState("ready");
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setState("error");
      });
    return () => controller.abort();
  }, [publicCode, retry]);
  return (
    <div className="flex min-h-full flex-col">
      <PurchasesNavigation
        publicCode={publicCode}
        publicSlug={publicSlug}
        branchId={branchId}
        merchantName={header?.merchantName ?? "Mis compras"}
        logoUrl={header?.logoUrl}
        branches={header?.branches ?? []}
        branch={header?.branch ?? null}
      />
      <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-4 sm:px-6 lg:px-8">
        <a
          href={publicMenuPath(publicSlug, branchId)}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-md text-sm font-semibold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ArrowLeft aria-hidden="true" className="size-5" />
          Volver al menú
        </a>
        <h1 className="mt-3 text-2xl font-bold text-[#173b38] sm:text-[28px]">
          Mis compras
        </h1>
        <p className="mt-2 text-sm text-ink-500">
          Tus compras se guardan en este navegador. Conserva el enlace de
          seguimiento para abrir cada pedido en otro dispositivo.
        </p>
        {!header && orders[0]?.merchantName ? (
          <p className="mt-2 text-sm text-ink-500">{orders[0].merchantName}</p>
        ) : null}
        <div className="mt-7 flex items-center justify-between gap-3 border-b border-[#ddd7ce] pb-3">
          <h2 className="text-base font-bold text-[#173b38]">
            Pedidos realizados
          </h2>
          {state === "ready" ? (
            <span className="text-base font-semibold text-ink-500">
              {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
            </span>
          ) : null}
        </div>
        {state === "loading" ? (
          <PurchaseRowsSkeleton />
        ) : state === "error" ? (
          <div
            role="alert"
            className="flex min-h-48 flex-col items-center justify-center gap-3 px-4 py-8 text-center"
          >
            <p className="text-base text-ink-500">
              No pudimos cargar tus compras.
            </p>
            <button
              type="button"
              className="min-h-11 cursor-pointer rounded-md px-2 font-semibold text-primary underline underline-offset-4 hover:text-teal-700 active:text-[#103b36] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              onClick={() => {
                setState("loading");
                setRetry((n) => n + 1);
              }}
            >
              Reintentar
            </button>
          </div>
        ) : !orders.length ? (
          <div className="flex min-h-48 flex-col items-center justify-center gap-3 px-4 py-8 text-center">
            <p className="max-w-sm text-base text-ink-500">
              Aún no hay compras guardadas en este navegador.
            </p>
            <a
              href={publicMenuPath(publicSlug, branchId)}
              className="inline-flex min-h-11 items-center rounded-md px-2 font-semibold text-primary underline underline-offset-4 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              Ir al menú
            </a>
          </div>
        ) : (
          <ul className="divide-y divide-[#ddd7ce] border-b border-[#ddd7ce]">
            {orders.map((order) => {
              const first = order.lines[0];
              const quantity = order.lines.reduce(
                (sum, line) => sum + line.quantity,
                0,
              );
              const names = order.lines
                .slice(0, 2)
                .map((line) => line.name)
                .join(" y ");
              const date = new Date(order.createdAt);
              const dateLabel = Number.isNaN(date.getTime())
                ? null
                : new Intl.DateTimeFormat("es-MX", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  }).format(date);
              return (
                <li key={order.token}>
                  <a
                    href={`${orderPath(order.token)}?desde=compras${branchId ? `&sucursal=${encodeURIComponent(branchId)}` : ""}`}
                    className="flex min-h-24 min-w-0 items-center gap-3 rounded-lg py-4 transition-colors hover:bg-[#edeae3] active:bg-[#e7e3db] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-2"
                  >
                    <ProductThumb
                      hasPhoto={!!first?.photoUrl}
                      src={first?.photoUrl ?? undefined}
                      quietFallback
                      className="size-14 rounded-lg sm:size-[72px]"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block break-words text-base leading-5 font-bold text-[#173b38] sm:text-lg sm:leading-6">
                        {names || "Pedido"}
                      </span>
                      <span className="mt-1 block text-sm text-ink-500">
                        {dateLabel ? `${dateLabel} · ` : ""}
                        {quantity} {quantity === 1 ? "producto" : "productos"}
                        {order.lines.length > 2
                          ? ` · y ${order.lines.length - 2} más`
                          : ""}
                      </span>
                      <span className="mt-1 block text-lg font-bold text-[#103b36] tabular-nums sm:hidden">
                        {formatMxn(order.totalCents)}
                      </span>
                      {order.reference ? (
                        <span className="mt-1 block break-words text-sm font-medium text-ink-500 sm:hidden">
                          Pedido {order.reference}
                        </span>
                      ) : null}
                    </span>
                    <span className="hidden shrink-0 text-right sm:block">
                      <span className="block text-xl font-bold text-[#103b36] tabular-nums">
                        {formatMxn(order.totalCents)}
                      </span>
                      {order.reference ? (
                        <span className="mt-1 block text-base font-medium text-ink-500">
                          Pedido {order.reference}
                        </span>
                      ) : null}
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0 text-primary"
                    />
                  </a>
                </li>
              );
            })}
          </ul>
        )}
        <p className="mt-auto pt-10 text-center text-sm text-ink-500">
          Powered by <strong className="text-foreground">CobraVoz</strong>
        </p>
      </div>
    </div>
  );
}
