import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RegisterCart } from "./register-cart";
import type { BranchCatalogItem } from "@/modules/catalog/service";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const offers: BranchCatalogItem[] = [
  {
    productId: "11111111-1111-4111-8111-111111111111",
    name: "Taco",
    category: "Tacos",
    kind: "item",
    availability: "available",
    effectivePriceCents: 2000,
    trackStock: false,
    availableUnits: null,
    quantityOnHand: null,
    quantityReserved: 0,
  },
  {
    productId: "22222222-2222-4222-8222-222222222222",
    name: "Agua",
    category: "Bebidas",
    kind: "item",
    availability: "available",
    effectivePriceCents: 1000,
    trackStock: false,
    availableUnits: null,
    quantityOnHand: null,
    quantityReserved: 0,
  },
];

describe("carrito de caja", () => {
  beforeEach(() => {
    sessionStorage.clear();
    push.mockReset();
    vi.stubGlobal("fetch", vi.fn());
  });

  it("cancelar la venta vacía el carrito y no llama al servidor", async () => {
    const user = userEvent.setup();
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("button", { name: /Ver venta/ }));
    expect(
      within(
        screen.getByRole("complementary", { name: "Venta actual" }),
      ).getByText("$30.00"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cancelar venta" }));
    const dialog = screen.getByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Cancelar venta" }),
    );

    expect(
      within(
        screen.getByRole("complementary", { name: "Venta actual" }),
      ).getByText("$0.00"),
    ).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it("cerrar la confirmación conserva el carrito y cobrar sí llama", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ charge: { id: "charge-1" } }), {
        status: 201,
      }),
    );
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("button", { name: /Ver venta/ }));
    await user.click(screen.getByRole("button", { name: "Cancelar venta" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Seguir con la venta",
      }),
    );
    expect(
      within(
        screen.getByRole("complementary", { name: "Venta actual" }),
      ).getByText("$30.00"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(screen.getByRole("button", { name: "CoDi" }));
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toBe(
      "/api/caja/checkout",
    );
    const sent = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    expect(sent.priceCorrections).toBe(0);
    expect(typeof sent.cartStartedAt).toBe("string");
    expect(push).toHaveBeenCalledWith("/cobro/charge-1");
  });

  it("un total rechazado cuenta como corrección en el siguiente cobro", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            stale: [
              {
                productId: offers[0].productId,
                name: "Taco",
                reason: "price",
                effectivePriceCents: 2500,
                availableUnits: null,
              },
            ],
            error: { message: "Revisa el total." },
          }),
          { status: 409 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ charge: { id: "charge-2" } }), {
          status: 201,
        }),
      );
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(screen.getByRole("button", { name: "CoDi" }));
    expect(screen.getByText(/Revisa Taco/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(screen.getByRole("button", { name: "CoDi" }));
    const sent = JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body));
    expect(sent.priceCorrections).toBe(1);
    expect(sent.lines[0].unitPriceCents).toBe(2500);
  });

  it("protege la venta al cambiar de contexto", async () => {
    const user = userEvent.setup();
    render(
      <>
        <a href="/sucursales">Cambiar sucursal</a>
        <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("link", { name: "Cambiar sucursal" }));
    const dialog = screen.getByRole("alertdialog");
    expect(within(dialog).getByText("¿Salir de la venta?")).toBeInTheDocument();
    expect(
      within(dialog).getByRole("button", { name: "Seguir con la venta" }),
    ).toHaveFocus();
    await user.click(
      within(dialog).getByRole("button", { name: "Seguir con la venta" }),
    );
    expect(screen.getByRole("button", { name: "Cobrar" })).toBeEnabled();
  });

  it("descarta la venta al confirmar la salida y protege la siguiente", async () => {
    const user = userEvent.setup();
    render(
      <>
        <a href="/sucursales">Cambiar sucursal</a>
        <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />
      </>,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("link", { name: "Cambiar sucursal" }));
    await user.click(screen.getByRole("button", { name: "Salir y descartar" }));

    expect(push).toHaveBeenCalledWith("/sucursales");
    expect(screen.getByRole("button", { name: "Cobrar" })).toBeDisabled();
    expect(
      within(
        screen.getByRole("complementary", { name: "Venta actual" }),
      ).getByText("$0.00"),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("link", { name: "Cambiar sucursal" }));
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("reintenta con la misma clave si se pierde la respuesta", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ charge: { id: "charge-retry" } }), {
          status: 201,
        }),
      );
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(screen.getByRole("button", { name: "CoDi" }));
    expect(screen.getByRole("button", { name: "Agregar Taco" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Reintentar cobro" }));
    const first = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    const second = JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body));
    expect(second.idempotencyKey).toBe(first.idempotencyKey);
    expect(push).toHaveBeenCalledWith("/cobro/charge-retry");
  });
  it("calcula cambio y registra el efectivo una sola vez", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch).mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "sale-1",
          totalCents: 2000,
          tenderedCents: 5000,
          changeCents: 3000,
        }),
        { status: 201 },
      ),
    );
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(screen.getByRole("button", { name: "Efectivo" }));
    await user.type(screen.getByLabelText("Recibido"), "50");
    expect(screen.getByText("Cambio: $30.00")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Confirmar pago en efectivo" }),
    );
    expect(vi.mocked(fetch).mock.calls[0][0]).toBe("/api/caja/efectivo");
    expect(
      JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body)).tenderedCents,
    ).toBe(5000);
    expect(screen.getByText("Pago registrado")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Nueva venta" }));
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("conserva el intento si la sesión vence durante un reintento", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            error: {
              code: "unauthorized",
              message: "Inicia sesión nuevamente.",
            },
          }),
          { status: 401 },
        ),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "sale-1",
            totalCents: 2000,
            tenderedCents: 5000,
            changeCents: 3000,
          }),
          { status: 200 },
        ),
      );
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(screen.getByRole("button", { name: "Efectivo" }));
    await user.type(screen.getByLabelText("Recibido"), "50");
    await user.click(
      screen.getByRole("button", { name: "Confirmar pago en efectivo" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Reintentar registro" }),
    );
    expect(screen.getByText("Inicia sesión nuevamente.")).toBeInTheDocument();
    expect(
      sessionStorage.getItem("cobra-cash-pending:branch-1"),
    ).not.toBeNull();
    await user.click(
      screen.getByRole("button", { name: "Reintentar registro" }),
    );
    expect(JSON.parse(String(vi.mocked(fetch).mock.calls[2][1]?.body))).toEqual(
      JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body)),
    );
    expect(screen.getByText("Pago registrado")).toBeInTheDocument();
  });
  it("recupera una respuesta incierta después de recargar sin duplicar la venta", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "sale-1",
            totalCents: 2000,
            tenderedCents: 5000,
            changeCents: 3000,
            replayed: true,
          }),
          { status: 200 },
        ),
      );
    const view = render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Cobrar" }));
    await user.click(screen.getByRole("button", { name: "Efectivo" }));
    await user.type(screen.getByLabelText("Recibido"), "50");
    await user.click(
      screen.getByRole("button", { name: "Confirmar pago en efectivo" }),
    );
    const first = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    view.unmount();
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={offers} />,
    );
    await user.click(
      await screen.findByRole("button", { name: "Reintentar registro" }),
    );
    const second = JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body));
    expect(second).toEqual(first);
    expect(screen.getByText("Pago registrado")).toBeInTheDocument();
  });
  it("crea una comanda sin pago y reintenta con la misma clave", async () => {
    const user = userEvent.setup();
    vi.mocked(fetch)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ id: "order-1" }), { status: 201 }),
      );
    render(
      <RegisterCart
        branchId="branch-1"
        branchName="Centro"
        offers={offers}
        deliveryFeeCents={500}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Crear comanda" }));
    await user.type(screen.getByLabelText("Nombre del cliente"), "Ana");
    await user.selectOptions(screen.getByLabelText("Entrega"), "delivery");
    await user.type(screen.getByLabelText("Dirección"), "Calle 1");
    expect(screen.getByText(/Total de la comanda/)).toHaveTextContent("$25.00");
    await user.click(screen.getByRole("button", { name: "Guardar comanda" }));
    expect(screen.getByLabelText("Nombre del cliente")).toBeDisabled();
    await user.click(
      screen.getByRole("button", { name: "Reintentar creación" }),
    );
    const first = JSON.parse(String(vi.mocked(fetch).mock.calls[0][1]?.body));
    const second = JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body));
    expect(first).toMatchObject({
      customerName: "Ana",
      whatsapp: "",
      deliveryMethod: "delivery",
      expectedDeliveryFeeCents: 500,
    });
    expect(first).not.toHaveProperty("paymentMethod");
    expect(second.idempotencyKey).toBe(first.idempotencyKey);
    expect(push).toHaveBeenCalledWith("/comandas?etapa=pendiente");
  });
  it("muestra productos en tandas y reinicia al buscar", async () => {
    const user = userEvent.setup();
    const many = Array.from({ length: 35 }, (_, index) => ({
      ...offers[0],
      productId: `item-${index}`,
      name: `Producto ${String(index).padStart(2, "0")}`,
    }));
    render(
      <RegisterCart branchId="branch-1" branchName="Centro" offers={many} />,
    );
    expect(
      screen.queryByRole("button", { name: "Agregar Producto 30" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Mostrar más" }));
    expect(
      screen.getByRole("button", { name: "Agregar Producto 30" }),
    ).toHaveFocus();
    await user.type(screen.getByLabelText("Buscar producto"), "Producto 3");
    expect(
      screen.getByRole("button", { name: "Agregar Producto 30" }),
    ).toBeInTheDocument();
  });
});
