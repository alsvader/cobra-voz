import { Suspense } from "react";
import { AppShell } from "@/components/ui/app-shell";
import { Purchases } from "@/components/menu/purchases";

export default function Page({
  params,
  searchParams,
}: {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<{ sucursal?: string }>;
}) {
  return (
    <Suspense
      fallback={
        <AppShell>
          <p className="py-6">Cargando compras…</p>
        </AppShell>
      }
    >
      <Content params={params} searchParams={searchParams} />
    </Suspense>
  );
}
async function Content({
  params,
  searchParams,
}: {
  params: Promise<{ codigo: string }>;
  searchParams: Promise<{ sucursal?: string }>;
}) {
  const [{ codigo }, query] = await Promise.all([params, searchParams]);
  return (
    <AppShell>
      <Purchases publicCode={codigo} branchId={query.sucursal} />
    </AppShell>
  );
}
