import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { branchErrorMessage } from "@/components/merchant/branch-form-messages";
import { FocusedFormSkeleton } from "@/components/merchant/focused-form-frame";
import { NewBranchForm } from "@/components/merchant/new-branch-form";
import {
  BRANCH_NAME_MESSAGE,
  BRANCH_NAME_TAKEN_MESSAGE,
} from "@/modules/branches/service";

const createBranchAction = vi.fn();
vi.mock("@/app/(aplicacion)/sucursales/actions", () => ({
  createBranchAction: (...args: unknown[]) => createBranchAction(...args),
}));

beforeEach(() => {
  createBranchAction.mockReset();
});

describe("branchErrorMessage", () => {
  it("usa el mensaje de sucursal para nombre inválido y duplicado", () => {
    expect(branchErrorMessage("invalid_name")).toBe(BRANCH_NAME_MESSAGE);
    expect(branchErrorMessage("name_taken")).toBe(BRANCH_NAME_TAKEN_MESSAGE);
    expect(branchErrorMessage(undefined)).toBeNull();
  });
});

describe("FocusedFormSkeleton de sucursal", () => {
  it("incluye la tarjeta esqueletal del negocio padre", () => {
    const { container } = render(
      <FocusedFormSkeleton current="sucursales" withContextCard />,
    );
    expect(container.querySelector("[aria-hidden='true']")).toBeInTheDocument();
    expect(
      container.querySelector("[aria-hidden='true'] .rounded-md.border"),
    ).toBeInTheDocument();
  });
});

describe("NewBranchForm", () => {
  it("muestra el negocio padre de solo lectura, label, placeholder y CTA", () => {
    render(
      <NewBranchForm
        defaultName=""
        error={null}
        desde=""
        merchantName="G09 Alfa"
      />,
    );

    expect(screen.getByText(/G09 Alfa/)).toBeInTheDocument();
    expect(screen.getAllByRole("textbox")).toHaveLength(1);
    const field = screen.getByRole("textbox", {
      name: "Nombre de la sucursal",
    });
    expect(field).toHaveAttribute("placeholder", "Ej. Sucursal Norte");
    expect(field).toHaveAttribute("autocomplete", "organization");
    expect(screen.getByText("Nombre de la sucursal")).toHaveClass("font-bold");
    const button = screen.getByRole("button", { name: "Crear sucursal" });
    expect(button).toHaveClass("text-lg", "font-bold");
    expect(button).toBeDisabled();
  });

  it("deshabilita Crear sucursal mientras el nombre está vacío", async () => {
    const user = userEvent.setup();
    render(
      <NewBranchForm
        defaultName=""
        error={null}
        desde=""
        merchantName="G09 Alfa"
      />,
    );

    const field = screen.getByRole("textbox", {
      name: "Nombre de la sucursal",
    });
    const button = screen.getByRole("button", { name: "Crear sucursal" });
    expect(button).toBeDisabled();

    await user.type(field, "   ");
    expect(button).toBeDisabled();

    await user.type(field, "Norte");
    expect(button).toBeEnabled();

    await user.clear(field);
    expect(button).toBeDisabled();
  });

  it("mantiene habilitado Crear sucursal si el nombre viene precargado", () => {
    render(
      <NewBranchForm
        defaultName="Norte"
        error={null}
        desde=""
        merchantName="G09 Alfa"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Crear sucursal" }),
    ).toBeEnabled();
  });

  it("valida el nombre en cliente con el mensaje de sucursal y enfoca el campo", async () => {
    const user = userEvent.setup();
    render(
      <NewBranchForm
        defaultName=""
        error={null}
        desde="/configuracion"
        merchantName="G09 Alfa"
      />,
    );

    const field = screen.getByRole("textbox", {
      name: "Nombre de la sucursal",
    });
    await user.type(field, "A");
    await user.click(screen.getByRole("button", { name: "Crear sucursal" }));

    expect(screen.getByText(BRANCH_NAME_MESSAGE)).toBeInTheDocument();
    expect(field).toHaveFocus();
    expect(createBranchAction).not.toHaveBeenCalled();
  });

  it("muestra el error del servidor y conserva el nombre escrito", () => {
    render(
      <NewBranchForm
        defaultName="Principal"
        error={BRANCH_NAME_TAKEN_MESSAGE}
        desde="/sucursales"
        merchantName="G09 Alfa"
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "No se creó la sucursal",
    );
    expect(screen.getByText(BRANCH_NAME_TAKEN_MESSAGE)).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Nombre de la sucursal" }),
    ).toHaveValue("Principal");
  });

  it("deshabilita el envío mientras la acción está en curso", async () => {
    const user = userEvent.setup();
    let resolveAction: () => void = () => undefined;
    createBranchAction.mockImplementation(
      () =>
        new Promise<void>((resolve) => {
          resolveAction = resolve;
        }),
    );
    render(
      <NewBranchForm
        defaultName=""
        error={null}
        desde=""
        merchantName="G09 Alfa"
      />,
    );

    await user.type(
      screen.getByRole("textbox", { name: "Nombre de la sucursal" }),
      "Norte",
    );
    const button = screen.getByRole("button", { name: "Crear sucursal" });
    await user.click(button);

    await waitFor(() => expect(button).toBeDisabled());
    expect(button).toHaveAttribute("aria-busy", "true");
    resolveAction();
    await waitFor(() => expect(button).not.toBeDisabled());
  });

  it("envía la acción real con el nombre y conserva desde", async () => {
    const user = userEvent.setup();
    createBranchAction.mockResolvedValue(undefined);
    render(
      <NewBranchForm
        defaultName=""
        error={null}
        desde="/sucursales"
        merchantName="G09 Alfa"
      />,
    );

    await user.type(
      screen.getByRole("textbox", { name: "Nombre de la sucursal" }),
      "Norte",
    );
    await user.click(screen.getByRole("button", { name: "Crear sucursal" }));

    await waitFor(() => expect(createBranchAction).toHaveBeenCalledOnce());
    const data = createBranchAction.mock.calls[0]?.[0] as FormData;
    expect(data.get("name")).toBe("Norte");
    expect(data.get("desde")).toBe("/sucursales");
  });
});
