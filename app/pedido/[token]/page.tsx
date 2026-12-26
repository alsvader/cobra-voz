import type { Metadata } from "next";
import { Suspense } from "react";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { OrderPoll } from "@/components/menu/order-poll";
import { OrderStatus } from "@/components/menu/order-status";
import { AppShell } from "@/components/ui/app-shell";
import { TrackingSkeletonContent } from "@/components/menu/loading-skeletons";
import { getPublicConfig } from "@/lib/config/public-env";
import { orderPath } from "@/lib/routes";
import { getTrackedOrder } from "@/modules/menu/tracking";
import { getLocalMockMenuOrder } from "@/modules/menu/local-payment";
import {
  isLocalMenuSimulatorAllowed,
  localMenuSimulatorPath,
} from "@/modules/menu/local-payment-guard";

type Params = Promise<{ token: string }>;
type Search = Promise<{ desde?: string; sucursal?: string }>;

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false, follow: false },
};

export default function OrderPage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderContent({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: Search;
}) {
  const [{ token }, query] = await Promise.all([params, searchParams]);
  const order = await getTrackedOrder(getDb(), token);
  if (!order) notFound();
  const host = (await headers()).get("host");
  const localMock = isLocalMenuSimulatorAllowed(host)
    ? await getLocalMockMenuOrder(getDb(), token)
    : null;
  const simulatorUrl = localMock ? localMenuSimulatorPath(token) : null;
  const waiting =
    order.paymentStatus === "created" ||
    order.paymentStatus === "waiting_payment" ||
    order.paymentStatus === "qr_uncertain";
  const trackingBase =
    localMock && host
      ? `http://${host}`
      : getPublicConfig().appUrl.replace(/\/$/, "");
  const trackingUrl = `${trackingBase}${orderPath(order.accessToken)}`;
  const menuPathname = order.menuPath.split("?")[0];
  const purchasesPath =
    query.desde === "compras"
      ? `${menuPathname}/compras${query.sucursal ? `?sucursal=${encodeURIComponent(query.sucursal)}` : ""}`
      : null;

  return (
    <AppShell className="md:max-lg:portrait:max-w-[720px] md:max-lg:portrait:[&_main]:px-6 min-[960px]:max-lg:landscape:max-w-[1008px] min-[960px]:max-lg:landscape:[&_main]:px-6 lg:max-w-[1328px] lg:[&_main]:px-6 lg:[&_main]:pt-6">
      <OrderPoll active={waiting} />
      <OrderStatus
        order={
          simulatorUrl && order.paymentUrl
            ? { ...order, paymentUrl: simulatorUrl }
            : order
        }
        trackingUrl={trackingUrl}
        simulatorUrl={simulatorUrl}
        purchasesPath={purchasesPath}
      />
    </AppShell>
  );
}

function OrderSkeleton() {
  return (
    <AppShell className="md:max-lg:portrait:max-w-[720px] md:max-lg:portrait:[&_main]:px-6 min-[960px]:max-lg:landscape:max-w-[1008px] min-[960px]:max-lg:landscape:[&_main]:px-6 lg:max-w-[1328px] lg:[&_main]:px-6 lg:[&_main]:pt-6">
      <TrackingSkeletonContent />
    </AppShell>
  );
}
