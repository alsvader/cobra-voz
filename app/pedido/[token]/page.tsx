import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { OrderPoll } from "@/components/menu/order-poll";
import { OrderStatus } from "@/components/menu/order-status";
import { AppShell } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicConfig } from "@/lib/config/public-env";
import { orderPath } from "@/lib/routes";
import { getTrackedOrder } from "@/modules/menu/tracking";

type Params = Promise<{ token: string }>;

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false, follow: false },
};

export default function OrderPage({ params }: { params: Params }) {
  return (
    <Suspense fallback={<OrderSkeleton />}>
      <OrderContent params={params} />
    </Suspense>
  );
}

async function OrderContent({ params }: { params: Params }) {
  const { token } = await params;
  const order = await getTrackedOrder(getDb(), token);
  if (!order) notFound();
  const waiting =
    order.paymentStatus === "created" ||
    order.paymentStatus === "waiting_payment" ||
    order.paymentStatus === "qr_uncertain";
  const trackingUrl = `${getPublicConfig().appUrl.replace(/\/$/, "")}${orderPath(order.accessToken)}`;

  return (
    <AppShell>
      <OrderPoll active={waiting} />
      <OrderStatus order={order} trackingUrl={trackingUrl} />
    </AppShell>
  );
}

function OrderSkeleton() {
  return (
    <AppShell>
      <div className="flex flex-col gap-3 py-6">
        <Skeleton className="h-8 w-36" />
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-12 rounded-button" />
      </div>
    </AppShell>
  );
}
