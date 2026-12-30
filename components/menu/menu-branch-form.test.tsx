import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuBranchForm, type MenuBranchValues } from "./menu-branch-form";
import { INITIAL_MENU_SAVE_STATE } from "./menu-save-state";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  vi.clearAllMocks();
});

const BRANCH: MenuBranchValues = {
  id: "centro",
  address: "Calle 1",
  whatsappPhone: null,
  published: true,
  ordersPaused: false,
  disabled: false,
  menuDeliveryEnabled: true,
  menuCodiEnabled: false,
  menuCashEnabled: false,
  menuTransferEnabled: true,
  menuTransferInstructions: "CLABE 0123",
  menuReservationMinutes: 2880,
};

function renderBranch(
  action: (
    previous: typeof INITIAL_MENU_SAVE_STATE,
    formData: FormData,
  ) => Promise<typeof INITIAL_MENU_SAVE_STATE>,
  branch: MenuBranchValues = BRANCH,
) {
  return render(
    <MenuBranchForm
      branch={branch}
      labels={{ publish: "Publicar menú digital" }}
      previewHref="/productos/menu/vista?sucursal=centro"
      action={action}
    />,
  );
}

describe("opciones de pedido de una sucursal", () => {
  it("expresa el apartado guardado en su unidad", () => {
    renderBranch(async () => INITIAL_MENU_SAVE_STATE);
    expect(screen.getByLabelText("Tiempo de apartado")).toHaveValue(2);
    expect(screen.getByLabelText("Unidad de tiempo")).toHaveValue("days");
  });

  it("avisa el fallo en el formulario y no en la URL", async () => {
    const user = userEvent.setup();
    const before = window.location.href;
    renderBranch(async () => ({
      error: "invalid_transfer_instructions",
      saved: false,
      revision: 1,
    }));
    await user.click(screen.getByRole("button", { name: "Guardar sucursal" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Escribe las instrucciones de transferencia para ofrecer ese pago.",
    );
    expect(window.location.href).toBe(before);
  });

  it("confirma el guardado de la sucursal", async () => {
    const user = userEvent.setup();
    renderBranch(async () => ({ error: null, saved: true, revision: 1 }));
    await user.click(screen.getByRole("button", { name: "Guardar sucursal" }));
    expect(
      await screen.findByText(
        "Los cambios de la sucursal se guardaron correctamente.",
      ),
    ).toBeInTheDocument();
    expect(refresh).toHaveBeenCalled();
  });

  it("no ofrece guardar ni previsualizar una sucursal deshabilitada", () => {
    renderBranch(async () => INITIAL_MENU_SAVE_STATE, {
      ...BRANCH,
      disabled: true,
    });
    expect(
      screen.getByText("Una sucursal deshabilitada no se publica."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Guardar sucursal" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Vista previa" }),
    ).not.toBeInTheDocument();
  });
});
