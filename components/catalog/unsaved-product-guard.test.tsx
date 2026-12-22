import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UnsavedProductGuard } from "./unsaved-product-guard";

describe("protección de la ficha", () => {
  afterEach(() => vi.restoreAllMocks());

  it("advierte antes de salir o guardar otra sección y deja cancelar", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(
      <div data-product-detail>
        <UnsavedProductGuard />
        <a href="https://example.org/productos">Productos</a>
        <form data-unsaved-product>
          <label>
            Nombre
            <input name="name" defaultValue="Taco" />
          </label>
        </form>
        <form data-unsaved-product>
          <label>
            Oferta
            <input name="price" defaultValue="20" />
          </label>
          <button type="submit">Guardar oferta</button>
        </form>
      </div>,
    );
    const initial = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(initial);
    expect(initial.defaultPrevented).toBe(false);
    await user.clear(screen.getByRole("textbox", { name: "Nombre" }));
    await user.type(screen.getByRole("textbox", { name: "Nombre" }), "Cambio");
    const unload = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(unload);
    expect(unload.defaultPrevented).toBe(true);
    expect(
      fireEvent.click(screen.getByRole("link", { name: "Productos" })),
    ).toBe(false);
    expect(confirm).toHaveBeenCalledWith(
      expect.stringContaining("cambios sin guardar"),
    );
    expect(
      fireEvent.submit(
        screen.getByRole("button", { name: "Guardar oferta" }).closest("form")!,
      ),
    ).toBe(false);
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Cambio",
    );
  });
});
