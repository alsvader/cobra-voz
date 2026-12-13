import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { MerchantNameControl } from "@/components/merchant/merchant-name-control";
import { MerchantNameField } from "@/components/settings/merchant-name-field";
import { VoiceAnnouncementsSwitch } from "@/components/settings/voice-announcements-switch";
import { AppShell } from "@/components/ui/app-shell";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requireMerchantContext } from "@/modules/identity/guards";
import { listMerchantsForUser } from "@/modules/identity/merchant-access";
import { getMerchantProfile } from "@/modules/merchant/service";
import { getPreferences } from "@/modules/preferences/service";
import { newBranchPath, newBusinessPath, ROUTES } from "@/lib/routes";
import { logoutAction } from "./actions";

export const metadata: Metadata = {
  title: "Configuración",
  description: "Datos de tu comercio y preferencias de audio.",
};

export default function ConfiguracionPage() {
  return (
    <AppShell
      header={
        <PageHeader
          title="Configuración"
          backHref={ROUTES.app}
          backLabel="Volver a Inicio"
        />
      }
    >
      {/* Datos del comercio y sesión: se leen en la petición, tras Suspense. */}
      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsContent />
      </Suspense>
    </AppShell>
  );
}

async function SettingsContent() {
  // Autoriza junto a los datos: el comercio sale de la sesión, no de la URL.
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  const [profile, preferences, memberships] = await Promise.all([
    getMerchantProfile(db, merchantId),
    getPreferences(db, merchantId),
    listMerchantsForUser(db, userId, { includeDisabled: true }),
  ]);

  return (
    <div className="flex flex-col gap-8 py-4">
      <MerchantNameControl
        name={profile?.name ?? "Tu comercio"}
        merchantCount={memberships.length}
        desde={ROUTES.settings}
      />
      <section
        aria-labelledby="comercio"
        className="flex flex-col gap-4 rounded-lg border border-border bg-surface p-5 shadow-card"
      >
        <h2 id="comercio" className="text-lg font-semibold text-foreground">
          Tu comercio
        </h2>
        <dl className="flex flex-col gap-4">
          <MerchantNameField name={profile?.name ?? ""} />
          <div className="flex flex-col gap-1">
            <dt className="text-sm text-muted-foreground">
              Cuenta que recibe los pagos
            </dt>
            <dd className="text-base font-semibold text-foreground">
              {profile?.receivingAccountLabel ?? "Configurada"}
            </dd>
          </div>
        </dl>
        <p className="text-sm text-muted-foreground">
          La cuenta que recibe los pagos la configura CobraVoz y no se puede
          cambiar desde aquí.
        </p>
        <Link
          href={newBusinessPath(ROUTES.settings)}
          className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
        >
          Agregar negocio
        </Link>
        <Link
          href={newBranchPath(ROUTES.settings)}
          className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
        >
          Agregar sucursal
        </Link>
        <Link
          href={ROUTES.products}
          className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
        >
          Productos
        </Link>
        <Link
          href={ROUTES.categories}
          className="inline-flex min-h-11 items-center self-start text-sm font-semibold text-teal-700 underline-offset-4 hover:underline"
        >
          Categorías
        </Link>
      </section>

      <section
        aria-label="Preferencias"
        className="rounded-lg border border-border bg-surface p-5 shadow-card"
      >
        <VoiceAnnouncementsSwitch
          initialEnabled={preferences.voiceAnnouncementsEnabled}
        />
      </section>

      <form action={logoutAction}>
        <Button type="submit" variant="outline">
          <LogOut aria-hidden="true" />
          Cerrar sesión
        </Button>
      </form>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-8 py-4" aria-hidden="true">
      <Skeleton className="h-48 rounded-lg" />
      <Skeleton className="h-24 rounded-lg" />
      <Skeleton className="h-14 rounded-button" />
    </div>
  );
}
