import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ProductPhotoForm } from "./product-photo-form";

describe("foto del producto", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("habilita guardar solo para una imagen válida dentro del límite", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { container } = render(
      <ProductPhotoForm productId="p" action={vi.fn()} />,
    );
    const input = container.querySelector(
      'input[type="file"]',
    ) as HTMLInputElement;
    const save = screen.getByRole("button", { name: "Guardar foto" });
    expect(save).toBeDisabled();
    await user.upload(
      input,
      new File(["no es imagen"], "foto.png", { type: "image/png" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "JPG, PNG o WebP válida",
    );
    expect(save).toBeDisabled();
    await user.upload(
      input,
      new File([new Uint8Array(4_000_001)], "grande.png", {
        type: "image/png",
      }),
    );
    expect(screen.getByRole("alert")).toHaveTextContent("hasta 4 MB");
    expect(save).toBeDisabled();
    const decode = vi
      .fn()
      .mockRejectedValueOnce(new Error("imagen corrupta"))
      .mockResolvedValue({ width: 1, height: 1, close: vi.fn() });
    vi.stubGlobal("createImageBitmap", decode);
    await user.upload(
      input,
      new File(
        [new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])],
        "corrupta.png",
        { type: "image/png" },
      ),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos abrir la imagen",
    );
    expect(save).toBeDisabled();
    await user.upload(
      input,
      new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d])], "foto.png", {
        type: "image/png",
      }),
    );
    expect(await screen.findByText("foto.png")).toBeInTheDocument();
    expect(save).toBeEnabled();
  });
});
