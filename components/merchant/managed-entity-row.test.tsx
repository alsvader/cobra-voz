import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ManagedEntityRow } from "@/components/merchant/managed-entity-row";
import {
  MERCHANT_NAME_MESSAGE,
  MERCHANT_NAME_TAKEN_MESSAGE,
} from "@/modules/merchant/name";

type RenameResult = { ok: true; name: string } | { ok: false; error: string };
type EnabledResult =
  { ok: true; switched: boolean } | { ok: false; error: string };

const router = { refresh: vi.fn(), push: vi.fn() };
vi.mock("next/navigation", () => ({ useRouter: () => router }));

function renameResult(result: RenameResult) {
  return vi.fn<(data: FormData) => Promise<RenameResult>>(async () => result);
}
function enabledResult(result: EnabledResult) {
  return vi.fn<(data: FormData) => Promise<EnabledResult>>(async () => result);
}

function renderRow(
  overrides: Partial<React.ComponentProps<typeof ManagedEntityRow>> = {},
) {
  const props: React.ComponentProps<typeof ManagedEntityRow> = {
    id: "merchant-1",
    name: "Café Central",
    isActive: true,
    disabled: false,
    idField: "merchantId",
    desde: "",
    enabledLabel: "Habilitado",
    disabledLabel: "Deshabilitado",
    useLabel: "Usar este negocio",
    nameLabel: "Nombre del negocio",
    invalidNameMessage: MERCHANT_NAME_MESSAGE,
    nameTakenMessage: MERCHANT_NAME_TAKEN_MESSAGE,
    missingMessage: "No encontramos ese negocio.",
    lastEnabledMessage: "Es el único negocio que puedes usar.",
    disableTitle: "Deshabilitar este negocio",
    disableDescription:
      "Deja de usarse para cobrar. Los cobros que ya tiene se quedan. Puedes volver a habilitarlo.",
    disableActiveDescription: "Vas a pasar al negocio habilitado más antiguo.",
    switchAction: vi.fn<(data: FormData) => Promise<void>>(
      async () => undefined,
    ),
    renameAction: renameResult({ ok: true, name: "Café Central" }),
    setEnabledAction: enabledResult({ ok: true, switched: false }),
    ...overrides,
  };
  const view = render(
    <ul>
      <ManagedEntityRow {...props} />
    </ul>,
  );
  return { props, ...view };
}

beforeEach(() => {
  router.refresh.mockReset();
  router.push.mockReset();
});

describe("ManagedEntityRow", () => {
  it("distingue Habilitado de En uso en la entidad activa y no duplica acciones", () => {
    renderRow();

    expect(screen.getByText("Habilitado")).toBeInTheDocument();
    expect(screen.getByText("En uso")).toBeInTheDocument();
    expect(screen.queryByText("Deshabilitado")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Deshabilitar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Más acciones/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Usar este negocio" }),
    ).not.toBeInTheDocument();
  });

  it("ofrece Usar este negocio en una alternativa habilitada y conserva desde", () => {
    renderRow({
      id: "merchant-2",
      name: "La Esquina",
      isActive: false,
      desde: "/mostrador",
    });

    expect(screen.getByText("Habilitado")).toBeInTheDocument();
    expect(screen.queryByText("En uso")).not.toBeInTheDocument();
    const useButton = screen.getByRole("button", { name: "Usar este negocio" });
    expect(useButton).toHaveAttribute("type", "submit");
    const form = useButton.closest("form");
    expect(
      form?.querySelector<HTMLInputElement>('input[name="merchantId"]')?.value,
    ).toBe("merchant-2");
    expect(
      form?.querySelector<HTMLInputElement>('input[name="desde"]')?.value,
    ).toBe("/mostrador");
  });

  it("abre el menú de acciones con teclado y lo cierra con Escape o clic fuera", async () => {
    const user = userEvent.setup();
    renderRow({ name: "La Esquina", isActive: false });

    const trigger = screen.getByRole("button", {
      name: "Más acciones de La Esquina",
    });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    await user.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const menu = screen.getByRole("menu", { name: "Acciones de La Esquina" });
    expect(
      within(menu).getByRole("menuitem", { name: "Editar" }),
    ).toHaveFocus();
    expect(
      within(menu).getByRole("menuitem", { name: "Deshabilitar" }),
    ).toBeInTheDocument();

    await user.keyboard("{ArrowDown}");
    expect(
      within(menu).getByRole("menuitem", { name: "Deshabilitar" }),
    ).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(
      screen.queryByRole("menu", { name: "Acciones de La Esquina" }),
    ).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    fireEvent.pointerDown(document.body);
    expect(
      screen.queryByRole("menu", { name: "Acciones de La Esquina" }),
    ).not.toBeInTheDocument();
  });

  it("en una deshabilitada solo ofrece Reactivar y Editar dentro del menú", async () => {
    const user = userEvent.setup();
    renderRow({
      name: "Panadería del Sur",
      isActive: false,
      disabled: true,
    });

    expect(screen.getByText("Deshabilitado")).toBeInTheDocument();
    expect(screen.queryByText("Habilitado")).not.toBeInTheDocument();
    expect(screen.queryByText("En uso")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Reactivar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Usar este negocio" }),
    ).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Más acciones de Panadería del Sur" }),
    );
    expect(
      screen.getByRole("menuitem", { name: "Editar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("menuitem", { name: "Deshabilitar" }),
    ).not.toBeInTheDocument();
  });

  it("editar inline guarda el nombre y devuelve el foco al disparador", async () => {
    const user = userEvent.setup();
    const renameAction = renameResult({ ok: true, name: "Café del centro" });
    renderRow({ renameAction });

    const edit = screen.getByRole("button", { name: "Editar" });
    await user.click(edit);
    const field = screen.getByRole("textbox", { name: "Nombre del negocio" });
    expect(field).toHaveValue("Café Central");
    await user.clear(field);
    await user.type(field, "Café del centro");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(renameAction).toHaveBeenCalledOnce());
    const data = renameAction.mock.calls[0]?.[0] as FormData;
    expect(data.get("merchantId")).toBe("merchant-1");
    expect(data.get("name")).toBe("Café del centro");
    await waitFor(() =>
      expect(screen.getByText("Café del centro")).toBeInTheDocument(),
    );
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar" })).toHaveFocus();
  });

  it("muestra el error de nombre duplicado y conserva el formulario abierto", async () => {
    const user = userEvent.setup();
    const renameAction = renameResult({ ok: false, error: "name_taken" });
    renderRow({ renameAction });

    await user.click(screen.getByRole("button", { name: "Editar" }));
    const field = screen.getByRole("textbox", { name: "Nombre del negocio" });
    await user.clear(field);
    await user.type(field, "La Esquina");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(
      await screen.findByText(MERCHANT_NAME_TAKEN_MESSAGE),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: "Nombre del negocio" }),
    ).toBeInTheDocument();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("deshabilitar pide confirmación y ejecuta la acción del servidor", async () => {
    const user = userEvent.setup();
    const setEnabledAction = enabledResult({ ok: true, switched: false });
    renderRow({ setEnabledAction });

    await user.click(screen.getByRole("button", { name: "Deshabilitar" }));
    const dialog = screen.getByRole("alertdialog");
    expect(
      within(dialog).getByText("Deshabilitar este negocio"),
    ).toBeInTheDocument();
    expect(dialog).toHaveTextContent(
      "Vas a pasar al negocio habilitado más antiguo.",
    );
    await user.click(
      within(dialog).getByRole("button", { name: "Deshabilitar" }),
    );

    await waitFor(() => expect(setEnabledAction).toHaveBeenCalledOnce());
    const data = setEnabledAction.mock.calls[0]?.[0] as FormData;
    expect(data.get("merchantId")).toBe("merchant-1");
    expect(data.get("enabled")).toBe("false");
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
  });

  it("si el servidor cambia la selección al deshabilitar, refleja su decisión", async () => {
    const user = userEvent.setup();
    const setEnabledAction = enabledResult({ ok: true, switched: true });
    renderRow({ setEnabledAction });

    await user.click(screen.getByRole("button", { name: "Deshabilitar" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Deshabilitar",
      }),
    );

    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/inicio"));
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("protege la última entidad habilitada con el mensaje del servidor", async () => {
    const user = userEvent.setup();
    const setEnabledAction = enabledResult({
      ok: false,
      error: "last_enabled",
    });
    renderRow({ setEnabledAction });

    await user.click(screen.getByRole("button", { name: "Deshabilitar" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Deshabilitar",
      }),
    );

    expect(
      await screen.findByText("Es el único negocio que puedes usar."),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("alertdialog", { hidden: false }),
    ).not.toBeInTheDocument();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it("reactivar envía enabled=true sin confirmación", async () => {
    const user = userEvent.setup();
    const setEnabledAction = enabledResult({ ok: true, switched: false });
    renderRow({
      name: "Negocio QA",
      isActive: false,
      disabled: true,
      setEnabledAction,
    });

    await user.click(screen.getByRole("button", { name: "Reactivar" }));

    await waitFor(() => expect(setEnabledAction).toHaveBeenCalledOnce());
    const data = setEnabledAction.mock.calls[0]?.[0] as FormData;
    expect(data.get("merchantId")).toBe("merchant-1");
    expect(data.get("enabled")).toBe("true");
    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it("en modo adaptativo mantiene las mismas acciones y el menú accesible", async () => {
    const user = userEvent.setup();
    renderRow({ name: "La Esquina", isActive: false, adaptive: true });

    expect(
      screen.getByRole("button", { name: "Usar este negocio" }),
    ).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Más acciones de La Esquina" }),
    );
    expect(
      screen.getByRole("menuitem", { name: "Editar" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("menuitem", { name: "Deshabilitar" }),
    ).toBeInTheDocument();
  });

  it("muestra las etiquetas de sucursal con género femenino", () => {
    renderRow({
      name: "Principal",
      isActive: true,
      enabledLabel: "Habilitada",
      disabledLabel: "Deshabilitada",
      useLabel: "Usar esta sucursal",
      nameLabel: "Nombre de la sucursal",
    });

    expect(screen.getByText("Habilitada")).toBeInTheDocument();
    expect(screen.getByText("En uso")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Editar" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Deshabilitar" }),
    ).toBeInTheDocument();
  });

  it("en modo adaptativo ofrece las acciones de escritorio inline", async () => {
    const user = userEvent.setup();
    const setEnabledAction = enabledResult({ ok: true, switched: false });
    renderRow({
      name: "La Esquina",
      isActive: false,
      adaptive: true,
      setEnabledAction,
    });

    await user.click(screen.getByRole("button", { name: "Editar" }));
    expect(
      screen.getByRole("textbox", { name: "Nombre del negocio" }),
    ).toHaveValue("La Esquina");
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.getByRole("button", { name: "Editar" })).toHaveFocus();

    await user.click(screen.getByRole("button", { name: "Deshabilitar" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Deshabilitar",
      }),
    );
    await waitFor(() => expect(setEnabledAction).toHaveBeenCalledOnce());
  });

  it("desde el menú, Editar abre el formulario y Cancelar devuelve el foco al menú", async () => {
    const user = userEvent.setup();
    renderRow({ name: "La Esquina", isActive: false });

    const trigger = screen.getByRole("button", {
      name: "Más acciones de La Esquina",
    });
    await user.click(trigger);
    await user.click(screen.getByRole("menuitem", { name: "Editar" }));
    expect(
      screen.getByRole("textbox", { name: "Nombre del negocio" }),
    ).toHaveValue("La Esquina");

    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Más acciones de La Esquina" }),
    ).toHaveFocus();
  });
});
