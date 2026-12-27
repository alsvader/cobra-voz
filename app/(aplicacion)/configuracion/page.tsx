import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import {
  ChevronRight,
  CreditCard,
  Layers,
  LogOut,
  Network,
  Package,
  Store,
  type LucideIcon,
} from "lucide-react";
import { getDb } from "@/adapters/db/client";
import { ContextSwitches } from "@/components/home/context-switches";
import { AdminContextHeader } from "@/components/merchant/admin-context-header";
import { MenuBranding } from "@/components/settings/menu-branding";
import { MerchantNameField } from "@/components/settings/merchant-name-field";
import { VoiceAnnouncementsSwitch } from "@/components/settings/voice-announcements-switch";
import { AppBar, AppRail, AppSidebar } from "@/components/shell/app-nav";
import { AppShell } from "@/components/ui/app-shell";
import { Button, buttonVariants } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { Skeleton } from "@/components/ui/skeleton";
import { findActiveBranchForUser } from "@/modules/branches/service";
import { requireMerchantContext } from "@/modules/identity/guards";
import { getMerchantProfile } from "@/modules/merchant/service";
import { getPreferences } from "@/modules/preferences/service";
import { newBranchPath, newBusinessPath, ROUTES } from "@/lib/routes";
import { cn } from "@/lib/utils";
import { logoutAction } from "./actions";

export const metadata: Metadata = {
  title: "Configuración",
  description: "Datos de tu comercio y preferencias de audio.",
};

export default function ConfiguracionPage() {
  return (
    <Suspense fallback={<SettingsSkeleton />}>
      <SettingsContent />
    </Suspense>
  );
}

function SettingsSideNav() {
  return (
    <>
      <AppSidebar current="configuracion" className="g01-desktop-sidebar" />
      <AppRail
        current="configuracion"
        className="g01-tablet-rail lg:my-6 lg:w-24"
      />
    </>
  );
}

async function SettingsContent() {
  // Autoriza junto a los datos: el comercio sale de la sesión, no de la URL.
  const { merchantId, userId } = await requireMerchantContext();
  const db = getDb();
  let profile;
  let preferences;
  let activeBranch;
  try {
    [profile, preferences, activeBranch] = await Promise.all([
      getMerchantProfile(db, merchantId),
      getPreferences(db, merchantId),
      findActiveBranchForUser(db, userId, merchantId),
    ]);
  } catch {
    return <SettingsError />;
  }

  const merchantName = profile?.name ?? "Tu comercio";
  const context = {
    merchantName,
    branchName: activeBranch.name,
    desde: ROUTES.settings,
  };

  return (
    <AppShell
      frame="workspace"
      sideNav={<SettingsSideNav />}
      bottomNav={<AppBar current="configuracion" collapse />}
      workspaceHeader={
        <AdminContextHeader
          {...context}
          backHref={ROUTES.app}
          backLabel="Volver a Inicio"
        />
      }
    >
      <header className="mb-4 flex flex-wrap items-center justify-between gap-3 md:mb-6 xl:mb-8">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Configuración
        </h1>
        <ContextSwitches
          {...context}
          compact
          className="hidden max-w-[35rem] xl:flex"
        />
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:items-start">
        <div className="flex flex-col gap-6 md:col-start-1 md:row-start-1">
          <section
            aria-labelledby="tu-comercio"
            className="flex flex-col gap-2"
          >
            <h2 id="tu-comercio" className="text-lg font-bold text-foreground">
              Tu comercio
            </h2>
            <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
              <dl>
                <MerchantNameField name={merchantName} />
              </dl>
            </div>
          </section>

          <MenuBranding
            hasLogo={!!profile?.menuLogoKey}
            hasBanner={!!profile?.menuBannerKey}
          />

          <section
            aria-labelledby="cuenta-pagos"
            className="flex flex-col gap-2"
          >
            <h2 id="cuenta-pagos" className="text-lg font-bold text-foreground">
              Cuenta que recibe los pagos
            </h2>
            <div className="flex items-start gap-3 rounded-lg border border-border bg-surface p-4 shadow-card">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                <CreditCard
                  aria-hidden="true"
                  className="size-5 shrink-0"
                  strokeWidth={1.75}
                />
              </span>
              <div className="flex min-w-0 flex-col gap-1">
                <dl>
                  <dt className="sr-only">Cuenta que recibe los pagos</dt>
                  <dd className="break-words text-base font-semibold text-foreground">
                    {profile?.receivingAccountLabel ?? "Configurada"}
                  </dd>
                </dl>
                <p className="text-sm text-muted-foreground">
                  La cuenta la configura CobraVoz y no se puede cambiar desde
                  aquí.
                </p>
              </div>
            </div>
          </section>

          <section
            aria-labelledby="preferencias"
            className="flex flex-col gap-2"
          >
            <h2 id="preferencias" className="text-lg font-bold text-foreground">
              Preferencias
            </h2>
            <div className="rounded-lg border border-border bg-surface p-4 shadow-card">
              <VoiceAnnouncementsSwitch
                initialEnabled={preferences.voiceAnnouncementsEnabled}
              />
            </div>
          </section>
        </div>

        <section
          aria-labelledby="administracion"
          className="flex flex-col gap-2 md:col-start-2 md:row-span-2 md:row-start-1 md:self-start"
        >
          <h2 id="administracion" className="text-lg font-bold text-foreground">
            Administración
          </h2>
          <nav
            aria-label="Administración"
            className="overflow-hidden rounded-lg border border-border bg-surface shadow-card"
          >
            <ul className="divide-y divide-border">
              <AdminLink
                href={newBusinessPath(ROUTES.settings)}
                icon={Store}
                label="Agregar negocio"
              />
              <AdminLink
                href={newBranchPath(ROUTES.settings)}
                icon={Network}
                label="Agregar sucursal"
              />
              <AdminLink
                href={ROUTES.products}
                icon={Package}
                label="Productos"
              />
              <AdminLink
                href={ROUTES.categories}
                icon={Layers}
                label="Categorías"
              />
            </ul>
          </nav>
        </section>

        <form action={logoutAction} className="md:col-start-1 md:row-start-2">
          <Button
            type="submit"
            variant="outline"
            size="lg"
            className="w-full border-danger-ink text-danger-ink hover:bg-status-error-soft active:bg-status-error-soft"
          >
            <LogOut aria-hidden="true" />
            Cerrar sesión
          </Button>
        </form>
      </div>
    </AppShell>
  );
}

function AdminLink({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: LucideIcon;
  label: string;
}) {
  return (
    <li>
      <Link
        href={href}
        className="flex min-h-14 items-center gap-3 px-4 py-3 text-base font-semibold text-foreground transition-colors hover:bg-surface-subtle"
      >
        <Icon
          aria-hidden="true"
          className="size-5 shrink-0 text-primary"
          strokeWidth={1.75}
        />
        <span className="min-w-0 flex-1 break-words">{label}</span>
        <ChevronRight
          aria-hidden="true"
          className="size-5 shrink-0 text-muted-foreground"
        />
      </Link>
    </li>
  );
}

function SettingsError() {
  return (
    <AppShell
      frame="workspace"
      sideNav={<SettingsSideNav />}
      bottomNav={<AppBar current="configuracion" collapse />}
    >
      <div className="flex flex-col gap-4">
        <h1 className="text-2xl font-bold text-foreground xl:text-3xl">
          Configuración
        </h1>
        <Notice
          tone="error"
          label="No pudimos cargar tu configuración"
          action={
            <Link
              href={ROUTES.settings}
              className={cn(
                buttonVariants({ variant: "outline", size: "md" }),
                "self-start",
              )}
            >
              Reintentar
            </Link>
          }
        >
          Revisa tu conexión e inténtalo de nuevo.
        </Notice>
      </div>
    </AppShell>
  );
}

function SettingsSkeleton() {
  return (
    <AppShell
      frame="workspace"
      sideNav={<SettingsSideNav />}
      bottomNav={<AppBar current="configuracion" collapse />}
    >
      <div className="flex flex-col gap-6" aria-hidden="true">
        <Skeleton className="h-8 w-48" />
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-20 rounded-lg" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-52" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-24 rounded-lg" />
        </div>
        <div className="flex flex-col gap-2">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-56 rounded-lg" />
        </div>
        <Skeleton className="h-14 rounded-button" />
      </div>
    </AppShell>
  );
}
