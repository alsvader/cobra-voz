/** El simulador de pedidos nunca se habilita en despliegues ni con BD remota. */
type Env = Record<string, string | undefined>;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);
const MOCK_LINK =
  /^mock-link-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isLocalMenuSimulatorAllowed(
  host: string | null,
  env: Env = {
    NEXT_PUBLIC_APP_ENV: process.env.NEXT_PUBLIC_APP_ENV,
    VERCEL_ENV: process.env.VERCEL_ENV,
    DATABASE_URL: process.env.DATABASE_URL,
  },
): boolean {
  if (
    env.NEXT_PUBLIC_APP_ENV !== "local" ||
    (env.VERCEL_ENV && env.VERCEL_ENV !== "development") ||
    !host ||
    !env.DATABASE_URL
  )
    return false;
  try {
    const requestHost = new URL(`http://${host}`);
    const database = new URL(env.DATABASE_URL);
    return (
      requestHost.host === host.toLowerCase() &&
      LOCAL_HOSTS.has(requestHost.hostname) &&
      LOCAL_HOSTS.has(database.hostname)
    );
  } catch {
    return false;
  }
}

export function isMockMenuLinkId(id: string): boolean {
  return MOCK_LINK.test(id);
}

/** El enlace en la BD conserva el formato mock existente; no es un enlace real. */
export function isMockMenuPaymentUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname === "app.mipey.mx" &&
      /^\/payment-link\/[^/]+$/.test(parsed.pathname) &&
      isMockMenuLinkId(parsed.pathname.slice("/payment-link/".length))
    );
  } catch {
    return false;
  }
}

export function localMenuSimulatorPath(token: string): string {
  return `/pedido/${encodeURIComponent(token)}/simulador`;
}

/** Conserva intacto cualquier enlace que no sea un mock local permitido. */
export function selectMenuPaymentUrl(
  url: string | null,
  token: string | null,
  host: string | null,
  adapterKind: "mock" | "real",
  env?: Env,
): string | null {
  if (
    url &&
    token &&
    adapterKind === "mock" &&
    isLocalMenuSimulatorAllowed(host, env) &&
    isMockMenuPaymentUrl(url)
  )
    return localMenuSimulatorPath(token);
  return url;
}
