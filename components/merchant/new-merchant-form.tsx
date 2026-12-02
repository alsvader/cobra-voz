import { createMerchantAction } from "@/app/(aplicacion)/negocios/actions";
import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";

export function NewMerchantForm({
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
      action={createMerchantAction}
      className="flex flex-col gap-5"
      noValidate
    >
      {error ? (
        <Notice tone="error" label="No se creó el negocio">
          {error}
        </Notice>
      ) : null}
      <input type="hidden" name="desde" value={desde} />
      <TextField
        label="Nombre del negocio"
        name="name"
        autoComplete="organization"
        required
        defaultValue={defaultName}
      />
      <Button type="submit">Crear negocio</Button>
    </form>
  );
}
