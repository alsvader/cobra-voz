"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ChevronRight, MapPin } from "lucide-react";
import { ProductThumb } from "@/components/catalog/catalog-parts";
import { PurchaseRowsSkeleton } from "@/components/menu/loading-skeletons";
import { formatMxn } from "@/modules/charges/amount";
import { orderPath, publicMenuPath } from "@/lib/routes";
import type { PublicBranch } from "@/modules/menu/service";
import {
  ORDER_TOKEN,
  parseStoredOrders,
  storedOrdersKey,
} from "@/modules/menu/stored-orders";

type Purchase = {
  token: string;
  reference: string | null;
  merchantName: string;
  createdAt: string;
  totalCents: number;
  lines: { name: string; quantity: number; photoUrl: string | null }[];
};
export function Purchases({
  publicCode,
  branchId,
  header,
}: {
  publicCode: string;
  branchId?: string;
  header?: {
    merchantName: string;
    branches: PublicBranch[];
    branch: PublicBranch | null;
  } | null;
}) {
  const router = useRouter();
  const [orders, setOrders] = useState<Purchase[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve()
      .then(async () => {
        const tokens = parseStoredOrders(
          localStorage.getItem(storedOrdersKey(publicCode)),
        ).map((order) => order.token);
        const legacy = localStorage.getItem(`cobravoz.pedido.${publicCode}`);
        if (legacy && ORDER_TOKEN.test(legacy) && !tokens.includes(legacy))
          tokens.unshift(legacy);
        if (!tokens.length) return { orders: [] as Purchase[] };
        const response = await fetch(
          `/api/m/${encodeURIComponent(publicCode)}/compras`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ tokens: tokens.slice(0, 8) }),
            signal: controller.signal,
          },
        );
        if (!response.ok) throw new Error();
        return response.json() as Promise<{ orders: Purchase[] }>;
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
    <div className="flex flex-col py-4">
      {header ? (
        <header className="mb-5 hidden flex-col gap-2 md:max-lg:portrait:flex min-[960px]:max-lg:landscape:flex lg:flex">
          <h2 className="text-[34px] leading-10 font-bold tracking-tight text-foreground">
            {header.merchantName}
          </h2>
          {header.branches.length > 1 ? (
            <label className="relative flex min-h-12 items-center gap-2 rounded-[10px] border border-border bg-surface px-3">
              <MapPin
                aria-hidden="true"
                className="size-5 shrink-0 text-primary"
              />
              <span className="sr-only">Sucursal</span>
              <select
                className="min-h-11 w-full bg-transparent font-bold"
                value={header.branch?.id ?? ""}
                onChange={(event) => {
                  if (event.target.value)
                    router.push(
                      `${publicMenuPath(publicCode)}/compras?sucursal=${encodeURIComponent(event.target.value)}`,
                    );
                }}
              >
                {!header.branch ? (
                  <option value="">Elegir sucursal</option>
                ) : null}
                {header.branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </select>
            </label>
          ) : header.branch ? (
            <p className="flex items-center gap-2 font-semibold">
              <MapPin aria-hidden="true" className="size-5 text-primary" />
              {header.branch.name}
            </p>
          ) : null}
          {header.branch?.address ? (
            <p className="text-sm text-muted-foreground">
              {header.branch.address}
            </p>
          ) : null}
        </header>
      ) : null}
      <a
        href={publicMenuPath(publicCode, branchId)}
        className="inline-flex min-h-11 items-center gap-2 self-start text-base font-bold text-primary"
      >
        <ArrowLeft aria-hidden="true" className="size-5" />
        Volver al menú
      </a>
      <h1 className="mt-5 text-[34px] leading-10 font-extrabold tracking-tight">
        Mis compras
      </h1>
      {orders[0]?.merchantName ? (
        <p
          className={
            header
              ? "mt-3 text-lg leading-6 font-bold text-foreground md:max-lg:portrait:hidden min-[960px]:max-lg:landscape:hidden lg:hidden"
              : "mt-3 text-lg leading-6 font-bold text-foreground"
          }
        >
          {orders[0].merchantName}
        </p>
      ) : null}
      <div className="mt-7 flex items-center justify-between gap-3">
        <h2 className="font-bold text-ink-500">Pedidos realizados</h2>
        {state === "ready" ? (
          <span className="text-sm font-semibold text-ink-500">
            {orders.length} {orders.length === 1 ? "pedido" : "pedidos"}
          </span>
        ) : null}
      </div>
      {state === "loading" ? (
        <PurchaseRowsSkeleton />
      ) : state === "error" ? (
        <div className="mt-5">
          <p>No pudimos cargar tus compras.</p>
          <button
            className="mt-3 min-h-11 font-bold text-primary underline"
            onClick={() => {
              setState("loading");
              setRetry((n) => n + 1);
            }}
          >
            Reintentar
          </button>
        </div>
      ) : !orders.length ? (
        <p className="mt-5 text-ink-500">
          Aún no hay compras guardadas en este navegador.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-3">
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
                  className="flex min-h-24 min-w-0 items-center gap-2 rounded-[12px] border border-border bg-surface p-2 min-[360px]:gap-3 min-[360px]:p-[10px]"
                >
                  <ProductThumb
                    hasPhoto={!!first?.photoUrl}
                    src={first?.photoUrl ?? undefined}
                  />
                  <span className="min-w-0 flex-1">
                    <span className="block break-words text-base font-extrabold">
                      {names || "Pedido"}
                    </span>
                    <span className="mt-1 block text-sm text-ink-500">
                      {dateLabel ? `${dateLabel} · ` : ""}
                      {formatMxn(order.totalCents)}
                    </span>
                    <span className="block text-sm text-ink-500">
                      {quantity} {quantity === 1 ? "producto" : "productos"}
                      {order.lines.length > 2
                        ? ` · y ${order.lines.length - 2} más`
                        : ""}
                    </span>
                    {order.reference ? (
                      <span className="block text-xs text-ink-500">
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
      <p className="mt-10 text-center text-sm text-ink-500">
        Powered by <strong className="text-foreground">CobraVoz</strong>
      </p>
    </div>
  );
}
