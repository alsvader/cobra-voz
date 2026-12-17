import { describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AmountConfirmation } from "@/components/charge/amount-confirmation";
import { AmountDisplay } from "@/components/charge/amount-display";
import { VoiceCaptureButton } from "@/components/charge/voice-capture-button";

function setup(
  props: Partial<React.ComponentProps<typeof AmountConfirmation>> = {},
) {
  const onConfirm = vi.fn(async () => ({ status: "accepted" as const }));
  const onCancel = vi.fn();
  const user = userEvent.setup();
  render(
    <AmountConfirmation
      initialCents={null}
      onConfirm={onConfirm}
      onCancel={onCancel}
      {...props}
    />,
  );
  return { onConfirm, onCancel, user };
}

const confirmButton = () =>
  screen.getByRole("button", {
    name: /confirmar cobro|enviando aviso|creando enlace|generando código/i,
  });

describe("AmountDisplay", () => {
  it("muestra el importe con símbolo, miles y dos decimales", () => {
    render(<AmountDisplay cents={150025} label="Importe a cobrar" />);
    expect(screen.getByText("$1,500.25")).toBeInTheDocument();
    expect(screen.getByText("1,500 pesos con 25 centavos")).toBeInTheDocument();
  });

  it("sin importe válido muestra un guion, nunca $0.00", () => {
    render(<AmountDisplay cents={null} label="Importe a cobrar" />);
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
    expect(screen.getByText("Sin importe")).toBeInTheDocument();
  });

  it("muestra la transcripción solo cuando existe", () => {
    const { rerender } = render(
      <AmountDisplay cents={15000} label="Importe a cobrar" />,
    );
    expect(screen.queryByText(/Escuchamos/)).not.toBeInTheDocument();

    rerender(
      <AmountDisplay
        cents={15000}
        label="Importe a cobrar"
        transcript="ciento cincuenta pesos"
      />,
    );
    expect(screen.getByText(/ciento cincuenta pesos/)).toBeInTheDocument();
  });
});

describe("VoiceCaptureButton", () => {
  it("inactivo: etiqueta «Hablar para cobrar» y botón habilitado", () => {
    render(<VoiceCaptureButton state="idle" />);
    expect(
      screen.getByRole("button", { name: "Hablar para cobrar" }),
    ).toBeEnabled();
  });

  it("escuchando: lo indica con texto y aria-pressed", () => {
    render(<VoiceCaptureButton state="listening" />);
    const button = screen.getByRole("button", { name: "Escuchando…" });
    expect(button).toHaveAttribute("aria-pressed", "true");
  });

  it("procesando: texto de progreso y sin segunda grabación", () => {
    render(<VoiceCaptureButton state="processing" />);
    const button = screen.getByRole("button", {
      name: "Reconociendo importe…",
    });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-busy", "true");
  });

  it("no disponible: inhabilitado", () => {
    render(<VoiceCaptureButton state="unavailable" />);
    expect(
      screen.getByRole("button", { name: "Hablar para cobrar" }),
    ).toBeDisabled();
  });
});

describe("AmountConfirmation — captura manual desde cero", () => {
  it("abre con el campo enfocado y el CTA deshabilitado", () => {
    setup();
    expect(screen.getByLabelText(/Importe a cobrar \(MXN\)/)).toHaveFocus();
    expect(confirmButton()).toBeDisabled();
    expect(screen.getByLabelText(/Importe a cobrar \(MXN\)/)).toHaveValue("");
    expect(screen.queryByText("$0.00")).not.toBeInTheDocument();
  });

  it("la cifra se edita dentro de la card de Importe comercial, sin campo aparte", () => {
    setup();
    const card = screen.getByText("Importe comercial").parentElement!;
    expect(card).toContainElement(
      screen.getByLabelText(/Importe a cobrar \(MXN\)/),
    );
    expect(screen.getAllByRole("textbox")).toHaveLength(3);
  });

  it("la cifra grande se actualiza al escribir y NO confirma por sí sola", async () => {
    const { onConfirm, user } = setup();
    await user.type(screen.getByLabelText(/Importe a cobrar \(MXN\)/), "150.5");

    expect(screen.getAllByText("$150.50").length).toBeGreaterThan(0);
    expect(confirmButton()).toBeEnabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("confirma con centavos exactos solo al pulsar «Confirmar cobro»", async () => {
    const { onConfirm, user } = setup();
    await user.type(screen.getByLabelText(/Importe a cobrar \(MXN\)/), "0.29");
    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(onConfirm).toHaveBeenCalledWith({
      cents: 29,
      method: "qr",
      phoneNumber: null,
      concept: null,
      numRef: null,
    });
  });

  it("Enter en el campo equivale al CTA explícito", async () => {
    const { onConfirm, user } = setup();
    await user.type(
      screen.getByLabelText(/Importe a cobrar \(MXN\)/),
      "80{Enter}",
    );
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 8000,
      method: "qr",
      phoneNumber: null,
      concept: null,
      numRef: null,
    });
  });

  it.each([
    ["10.123", /máximo dos decimales/i],
    ["0", /mayor que \$0\.00/i],
    ["abc", /solo números/i],
    ["150,50", /usa punto/i],
    ["9999999", /demasiado alto/i],
  ])("«%s» muestra el error y bloquea el CTA", async (typed, message) => {
    const { onConfirm, user } = setup();
    await user.type(screen.getByLabelText(/Importe a cobrar \(MXN\)/), typed);

    expect(screen.getByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText(/Importe a cobrar \(MXN\)/)).toHaveAttribute(
      "aria-invalid",
      "true",
    );
    expect(confirmButton()).toBeDisabled();
    await user.keyboard("{Enter}");
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("no muestra error por campo vacío (evita desplazar los botones al tocar Cancelar)", async () => {
    const { onCancel, user } = setup();
    await user.click(screen.getByLabelText(/Importe a cobrar \(MXN\)/));
    await user.tab();

    expect(screen.queryByText(/Escribe el importe/)).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("Cancelar vuelve sin confirmar nada", async () => {
    const { onConfirm, onCancel, user } = setup();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});

describe("AmountConfirmation — importe precargado", () => {
  it("muestra el importe y exige confirmar (no se confirma solo)", () => {
    const { onConfirm } = setup({ initialCents: 15050 });
    expect(screen.getAllByText("$150.50").length).toBeGreaterThan(0);
    expect(
      screen.queryByLabelText(/Importe a cobrar \(MXN\)/),
    ).not.toBeInTheDocument();
    expect(confirmButton()).toBeEnabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("muestra la transcripción cuando viene de voz", () => {
    setup({ initialCents: 15000, transcript: "ciento cincuenta pesos" });
    expect(screen.getByText(/ciento cincuenta pesos/)).toBeInTheDocument();
  });

  it("al volver sin importe en la URL, no conserva el cobro anterior", () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    const { rerender } = render(
      <AmountConfirmation
        initialCents={1302}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );
    expect(screen.getAllByText("$13.02").length).toBeGreaterThan(0);

    rerender(
      <AmountConfirmation
        initialCents={null}
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    expect(screen.queryByText("$13.02")).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Importe a cobrar \(MXN\)/)).toHaveValue("");
    expect(
      screen.getByRole("button", { name: "Confirmar cobro" }),
    ).toBeDisabled();
  });

  it("«Corregir importe» edita sobre la cifra y precarga el valor", async () => {
    const { user } = setup({ initialCents: 15000 });
    expect(
      screen.queryByLabelText(/Importe a cobrar \(MXN\)/),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Corregir importe" }));
    const field = screen.getByLabelText(/Importe a cobrar \(MXN\)/);
    expect(field).toHaveValue("150.00");
    expect(field).toHaveFocus();
    expect(
      screen.getByText("Importe comercial").parentElement,
    ).toContainElement(field);
  });

  it("«Corregir importe» abre el campo con el valor actual y pide confirmar de nuevo", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    await user.click(screen.getByRole("button", { name: "Corregir importe" }));

    const field = screen.getByLabelText(/Importe a cobrar \(MXN\)/);
    expect(field).toHaveValue("150.50");
    expect(onConfirm).not.toHaveBeenCalled();

    await user.clear(field);
    await user.type(field, "200");
    expect(screen.getAllByText("$200.00").length).toBeGreaterThan(0);
    expect(onConfirm).not.toHaveBeenCalled();

    await user.click(confirmButton());
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 20000,
      method: "qr",
      phoneNumber: null,
      concept: null,
      numRef: null,
    });
  });

  it("al corregir, un valor inválido bloquea la confirmación", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    await user.click(screen.getByRole("button", { name: "Corregir importe" }));
    await user.clear(screen.getByLabelText(/Importe a cobrar \(MXN\)/));
    await user.type(screen.getByLabelText(/Importe a cobrar \(MXN\)/), "1.234");

    expect(confirmButton()).toBeDisabled();
    expect(onConfirm).not.toHaveBeenCalled();
  });

  it("«Volver a hablar» solo aparece si la voz está disponible", async () => {
    const { user } = setup({ initialCents: 15000 });
    expect(
      screen.queryByRole("button", { name: "Volver a hablar" }),
    ).not.toBeInTheDocument();

    const onRetryVoice = vi.fn();
    render(
      <AmountConfirmation
        initialCents={15000}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
        onRetryVoice={onRetryVoice}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Volver a hablar" }));
    expect(onRetryVoice).toHaveBeenCalledTimes(1);
  });
});

describe("AmountConfirmation — forma de cobro", () => {
  it("el código QR es la opción inicial y no pide celular", () => {
    setup({ initialCents: 15050 });
    expect(screen.getByRole("radio", { name: "Código QR" })).toBeChecked();
    expect(
      screen.queryByLabelText("Número de teléfono"),
    ).not.toBeInTheDocument();
    expect(confirmButton()).toBeEnabled();
  });

  it("la notificación pide un celular de 10 dígitos antes de confirmar", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    await user.click(screen.getByRole("radio", { name: "Notificación" }));

    expect(screen.getByLabelText("Número de teléfono")).toBeInTheDocument();
    expect(confirmButton()).toBeDisabled();

    await user.type(screen.getByLabelText("Número de teléfono"), "551234567");
    expect(confirmButton()).toBeDisabled();

    await user.type(screen.getByLabelText("Número de teléfono"), "8");
    expect(confirmButton()).toBeEnabled();
    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 15050,
      method: "pn",
      phoneNumber: "5512345678",
      concept: null,
      numRef: null,
    });
  });

  it("en iPhone espera a que cierre el teclado antes de enviar la notificación", async () => {
    const spy = vi
      .spyOn(navigator, "userAgent", "get")
      .mockReturnValue(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      );
    try {
      const { onConfirm, user } = setup({ initialCents: 15050 });
      await user.click(screen.getByRole("radio", { name: "Notificación" }));
      await user.type(
        screen.getByLabelText("Número de teléfono"),
        "5512345678",
      );
      await user.click(screen.getByRole("button", { name: "Confirmar cobro" }));

      expect(onConfirm).not.toHaveBeenCalled();
      expect(
        screen.getByRole("button", { name: "Enviando aviso…" }),
      ).toBeDisabled();

      await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(1), {
        timeout: 1000,
      });
      expect(onConfirm).toHaveBeenCalledWith({
        cents: 15050,
        method: "pn",
        phoneNumber: "5512345678",
        concept: null,
        numRef: null,
      });
    } finally {
      spy.mockRestore();
    }
  });

  it("acepta espacios y guiones, y rechaza la lada", async () => {
    const { user } = setup({ initialCents: 15050 });
    await user.click(screen.getByRole("radio", { name: "Notificación" }));
    const field = screen.getByLabelText("Número de teléfono");

    await user.type(field, "55 1234-5678");
    expect(confirmButton()).toBeEnabled();

    await user.clear(field);
    await user.type(field, "525512345678");
    expect(
      screen.getByText("Escribe los 10 dígitos del celular, sin lada."),
    ).toBeInTheDocument();
    expect(confirmButton()).toBeDisabled();
  });

  it("el concepto queda debajo del importe", () => {
    setup();
    const amount = screen.getByLabelText(/Importe a cobrar \(MXN\)/);
    const concept = screen.getByLabelText("Concepto");
    const reference = screen.getByLabelText("Referencia");
    expect(
      amount.compareDocumentPosition(concept) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      concept.compareDocumentPosition(reference) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("el concepto es opcional y, si lo escriben, viaja con la confirmación", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    const field = screen.getByLabelText("Concepto");
    expect(field).toHaveAttribute("maxLength", "140");

    await user.type(field, "Café de la mañana");
    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 15050,
      method: "qr",
      phoneNumber: null,
      concept: "Café de la mañana",
      numRef: null,
    });
  });

  it("la referencia escrita viaja como número y los ceros a la izquierda no cuentan", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    const field = screen.getByLabelText("Referencia");
    expect(field).toHaveAttribute("maxLength", "7");

    await user.type(field, "0001234");
    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 15050,
      method: "qr",
      phoneNumber: null,
      concept: null,
      numRef: 1234,
    });
  });

  it("el enlace oculta concepto y referencia y confirma sin ellos", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    await user.type(screen.getByLabelText("Concepto"), "Mesa 4");
    await user.type(screen.getByLabelText("Referencia"), "42");
    await user.click(screen.getByRole("radio", { name: "Enlace" }));

    expect(screen.queryByLabelText("Concepto")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Referencia")).not.toBeInTheDocument();

    await user.click(screen.getByRole("radio", { name: "Código QR" }));
    expect(screen.getByLabelText("Concepto")).toHaveValue("Mesa 4");
    expect(screen.getByLabelText("Referencia")).toHaveValue("42");

    await user.click(screen.getByRole("radio", { name: "Enlace" }));
    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 15050,
      method: "link",
      phoneNumber: null,
      concept: null,
      numRef: null,
    });
  });

  it("un concepto en blanco se confirma como vacío", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    await user.type(screen.getByLabelText("Concepto"), "   ");
    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 15050,
      method: "qr",
      phoneNumber: null,
      concept: null,
      numRef: null,
    });
  });

  it("el enlace no pide celular y confirma el importe capturado", async () => {
    const { onConfirm, user } = setup({ initialCents: 15050 });
    await user.click(screen.getByRole("radio", { name: "Enlace" }));

    expect(
      screen.queryByLabelText("Número de teléfono"),
    ).not.toBeInTheDocument();
    expect(confirmButton()).toBeEnabled();
    await user.click(confirmButton());

    expect(onConfirm).toHaveBeenCalledExactlyOnceWith({
      cents: 15050,
      method: "link",
      phoneNumber: null,
      concept: null,
      numRef: null,
    });
  });
});

describe("AmountConfirmation — protección contra duplicados", () => {
  it("clics repetidos confirman una sola vez y bloquean los controles", async () => {
    let resolve!: (value: { status: "accepted" }) => void;
    const onConfirm = vi.fn(
      () =>
        new Promise<{ status: "accepted" }>((r) => {
          resolve = r;
        }),
    );
    const { user } = setup({ initialCents: 15000, onConfirm });

    const button = confirmButton();
    await user.click(button);
    await user.click(button);
    await user.dblClick(button);

    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: "Generando código…" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Corregir importe" }),
    ).toBeDisabled();

    resolve({ status: "accepted" });
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "Importe confirmado" }),
      ).toBeDisabled(),
    );
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("si la confirmación falla, explica el problema y permite reintentar", async () => {
    const onConfirm = vi
      .fn()
      .mockResolvedValueOnce({ status: "error", message: "Sin conexión." })
      .mockResolvedValueOnce({ status: "accepted" });
    const { user } = setup({ initialCents: 15000, onConfirm });

    await user.click(confirmButton());
    expect(await screen.findByText("Sin conexión.")).toBeInTheDocument();
    expect(confirmButton()).toBeEnabled();

    await user.click(confirmButton());
    await waitFor(() => expect(onConfirm).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Sin conexión.")).not.toBeInTheDocument();
  });

  it("si la confirmación lanza un error, no queda bloqueada", async () => {
    const onConfirm = vi.fn().mockRejectedValue(new Error("boom"));
    const { user } = setup({ initialCents: 15000, onConfirm });

    await user.click(confirmButton());
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /No pudimos continuar/,
    );
    expect(confirmButton()).toBeEnabled();
  });
});

describe("AmountConfirmation — composición G02", () => {
  it("el título depende del origen: manual «Nuevo cobro», importe conocido «Confirmar importe»", () => {
    const { unmount } = render(
      <AmountConfirmation
        initialCents={null}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Nuevo cobro" }),
    ).toBeInTheDocument();
    unmount();

    render(
      <AmountConfirmation
        initialCents={15000}
        transcript="ciento cincuenta pesos"
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Confirmar importe" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/ciento cincuenta pesos/)).toBeInTheDocument();
  });

  it("en el piloto separa el importe comercial del solicitado al banco", () => {
    render(
      <AmountConfirmation
        initialCents={15000}
        pilotFixedCent
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getByText("Importe comercial")).toBeInTheDocument();
    expect(screen.getAllByText("$150.00").length).toBeGreaterThan(0);
    expect(
      screen.getByText("Importe solicitado al banco · Piloto"),
    ).toBeInTheDocument();
    expect(screen.getByText("$0.01")).toBeInTheDocument();
  });

  it("marca concepto y referencia como opcionales y cuenta hasta 7 dígitos", async () => {
    const user = userEvent.setup();
    render(
      <AmountConfirmation
        initialCents={15000}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    expect(screen.getAllByText("(opcional)")).toHaveLength(2);
    expect(screen.getByText("0/7")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Referencia"), "81299999");
    expect(screen.getByLabelText("Referencia")).toHaveValue("8129999");
    expect(screen.getByText("7/7")).toBeInTheDocument();
  });
});
