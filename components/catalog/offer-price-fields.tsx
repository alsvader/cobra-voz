"use client";

import { useState } from "react";
import { TextField } from "@/components/ui/text-field";
import { centsToInputValue } from "@/modules/charges/amount";

export function OfferPriceFields({
  priceCentsOverride,
}: {
  priceCentsOverride: number | null;
}) {
  const [useBase, setUseBase] = useState(priceCentsOverride == null);
  return (
    <>
      <label className="flex min-h-11 items-center gap-3 text-base font-semibold">
        <input
          type="checkbox"
          name="useBasePrice"
          className="size-5 shrink-0 accent-primary"
          checked={useBase}
          onChange={(event) => setUseBase(event.target.checked)}
        />
        Usar el precio de venta
      </label>
      <TextField
        label="Precio de esta sucursal"
        labelClassName="font-bold"
        name="price"
        inputMode="decimal"
        defaultValue={
          priceCentsOverride == null
            ? ""
            : centsToInputValue(priceCentsOverride)
        }
        disabled={useBase}
        hint="Solo si no usas el precio de venta."
      />
    </>
  );
}
