import Link from "next/link";
import { businessesPath } from "@/lib/routes";

/**
 * Nombre del negocio activo. Con uno solo es texto. Con dos o más, contando
 * los deshabilitados, abre la lista para volver a habilitar otro.
 */
export function MerchantNameControl({
  name,
  merchantCount,
  desde,
}: {
  name: string;
  /** Habilitados y deshabilitados. */
  merchantCount: number;
  desde: string;
}) {
  const className =
    "block max-w-full truncate text-left text-xl font-bold text-foreground";

  if (merchantCount < 2) {
    return <p className={className}>{name}</p>;
  }

  return (
    <Link
      href={businessesPath(desde)}
      className={`${className} rounded-md underline-offset-4 hover:underline`}
    >
      {name}
      <span className="sr-only">, cambiar de negocio</span>
    </Link>
  );
}
