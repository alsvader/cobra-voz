import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { getDb } from "@/adapters/db/client";
import { getPeyAdapter } from "@/adapters/pey";
import { LocalPaymentSimulator } from "@/components/menu/local-payment-simulator";
import { AppShell } from "@/components/ui/app-shell";
import { Skeleton } from "@/components/ui/skeleton";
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
    <AppShell frame="workspace" className="bg-[#f8f5ef] [&_main]:p-0">
      <LocalPaymentSimulator
        token={token}
        merchantName={order.merchantName}
        branchName={order.branchName}
        logoUrl={order.logoUrl}
        reference={order.reference}
        totalCents={order.totalCents}
        paymentStatus={order.paymentStatus}
        fulfillment={order.fulfillment}
        catalogKind={order.catalogKind}
        canPay={mock.canPay}
      />
    </AppShell>
  );
}
