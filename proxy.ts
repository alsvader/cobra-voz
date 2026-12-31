import { NextResponse, type NextRequest } from "next/server";
import { isPrivatePath, loginUrl } from "@/lib/routes";
import { redirectWithSession, updateSession } from "@/lib/supabase/proxy";

/**
 * Proxy: renueva la sesión de Supabase y hace el redireccionamiento OPTIMISTA
 * de rutas privadas. Solo consulta la base para redirigir enlaces antiguos
 * del menú antes de iniciar el streaming. La autorización ocurre en `modules/identity`.
 *
 * Las rutas `/api` no redirigen: responden 401/403 por sí mismas.
 */
export async function proxy(request: NextRequest) {
  const update = await updateSession(request);
  const { pathname, search } = request.nextUrl;

  const legacyMenu = /^\/m\/([0-9a-f]{32})(\/compras)?$/.exec(pathname);
  if (legacyMenu && (request.method === "GET" || request.method === "HEAD")) {
    const [{ getDb }, { resolvePublicMenuIdentity }] = await Promise.all([
      import("@/adapters/db/client"),
      import("@/modules/menu/public-identity"),
    ]);
    const identity = await resolvePublicMenuIdentity(getDb(), legacyMenu[1]);
    if (identity) {
      const destination = request.nextUrl.clone();
      destination.pathname = `/m/${identity.publicSlug}${legacyMenu[2] ?? ""}`;
      return redirectWithSession(update, destination, 308);
    }
  }

  if (isPrivatePath(pathname) && !update.claims) {
    const destination = new URL(
      loginUrl({
        next: `${pathname}${search}`,
        reason: update.hasAuthCookie ? "sesion-expirada" : undefined,
      }),
      request.url,
    );
    return redirectWithSession(update, destination);
  }

  return update.response ?? NextResponse.next();
}

export const config = {
  // Excluye estáticos, iconos y los archivos de la PWA (deben ser públicos).
  matcher: [
    "/((?!_next/static|_next/image|icons/|brand/|favicon.ico|icon.svg|apple-icon.png|opengraph-image|manifest.webmanifest|sw.js|offline.html).*)",
  ],
};
