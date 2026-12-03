import { createBranchAction } from "@/app/(aplicacion)/sucursales/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import { BRANCH_NAME_TAKEN_MESSAGE } from "@/modules/branches/service";
import { MERCHANT_NAME_MESSAGE } from "@/modules/merchant/name";

const ERRORS: Record<string, string> = {
  invalid_name: MERCHANT_NAME_MESSAGE,
  name_taken: BRANCH_NAME_TAKEN_MESSAGE,
  unavailable: "No pudimos crear la sucursal. Inténtalo de nuevo.",
};

export function branchErrorMessage(code: string | undefined): string | null {
  if (!code) return null;
  return ERRORS[code] ?? null;
}

export function NewBranchForm({
  defaultName,
  error,
  desde,
}: {
  defaultName: string;
  error: string | null;
  desde: string;
}) {
  return (
    <form
      action={createBranchAction}
      className="flex flex-col gap-5"
      noValidate
    >
      {error ? (
        <Notice tone="error" label="No se creó la sucursal">
          {error}
        </Notice>
      ) : null}
      <input type="hidden" name="desde" value={desde} />
      <TextField
        label="Nombre de la sucursal"
        name="name"
        autoComplete="organization"
        required
        defaultValue={defaultName}
      />
      <Button type="submit">Crear sucursal</Button>
    </form>
  );
}
