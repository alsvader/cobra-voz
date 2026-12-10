"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";

export function ProductPhotoForm({
  productId,
  action,
}: {
  productId: string;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      <input
        ref={inputRef}
        type="file"
        name="photo"
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="sr-only"
        onChange={(event) =>
          setFileName(event.target.files?.[0]?.name ?? null)
        }
      />
      <Button
        type="button"
        variant="outline"
        size="md"
        onClick={() => inputRef.current?.click()}
      >
        Elegir foto
      </Button>
      <p className="text-sm text-muted-foreground">
        {fileName ?? "Ningún archivo elegido. JPG, PNG o WebP, hasta 4 MB."}
      </p>
      <Button type="submit" size="md" disabled={fileName == null}>
        Guardar foto
      </Button>
    </form>
  );
}
