import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MenuBusinessForm } from "./menu-business-form";
import { INITIAL_MENU_SAVE_STATE, type MenuSaveState } from "./menu-save-state";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));

afterEach(() => {
  vi.clearAllMocks();
});

const VALUES = {
  whatsappPhone: "5588063606",
  catalogKind: "menu" as const,
  suggestedDepositPercent: 0,
  deliveryFeeCents: 0,
};

describe("configuración del negocio en el menú", () => {
  it("muestra los importes vacíos cuando valen cero", () => {
    render(
      <MenuBusinessForm
        values={VALUES}
        action={async () => INITIAL_MENU_SAVE_STATE}
      />,
    );
    expect(screen.getByLabelText("Anticipo sugerido (%)")).toHaveValue("");
    expect(
      screen.getByLabelText("Costo de entrega a domicilio (MXN)"),
    ).toHaveValue(null);
    expect(screen.getAllByText("(opcional)")).toHaveLength(2);
  });

  it("anuncia el guardado sin tocar la URL", async () => {
    const user = userEvent.setup();
    const before = window.location.href;
    render(
      <MenuBusinessForm
        values={VALUES}
        action={async () => ({
          error: null,
          saved: true,
          revision: 1,
        })}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Guardar negocio" }));
    expect(
      await screen.findByText(
        "Los cambios del negocio se guardaron correctamente.",
      ),
    ).toBeInTheDocument();
    expect(window.location.href).toBe(before);
    expect(refresh).toHaveBeenCalled();
  });

  it("explica qué campo corregir cuando falla", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <MenuBusinessForm
        values={VALUES}
        action={async () => ({
          error: "invalid_deposit_percent",
          saved: false,
          revision: 1,
        })}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Guardar negocio" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(
      "El anticipo sugerido va de 0 a 100. Déjalo vacío si no quieres sugerir uno.",
    );
    expect(container).not.toHaveTextContent(
      "Los cambios del negocio se guardaron correctamente.",
    );
  });

  it("no repite el aviso anterior al corregir y volver a guardar", async () => {
    const user = userEvent.setup();
    let call = 0;
    const states: MenuSaveState[] = [
      { error: "invalid_delivery_fee", saved: false, revision: 1 },
      { error: null, saved: true, revision: 2 },
    ];
    render(
      <MenuBusinessForm values={VALUES} action={async () => states[call++]} />,
    );
    await user.click(screen.getByRole("button", { name: "Guardar negocio" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El costo de entrega debe ser un importe en pesos.",
    );
    await user.click(screen.getByRole("button", { name: "Guardar negocio" }));
    expect(
      await screen.findByText(
        "Los cambios del negocio se guardaron correctamente.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
