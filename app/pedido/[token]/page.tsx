import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDb } from "@/adapters/db/client";
import { OrderPoll } from "@/components/menu/order-poll";
import { OrderStatus } from "@/components/menu/order-status";
import { AppShell } from "@/components/ui/app-shell";
import { getPublicConfig } from "@/lib/config/public-env";
import { orderPath } from "@/lib/routes";
import { getTrackedOrder } from "@/modules/menu/tracking";

type Params = Promise<{ token: string }>;

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false, follow: false },
};

export default async function OrderPage({ params }: { params: Params }) {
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
