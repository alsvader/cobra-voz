import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuLinkQr } from "./menu-link-qr";

describe("enlace del menú", () => {
  afterEach(() => vi.restoreAllMocks());

  it("confirma la copia del enlace real", async () => {
    const user = userEvent.setup();
    const write = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();
    render(<MenuLinkQr url="https://example.com/m/negocio" />);
    await user.click(screen.getByRole("button", { name: "Copiar enlace" }));
    expect(write).toHaveBeenCalledWith("https://example.com/m/negocio");
    expect(
      screen.getByRole("button", { name: "Enlace copiado" }),
    ).toBeVisible();
  });

  it("explica cómo copiarlo cuando el portapapeles falla", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(
      new Error("denied"),
    );
    render(<MenuLinkQr url="https://example.com/m/negocio" />);
    await user.click(screen.getByRole("button", { name: "Copiar enlace" }));
    expect(screen.getByRole("status")).toHaveTextContent(
      "copiarlo manualmente",
    );
  });
});
