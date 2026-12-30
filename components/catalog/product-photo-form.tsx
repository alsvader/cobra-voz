"use client";

import { useRef, useState } from "react";
import { Download, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  PRODUCT_PHOTO_MAX_BYTES,
  sniffImageType,
} from "@/modules/catalog/photo";

function readHeader(file: File): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(new Uint8Array(reader.result as ArrayBuffer));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file.slice(0, 12));
  });
}

async function canDecodeImage(file: File): Promise<boolean> {
  if (typeof createImageBitmap === "function") {
    const bitmap = await createImageBitmap(file);
    const valid = bitmap.width > 0 && bitmap.height > 0;
    bitmap.close();
    return valid;
  }
  const url = URL.createObjectURL(file);
  try {
    return await new Promise<boolean>((resolve) => {
      const image = new Image();
      image.onload = () =>
        resolve(image.naturalWidth > 0 && image.naturalHeight > 0);
      image.onerror = () => resolve(false);
      image.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ProductPhotoForm({
  productId,
  action,
}: {
  productId: string;
  action: (formData: FormData) => void | Promise<void>;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const selectionId = useRef(0);

  async function selectPhoto(file: File | undefined) {
    const selection = ++selectionId.current;
    setFileName(null);
    setError(null);
    if (!file) return;
    if (file.size === 0 || file.size > PRODUCT_PHOTO_MAX_BYTES) {
      setError("Elige una imagen de hasta 4 MB que no esté vacía.");
      return;
    }
    try {
      const type = sniffImageType(await readHeader(file));
      if (selection !== selectionId.current) return;
      if (!type) {
        setError("Elige una imagen JPG, PNG o WebP válida.");
        return;
      }
      const valid = await canDecodeImage(file);
      if (selection !== selectionId.current) return;
      if (!valid) {
        setError("No pudimos abrir la imagen. Elige un archivo válido.");
        return;
      }
      setFileName(file.name);
    } catch {
      if (selection === selectionId.current)
        setError("No pudimos abrir la imagen. Elige un archivo válido.");
    }
  }

  return (
    <form action={action} data-unsaved-product className="flex flex-col gap-3">
      <input type="hidden" name="productId" value={productId} />
      <input
        ref={inputRef}
        type="file"
        name="photo"
        aria-label="Archivo de foto del producto"
        tabIndex={-1}
        accept="image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"
        className="sr-only"
        onChange={(event) => void selectPhoto(event.target.files?.[0])}
      />
      <Button
        type="button"
        variant="outline"
        size="md"
        className="border-primary text-base font-bold text-foreground"
        onClick={() => inputRef.current?.click()}
      >
        <ImagePlus aria-hidden="true" className="text-primary" /> Elegir foto
      </Button>
      <p className="text-sm text-muted-foreground">
        {fileName ?? "Ningún archivo elegido. JPG, PNG o WebP, hasta 4 MB."}
      </p>
      {error ? (
        <p role="alert" className="text-sm font-semibold text-status-error">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        variant="outline"
        size="md"
        className="border-primary text-base font-bold text-primary disabled:border-border disabled:bg-muted disabled:text-muted-foreground"
        disabled={fileName == null}
      >
        <Download aria-hidden="true" /> Guardar foto
      </Button>
    </form>
  );
}
