import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { getPeyAdapter } from "@/adapters/pey";
import { LocalPaymentSimulator } from "@/components/menu/local-payment-simulator";
import { AppShell } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMxn } from "@/modules/charges/amount";
import { isLocalMenuSimulatorAllowed } from "@/modules/menu/local-payment-guard";
import { getLocalMockMenuOrder } from "@/modules/menu/local-payment";
import { getTrackedOrder } from "@/modules/menu/tracking";

export const metadata: Metadata = {
  title: "Simulador de pago local",
  robots: { index: false, follow: false },
};
export default function Page({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AppShell>
          <Skeleton className="mt-6 h-32 rounded-lg" />
        </AppShell>
      }
    >
      <Content params={params} />
    </Suspense>
  );
}
async function Content({ params }: { params: Promise<{ token: string }> }) {
  const [requestHeaders, { token }] = await Promise.all([headers(), params]);
  if (
    !isLocalMenuSimulatorAllowed(requestHeaders.get("host")) ||
    getPeyAdapter().kind !== "mock"
  )
    notFound();
  const [mock, order] = await Promise.all([
    getLocalMockMenuOrder(getDb(), token),
    getTrackedOrder(getDb(), token),
  ]);
  if (!mock || !order) notFound();
  return (
    <AppShell>
      <div className="flex flex-col gap-5 py-6">
        <header>
          <p className="text-sm font-bold text-primary">Solo localhost</p>
          <h1 className="text-2xl font-bold">Simulador de pago</h1>
          <p className="mt-2 text-ink-500">
            {order.merchantName} · {order.branchName}
          </p>
          <p className="font-semibold">
            {order.reference ?? "Pedido de prueba"} ·{" "}
            {formatMxn(order.totalCents)} MXN
          </p>
        </header>
        <LocalPaymentSimulator
          token={token}
          paymentStatus={order.paymentStatus}
          fulfillment={order.fulfillment}
          catalogKind={order.catalogKind}
          canPay={mock.canPay}
        />
      </div>
    </AppShell>
  );
}
