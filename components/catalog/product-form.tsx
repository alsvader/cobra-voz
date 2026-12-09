import { Button } from "@/components/ui/button";
import { Notice } from "@/components/ui/notice";
import { TextField } from "@/components/ui/text-field";
import type { ProductKind } from "@/modules/catalog/service";

export function ProductForm({
  action,
  error,
  defaults,
  submitLabel,
  productId,
}: {
  action: (formData: FormData) => void | Promise<void>;
  error: string | null;
  defaults: {
    name: string;
    category: string;
    description: string;
    price: string;
    kind: ProductKind;
  };
  submitLabel: string;
  productId?: string;
}) {
  return (
    <form action={action} className="flex flex-col gap-5" noValidate>
      {productId ? (
        <input type="hidden" name="productId" value={productId} />
      ) : null}
      {error ? (
        <Notice tone="error" label="Revisa el producto">
          {error}
        </Notice>
      ) : null}
      <TextField
        label="Nombre"
        name="name"
        required
        defaultValue={defaults.name}
        autoComplete="off"
      />
      <TextField
        label="Categoría"
        name="category"
        required
        defaultValue={defaults.category}
        autoComplete="off"
      />
      <TextField
        label="Descripción"
        name="description"
        defaultValue={defaults.description}
        hint="Opcional."
      />
      <TextField
        label="Precio base"
        name="price"
        inputMode="decimal"
        required
        defaultValue={defaults.price}
        hint="En pesos. Cada sucursal puede usar otro precio."
      />
      <label className="flex flex-col gap-2 text-base font-semibold text-foreground">
        Tipo
        <select
          name="kind"
          defaultValue={defaults.kind}
          className="h-12 rounded-md border border-border bg-surface px-4 font-normal"
        >
          <option value="item">Artículo</option>
          <option value="bundle">Paquete</option>
        </select>
      </label>
      <Button type="submit">{submitLabel}</Button>
    </form>
  );
}
