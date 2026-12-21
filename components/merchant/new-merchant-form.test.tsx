import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  FocusedFormFrame,
  FocusedFormSkeleton,
} from "@/components/merchant/focused-form-frame";
import { NewMerchantForm } from "@/components/merchant/new-merchant-form";
import { MERCHANT_NAME_MESSAGE } from "@/modules/merchant/name";

const createMerchantAction = vi.fn();
vi.mock("@/app/(aplicacion)/negocios/actions", () => ({
  createMerchantAction: (...args: unknown[]) => createMerchantAction(...args),
}));

beforeEach(() => {
  createMerchantAction.mockReset();
});

const context = {
  merchantName: "Comercio de prueba",
  branchName: "Principal",
  desde: "",
};

describe("FocusedFormFrame", () => {
  it("muestra volver, logo, título, contexto y contenido en una columna", () => {
    render(
      <FocusedFormFrame
        current="negocios"
        context={context}
        backHref="/negocios"
        backLabel="Volver a tus negocios"
        title="Agregar negocio"
      >
        <p>Contenido del formulario</p>
      </FocusedFormFrame>,
    );

    expect(
      screen
        .getAllByRole("link", { name: "Volver a tus negocios" })
        .some((link) => link.getAttribute("href") === "/negocios"),
    ).toBe(true);
    expect(
      screen.getAllByRole("img", { name: "CobraVoz" }).length,
    ).toBeGreaterThan(0);
    expect(
      screen.getAllByRole("heading", { name: "Agregar negocio" }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Contenido del formulario")).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link", { name: /Comercio de prueba/ })
        .some((link) => link.getAttribute("href") === "/negocios"),
    ).toBe(true);
    expect(
      screen
        .getAllByRole("link", { name: /Principal/ })
        .some((link) => link.getAttribute("href") === "/sucursales"),
    ).toBe(true);
  });

  it("marca Negocios en el rail/sidebar y nunca Inicio", () => {
    render(
      <FocusedFormFrame
        current="negocios"
        context={context}
        backHref="/negocios"
        backLabel="Volver a tus negocios"
        title="Agregar negocio"
      >
        <p>Contenido</p>
      </FocusedFormFrame>,
    );

    const negocios = screen.getAllByRole("link", { name: "Negocios" });
    expect(
      negocios.some((link) => link.getAttribute("aria-current") === "page"),
    ).toBe(true);
    expect(
      screen
        .getAllByRole("link", { name: "Inicio" })
        .every((link) => link.getAttribute("aria-current") === null),
    ).toBe(true);
    expect(
      screen
        .getAllByRole("button", { name: "Más" })
        .some((button) => button.getAttribute("aria-current") === "page"),
    ).toBe(true);
  });

  it("el esqueleto no anuncia contenido falso", () => {
    const { container } = render(<FocusedFormSkeleton current="negocios" />);
    expect(container.querySelector("[aria-hidden='true']")).toBeInTheDocument();
  });
});

describe("NewMerchantForm", () => {
  it("muestra label persistente, placeholder y CTA", () => {
    render(<NewMerchantForm defaultName="" error={null} desde="" />);

    const field = screen.getByRole("textbox", { name: "Nombre del negocio" });
    expect(field).toHaveAttribute("placeholder", "Ej. Café Central");
    expect(field).toHaveAttribute("autocomplete", "organization");
    expect(screen.getByText("Nombre del negocio")).toHaveClass("font-bold");
    const button = screen.getByRole("button", { name: "Crear negocio" });
    expect(button).toBeInTheDocument();
    expect(button).toHaveClass("text-lg", "font-bold");
    expect(button).toBeDisabled();
  });

  it("deshabilita Crear negocio mientras el nombre está vacío", async () => {
    const user = userEvent.setup();
    render(<NewMerchantForm defaultName="" error={null} desde="" />);

    const field = screen.getByRole("textbox", { name: "Nombre del negocio" });
    const button = screen.getByRole("button", { name: "Crear negocio" });
    expect(button).toBeDisabled();

    await user.type(field, "   ");
    expect(button).toBeDisabled();

    await user.type(field, "Café");
    expect(button).toBeEnabled();

    await user.clear(field);
    expect(button).toBeDisabled();
  });

  it("mantiene habilitado Crear negocio si el nombre viene precargado", () => {
    render(
      <NewMerchantForm defaultName="G09 Alta Base" error={null} desde="" />,
    );
    expect(screen.getByRole("button", { name: "Crear negocio" })).toBeEnabled();
  });

  it("valida el nombre en cliente, enfoca el campo y no envía la acción", async () => {
    const user = userEvent.setup();
    render(
      <NewMerchantForm defaultName="" error={null} desde="/configuracion" />,
    );

    const field = screen.getByRole("textbox", { name: "Nombre del negocio" });
    await user.type(field, "A");
    await user.click(screen.getByRole("button", { name: "Crear negocio" }));

    expect(screen.getByText(MERCHANT_NAME_MESSAGE)).toBeInTheDocument();
    expect(field).toHaveFocus();
    expect(createMerchantAction).not.toHaveBeenCalled();
  });

  it("muestra el error del servidor y conserva el nombre escrito", () => {
    render(
      <NewMerchantForm
        defaultName="G09 Alta Base"
        error="Ya tienes un negocio con ese nombre."
        desde="/negocios"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No se creó el negocio",
    );
    expect(
      screen.getByText("Ya tienes un negocio con ese nombre."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Nombre del negocio" }),
    ).toHaveValue("G09 Alta Base");
  });

  it("deshabilita el envío mientras la acción está en curso", async () => {
    const user = userEvent.setup();
    let resolveAction: () => void = () => undefined;
    createMerchantAction.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = resolve;
        }),
    );
    render(<NewMerchantForm defaultName="" error={null} desde="" />);

    await user.type(
      screen.getByRole("textbox", { name: "Nombre del negocio" }),
      "Nuevo negocio",
    );
    const button = screen.getByRole("button", { name: "Crear negocio" });
    await user.click(button);

    await waitFor(() => expect(button).toBeDisabled());
    expect(button).toHaveAttribute("aria-busy", "true");
    resolveAction();
    await waitFor(() => expect(button).not.toBeDisabled());
  });

  it("envía la acción real con el nombre y conserva desde", async () => {
    const user = userEvent.setup();
    createMerchantAction.mockResolvedValue(undefined);
    render(<NewMerchantForm defaultName="" error={null} desde="/negocios" />);

    await user.type(
      screen.getByRole("textbox", { name: "Nombre del negocio" }),
      "  Nuevo negocio  ",
    );
    await user.click(screen.getByRole("button", { name: "Crear negocio" }));

    await waitFor(() => expect(createMerchantAction).toHaveBeenCalledOnce());
    const data = createMerchantAction.mock.calls[0]?.[0] as FormData;
    expect(data.get("name")).toBe("  Nuevo negocio  ");
    expect(data.get("desde")).toBe("/negocios");
  });
});
