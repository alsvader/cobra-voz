import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { OfflineBanner } from "@/components/ui/offline-banner";
import { ServiceWorkerRegistration } from "@/components/pwa/service-worker-registration";
import { appOrigin, SITE_DESCRIPTION, SITE_NAME } from "@/lib/share-metadata";
import "./globals.css";

const dmSans = localFont({
  variable: "--font-dm-sans",
  src: [
    {
      path: "../brand/fonts/DMSans-Variable-LatinExt.woff2",
      weight: "400 700",
      style: "normal",
    },
    {
      path: "../brand/fonts/DMSans-Variable-Latin.woff2",
      weight: "400 700",
      style: "normal",
    },
  ],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(appOrigin()),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    type: "website",
    locale: "es_MX",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
  },
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#107B75",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es-MX" className={`${dmSans.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <OfflineBanner />
        {children}
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}
