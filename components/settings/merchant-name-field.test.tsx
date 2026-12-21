import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MerchantNameField } from "@/components/settings/merchant-name-field";
import { MERCHANT_NAME_MESSAGE } from "@/modules/merchant/name";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe("MerchantNameField", () => {
  afterEach(() => {
    refresh.mockReset();
    vi.unstubAllGlobals();
  });

  it("en reposo muestra el nombre en dd y Editar como botón outline con lápiz", () => {
    render(<MerchantNameField name="Comercio de prueba" />);

    const name = screen.getByText("Comercio de prueba");
    expect(name.tagName).toBe("DD");
    const edit = screen.getByRole("button", { name: "Editar" });
    expect(edit).toHaveClass("border-teal-600");
    expect(edit.querySelector("svg")).toBeInTheDocument();
  });

  it("empieza en solo lectura y Editar abre el nombre actual", async () => {
    const user = userEvent.setup();
    render(<MerchantNameField name="Comercio de prueba" />);

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Comercio de prueba")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Editar" }));

    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Comercio de prueba",
    );
  });

  it("Cancelar descarta lo escrito y vuelve al texto", async () => {
    const user = userEvent.setup();
    render(<MerchantNameField name="Comercio de prueba" />);

    await user.click(screen.getByRole("button", { name: "Editar" }));
    const field = screen.getByRole("textbox", { name: "Nombre" });
    await user.clear(field);
    await user.type(field, "Otro nombre");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Comercio de prueba")).toBeInTheDocument();
    expect(screen.queryByText("Otro nombre")).not.toBeInTheDocument();
  });

  it("no llama a la red si el nombre no cumple la regla", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(<MerchantNameField name="Comercio de prueba" />);

    await user.click(screen.getByRole("button", { name: "Editar" }));
    const field = screen.getByRole("textbox", { name: "Nombre" });
    await user.clear(field);
    await user.type(field, "A");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getByText(MERCHANT_NAME_MESSAGE)).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nombre" })).toBeInTheDocument();
  });

  it("cierra el formulario cuando el nombre se guardó", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        name: "Café del centro",
        receivingAccountLabel: null,
        timezone: "America/Mexico_City",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    render(<MerchantNameField name="Comercio de prueba" />);

    await user.click(screen.getByRole("button", { name: "Editar" }));
    const field = screen.getByRole("textbox", { name: "Nombre" });
    await user.clear(field);
    await user.type(field, "  Café del centro  ");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(fetchMock).toHaveBeenCalledWith("/api/merchant", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Café del centro" }),
    });
    expect(refresh).toHaveBeenCalledOnce();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByText("Café del centro")).toBeInTheDocument();
  });

  it("deja el formulario abierto si no se pudo guardar", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    render(<MerchantNameField name="Comercio de prueba" />);

    await user.click(screen.getByRole("button", { name: "Editar" }));
    const field = screen.getByRole("textbox", { name: "Nombre" });
    await user.clear(field);
    await user.type(field, "Café del centro");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      screen.getByText(/no pudimos guardar el nombre/i),
    ).toBeInTheDocument();
    expect(screen.getByRole("textbox", { name: "Nombre" })).toHaveValue(
      "Café del centro",
    );
    expect(refresh).not.toHaveBeenCalled();
  });
});
