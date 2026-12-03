import Link from "next/link";
import { branchesPath } from "@/lib/routes";

/**
 * Sucursal activa. Con una sola no se muestra: el encabezado sigue siendo
 * solo el nombre del negocio.
 */
export function BranchNameControl({
  name,
  branchCount,
  desde,
}: {
  name: string;
  branchCount: number;
  desde: string;
}) {
  if (branchCount < 2) return null;

  return (
    <Link
      href={branchesPath(desde)}
      className="block max-w-full truncate text-left text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline"
    >
      {name}
      <span className="sr-only">, cambiar de sucursal</span>
    </Link>
  );
}
