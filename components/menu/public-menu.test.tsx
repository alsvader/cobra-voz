import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PublicMenu } from "./public-menu";
import type { PublicBranch, PublicOffer } from "@/modules/menu/service";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

const centro: PublicBranch = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "Centro",
  address: "Calle 1",
  ordersPaused: false,
};
const plaza: PublicBranch = {
  id: "22222222-2222-4222-8222-222222222222",
  name: "Plaza",
  address: "Calle 2",
  ordersPaused: false,
};

const offers: PublicOffer[] = [
  {
    productId: "33333333-3333-4333-8333-333333333333",
    name: "Taco",
    category: "Tacos",
    description: null,
    priceCents: 2000,
    soldOut: false,
    availableUnits: 4,
    hasPhoto: false,
  },
  {
    productId: "44444444-4444-4444-8444-444444444444",
    name: "Agua",
    category: "Bebidas",
    description: null,
    priceCents: 1500,
    soldOut: true,
    availableUnits: 0,
    hasPhoto: false,
  },
];

describe("menú público", () => {
  afterEach(() => vi.unstubAllGlobals());
  beforeEach(() => {
    push.mockReset();
    window.history.replaceState(null, "", "/");
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it("muestra la decoración solo cuando está activada y permite agregar productos", async () => {
    const user = userEvent.setup();
    const props = {
      publicCode: "c".repeat(32),
      merchantName: "Tienda",
      title: "Menú",
      branches: [centro],
      branch: centro,
      offers,
    };
    const view = render(<PublicMenu {...props} />);
    expect(screen.queryByTestId("festive-snow")).not.toBeInTheDocument();
    view.rerender(<PublicMenu {...props} festiveEnabled />);
    expect(screen.getByTestId("festive-snow")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    expect(screen.getByText("¡Felices fiestas!")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    expect(screen.getAllByText(/Tu pedido \(1\)/).length).toBeGreaterThan(0);
    view.rerender(<PublicMenu {...props} festiveEnabled={false} />);
    expect(screen.queryByTestId("festive-snow")).not.toBeInTheDocument();
  });

  it("abre el seguimiento si el navegador bloquea el historial local", async () => {
    const user = userEvent.setup();
    const code = "c".repeat(32);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ accessToken: "e".repeat(32), paymentUrl: null }),
      }),
    );
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Tienda"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    const original = Storage.prototype.setItem;
    const blocked = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(function (this: Storage, key, value) {
        if (this === window.localStorage)
          throw new DOMException("blocked", "SecurityError");
        original.call(this, key, value);
      });
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(`/pedido/${"e".repeat(32)}`),
    );
    blocked.mockRestore();
  });

  it("conserva carrito, teléfono e intento en memoria si fallan las escrituras", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("red"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ accessToken: "e".repeat(32), paymentUrl: null }),
      });
    vi.stubGlobal("fetch", fetchMock);
    const blocked = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new DOMException("cuota", "QuotaExceededError");
      });
    try {
      render(
        <PublicMenu
          publicCode={"a".repeat(32)}
          merchantName="Tienda"
          title="Menú"
          branches={[centro]}
          branch={centro}
          offers={offers}
        />,
      );
      await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
      await user.type(screen.getByLabelText("Nombre"), "Ana");
      await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
      await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
      expect(
        await screen.findByText(/No sabemos si se creó el pedido anterior/),
      ).toBeInTheDocument();
      await user.click(
        screen.getAllByRole("button", { name: "Recuperar intento" })[0],
      );
      await waitFor(() =>
        expect(push).toHaveBeenCalledWith(`/pedido/${"e".repeat(32)}`),
      );
      expect(fetchMock.mock.calls[1][1].body).toBe(
        fetchMock.mock.calls[0][1].body,
      );
    } finally {
      blocked.mockRestore();
    }
  });

  it("pide aceptar los cambios de disponibilidad antes de enviar el pedido", async () => {
    const code = "d".repeat(32);
    window.localStorage.setItem(
      `cobravoz.carrito.${code}.${centro.id}`,
      JSON.stringify({ [offers[0].productId]: 4, [offers[1].productId]: 1 }),
    );
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Tienda"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={[{ ...offers[0], availableUnits: 2 }, offers[1]]}
        initialReviewing
      />,
    );
    expect(
      screen.getByText(/Taco: de 4 a 2; Agua: retirado del pedido/),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "aceptar cambios" }));
    expect(screen.queryByText(/Taco: de 4 a 2/)).not.toBeInTheDocument();
  });

  it("avisa si cambió el precio de un producto del carrito", async () => {
    const code = "d".repeat(32);
    const key = `cobravoz.carrito.${code}.${centro.id}`;
    window.localStorage.setItem(
      key,
      JSON.stringify({ [offers[0].productId]: 1 }),
    );
    window.localStorage.setItem(
      `${key}.precios`,
      JSON.stringify({ [offers[0].productId]: 1800 }),
    );
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Tienda"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
        initialReviewing
      />,
    );
    expect(screen.getByText(/Taco: precio de \$18.00 a \$20.00/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "aceptar cambios" }));
    expect(screen.queryByText(/Taco: precio de/)).not.toBeInTheDocument();
  });

  it("permite recuperar un intento aunque la sucursal esté pausada", async () => {
    const code = "c".repeat(32);
    const attempt = JSON.stringify({
      branchId: centro.id,
      idempotencyKey: "intento",
    });
    window.sessionStorage.setItem(
      `cobravoz.pedido.${code}.${centro.id}.intento`,
      attempt,
    );
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("red")));
    const user = userEvent.setup();
    const paused = { ...centro, ordersPaused: true };
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Tienda"
        title="Menú"
        branches={[paused]}
        branch={paused}
        offers={offers}
      />,
    );
    await user.click(
      screen.getAllByRole("button", { name: "Recuperar intento" })[0],
    );
    expect(
      await screen.findByText(
        "No sabemos si se creó el pedido. Recupera el intento para evitar duplicarlo.",
      ),
    ).toBeVisible();
    expect(
      screen.getAllByRole("button", { name: "Recuperar intento" }).at(-1),
    ).toBeVisible();
  });

  it("muestra la marca configurada y conserva el nombre si fallan sus imágenes", () => {
    const { container } = render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
        logoUrl="/logo"
        bannerUrl="/banner"
      />,
    );
    const logo = screen.getByAltText("Logo de Taquería");
    const banner = container.querySelector('img[src="/banner"]');
    expect(logo).toHaveAttribute("src", "/logo");
    expect(banner).toBeInTheDocument();
    fireEvent.error(logo);
    fireEvent.error(banner!);
    expect(
      screen.getByRole("heading", { name: "Taquería" }),
    ).toBeInTheDocument();
    expect(
      container.querySelector('img[src="/banner"]'),
    ).not.toBeInTheDocument();
    expect(screen.queryByAltText("Logo de Taquería")).not.toBeInTheDocument();
  });

  it("permite navegar desde el menú móvil y protege el pedido al cambiar de sucursal", async () => {
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro, plaza]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    const toggle = screen.getByRole("button", { name: "Abrir menú" });
    await user.click(toggle);
    expect(
      screen.getByRole("navigation", { name: "Navegación del menú" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Mis compras" }),
    ).toBeInTheDocument();
    expect(
      within(
        screen.getByRole("navigation", { name: "Navegación del menú" }),
      ).getByRole("button", { name: "Tu pedido (1)" }),
    ).toBeEnabled();
    const mobileNav = screen.getByRole("navigation", {
      name: "Navegación del menú",
    });
    const menuAction = within(mobileNav).getByRole("button", { name: "Menú" });
    const purchasesLink = within(mobileNav).getByRole("link", {
      name: "Mis compras",
    });
    const cartAction = within(mobileNav).getByRole("button", {
      name: "Tu pedido (1)",
    });
    expect(
      menuAction.compareDocumentPosition(purchasesLink) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      purchasesLink.compareDocumentPosition(cartAction) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Plaza" }));
    expect(screen.getByRole("alertdialog")).toHaveTextContent(
      "Cambiar de sucursal",
    );
    expect(push).not.toHaveBeenCalled();
  });

  it("el menú móvil se cierra al tocar fuera o con Escape, y no empuja el contenido", async () => {
    const user = userEvent.setup();
    const { container } = render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro, plaza]}
        branch={centro}
        offers={offers}
      />,
    );
    const toggle = screen.getByRole("button", { name: "Abrir menú" });
    const nav = () =>
      screen.queryByRole("navigation", { name: "Navegación del menú" });

    await user.click(toggle);
    expect(nav()).toBeInTheDocument();
    // El panel flota: no forma parte del flujo del encabezado.
    expect(nav()!.closest("[class*='absolute']")).not.toBeNull();

    await user.click(screen.getByRole("heading", { name: "Menú" }));
    expect(nav()).not.toBeInTheDocument();

    await user.click(toggle);
    expect(nav()).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(nav()).not.toBeInTheDocument();

    // Un clic dentro del panel no lo cierra.
    await user.click(toggle);
    await user.click(within(nav()!).getByText("Sucursal"));
    expect(nav()).toBeInTheDocument();

    // Elegir la sucursal actual sí lo cierra sin pedir confirmación.
    await user.click(within(nav()!).getByRole("button", { name: /^Centro/ }));
    expect(nav()).not.toBeInTheDocument();
    expect(container.querySelector("#menu-navegacion")).toBeNull();
  });

  it("el header de escritorio jerarquiza: Mis compras fantasma y Tu pedido con borde", async () => {
    const code = "a".repeat(32);
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ orders: [{}] }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    window.localStorage.setItem(
      `cobravoz.pedidos.${code}`,
      JSON.stringify([{ token: "b".repeat(32) }]),
    );
    fireEvent(window, new Event("cobravoz-orders"));
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));

    const shared = [
      "min-h-11",
      "cursor-pointer",
      "rounded-full",
      "hover:bg-white/15",
      "active:scale-[0.97]",
      "active:bg-white/25",
      "ease-out-strong",
    ];
    const pedido = screen.getByRole("button", { name: "Tu pedido (1)" });
    const compras = await screen.findByRole("link", { name: "Mis compras" });

    const menu = screen.getByRole("button", { name: "Menú" });
    expect(
      menu.compareDocumentPosition(compras) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      compras.compareDocumentPosition(pedido) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(pedido).toHaveClass(...shared, "border", "border-white/40");
    expect(pedido).toHaveClass("hover:border-white/80");
    expect(compras).toHaveClass(...shared);
    expect(compras).not.toHaveClass("border", "border-white/40");
  });

  it("usa la ruta pública de la foto y muestra el marcador si falla", () => {
    const code = "a".repeat(32);
    const { container } = render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={[{ ...offers[0], hasPhoto: true }]}
      />,
    );
    const photo = container.querySelector("img");
    expect(photo).toHaveAttribute(
      "src",
      `/api/m/${code}/foto/${offers[0].productId}`,
    );
    fireEvent.error(photo!);
    expect(container.querySelector("img")).not.toBeInTheDocument();
    expect(screen.getByText("Sin foto")).toBeInTheDocument();
  });

  it("la vista previa filtra y muestra el pedido sin permitir emitirlo", async () => {
    const user = userEvent.setup();
    const publicCode = "b".repeat(32);
    window.localStorage.setItem(
      `cobravoz.pedido.${publicCode}`,
      "c".repeat(32),
    );
    render(
      <PublicMenu
        publicCode={publicCode}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
        preview
      />,
    );
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeDisabled();
    expect(
      screen.queryByRole("link", { name: "Ver mi último pedido" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: "Mis compras" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Tacos" }));
    expect(
      screen.queryByRole("button", { name: "Agregar Agua" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    expect(
      screen.getByRole("button", { name: /Ver pedido, 1 producto/ }),
    ).toHaveTextContent("$20.00");
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    expect(
      within(screen.getByRole("complementary")).getByText(
        "Vista previa · No genera pedidos",
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeDisabled();
    expect(screen.getByLabelText("Nombre")).toBeInTheDocument();
    expect(screen.getByLabelText("WhatsApp")).toBeInTheDocument();
    window.localStorage.removeItem(`cobravoz.pedido.${publicCode}`);
  });

  it("la vista previa refleja la configuración y nunca envía pedidos", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const branch = {
      ...centro,
      menuDeliveryEnabled: true,
      menuCodiEnabled: false,
      menuCashEnabled: true,
      menuTransferEnabled: true,
      menuTransferInstructions: "Cuenta de prueba",
    };
    render(
      <PublicMenu
        publicCode="demo"
        merchantName="Taquería"
        title="Menú"
        branches={[branch]}
        branch={branch}
        offers={offers}
        suggestedDepositPercent={50}
        deliveryFeeCents={500}
        preview
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.selectOptions(
      screen.getByLabelText("Modalidad de entrega"),
      "delivery",
    );
    expect(screen.getByLabelText("Dirección de entrega")).toBeInTheDocument();
    expect(screen.getByText("Entrega: $5.00")).toBeInTheDocument();
    expect(screen.getByText(/Anticipo sugerido \(50%\):/)).toHaveTextContent(
      "$12.50",
    );
    await user.selectOptions(
      screen.getByLabelText("Método de pago"),
      "transfer",
    );
    expect(screen.getByText("Cuenta de prueba")).toBeInTheDocument();
    const button = screen.getByRole("button", { name: "Registrar pedido" });
    expect(button).toBeDisabled();
    fireEvent.submit(button.closest("form")!);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it("la vista previa ignora y conserva un intento real pendiente", async () => {
    const user = userEvent.setup();
    const code = "a".repeat(32);
    const attemptKey = `cobravoz.pedido.${code}.${centro.id}.intento`;
    window.sessionStorage.setItem(attemptKey, "intento-real");
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
        preview
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeDisabled();
    expect(screen.getByLabelText("Nombre")).toBeEnabled();
    expect(window.sessionStorage.getItem(attemptKey)).toBe("intento-real");
  });

  it("al cambiar de sucursal permanece en la vista previa", async () => {
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode="demo"
        merchantName="Taquería"
        title="Menú"
        branches={[centro, plaza]}
        branch={centro}
        offers={offers}
        preview
      />,
    );
    await user.selectOptions(
      screen.getByLabelText("Cambiar sucursal"),
      plaza.id,
    );
    expect(push).toHaveBeenCalledWith(
      `/productos/menu/vista?sucursal=${plaza.id}`,
    );
  });

  it("la vista previa explica cuando la sucursal no tiene artículos visibles", () => {
    render(
      <PublicMenu
        publicCode="abc"
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={[]}
        preview
      />,
    );
    expect(
      screen.getByText("Esta sucursal todavía no tiene artículos visibles."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi", hidden: true }),
    ).toBeDisabled();
  });

  it("muestra precio y existencias, y no deja pedir lo agotado", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({ ok: true, json: async () => ({ orders: [{}] }) })),
    );
    window.localStorage.setItem(
      `cobravoz.pedidos.${"a".repeat(32)}`,
      JSON.stringify([{ token: "c".repeat(32) }]),
    );
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    expect(
      screen.getByRole("heading", { name: "Taquería" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", { name: "Mis compras" }),
    ).toHaveAttribute(
      "href",
      `/m/${"a".repeat(32)}/compras?sucursal=${centro.id}`,
    );
    expect(screen.getByText("Quedan 4")).toBeInTheDocument();
    expect(screen.getByText("Agotado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Agregar Agua" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    expect(
      screen.getByText("Total").parentElement?.parentElement,
    ).toHaveTextContent("$20.00 MXN");
    const add = screen.getByRole("button", { name: "Agregar Taco" });
    await user.click(add);
    await user.click(add);
    await user.click(add);
    expect(add).toBeDisabled();
    expect(
      screen.getByText("Total").parentElement?.parentElement,
    ).toHaveTextContent("$80.00 MXN");
  });

  it("muestra Mis compras solo cuando el pedido guardado existe en el negocio", async () => {
    const code = "a".repeat(32);
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ orders: [{}] }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    const { rerender } = render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    expect(
      screen.queryByRole("link", { name: "Mis compras" }),
    ).not.toBeInTheDocument();
    window.localStorage.setItem(
      `cobravoz.pedidos.${code}`,
      JSON.stringify([{ token: "b".repeat(32) }]),
    );
    fireEvent(window, new Event("cobravoz-orders"));
    expect(
      await screen.findByRole("link", { name: "Mis compras" }),
    ).toBeInTheDocument();
    rerender(
      <PublicMenu
        publicCode={"d".repeat(32)}
        merchantName="Otro"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    expect(
      screen.queryByRole("link", { name: "Mis compras" }),
    ).not.toBeInTheDocument();
    window.localStorage.setItem(
      `cobravoz.pedido.${"d".repeat(32)}`,
      "e".repeat(32),
    );
    fireEvent(window, new Event("storage"));
    expect(
      await screen.findByRole("link", { name: "Mis compras" }),
    ).toBeInTheDocument();
  });

  it("oculta Mis compras cuando los pedidos guardados ya no están disponibles", async () => {
    const code = "a".repeat(32);
    const fetchMock = vi.fn(async () => ({
      ok: true,
      json: async () => ({ orders: [] }),
    }));
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.setItem(
      `cobravoz.pedidos.${code}`,
      JSON.stringify([{ token: "b".repeat(32) }]),
    );
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(
      screen.queryByRole("link", { name: "Mis compras" }),
    ).not.toBeInTheDocument();
  });

  it("vuelve a validar las compras al recuperar la conexión", async () => {
    const code = "a".repeat(32);
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("sin conexión"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ orders: [{}] }),
      });
    vi.stubGlobal("fetch", fetchMock);
    window.localStorage.setItem(
      `cobravoz.pedidos.${code}`,
      JSON.stringify([{ token: "b".repeat(32) }]),
    );
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(
      screen.queryByRole("link", { name: "Mis compras" }),
    ).not.toBeInTheDocument();
    fireEvent(window, new Event("online"));
    expect(
      await screen.findByRole("link", { name: "Mis compras" }),
    ).toBeInTheDocument();
  });

  it("cambiar de sucursal con carrito pide confirmación y lo vacía", async () => {
    const user = userEvent.setup();
    const code = "a".repeat(32);
    const destinationKey = `cobravoz.carrito.${code}.${plaza.id}`;
    const destinationCart = JSON.stringify({ [offers[0].productId]: 2 });
    window.localStorage.setItem(destinationKey, destinationCart);
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro, plaza]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.selectOptions(screen.getByLabelText("Sucursal"), plaza.id);
    const dialog = screen.getByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "Seguir aquí" }),
    );
    expect(push).not.toHaveBeenCalled();
    expect(
      screen.getByText("Total").parentElement?.parentElement,
    ).toHaveTextContent("$20.00 MXN");

    await user.selectOptions(screen.getByLabelText("Sucursal"), plaza.id);
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Vaciar y cambiar",
      }),
    );
    expect(push).toHaveBeenCalledWith(
      `/m/${"a".repeat(32)}?sucursal=${plaza.id}`,
    );
    expect(window.localStorage.getItem(destinationKey)).toBe(destinationCart);
    expect(
      window.localStorage.getItem(`cobravoz.carrito.${code}.${centro.id}`),
    ).toBeNull();
  });

  it("al cambiar desde Tu pedido no agrega una entrada intermedia al historial", async () => {
    const user = userEvent.setup();
    const code = "a".repeat(32);
    window.history.replaceState(null, "", `/m/${code}?sucursal=${centro.id}`);
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro, plaza]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    const historyPush = vi.spyOn(window.history, "pushState");
    await user.selectOptions(
      screen.getByLabelText("Cambiar sucursal"),
      plaza.id,
    );
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Vaciar y cambiar",
      }),
    );
    expect(historyPush).not.toHaveBeenCalled();
    expect(new URL(window.location.href).searchParams.get("vista")).toBe(
      "pedido",
    );
    expect(push).toHaveBeenCalledWith(`/m/${code}?sucursal=${plaza.id}`);
  });

  it("no abre el pago si el WhatsApp no tiene 10 dígitos", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(
      <PublicMenu
        publicCode="abc"
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.type(screen.getByLabelText("WhatsApp"), "55123");
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeDisabled();
    fireEvent.blur(screen.getByLabelText("WhatsApp"));
    expect(
      screen.getByText("Escribe un WhatsApp de 10 dígitos."),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    await user.clear(screen.getByLabelText("WhatsApp"));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeEnabled();
    await user.type(screen.getByLabelText("WhatsApp"), "x");
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeDisabled();
  });

  it("exige un nombre y lo envía sin espacios exteriores", async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      json: async () => ({ error: { code: "paused", message: "Pausado" } }),
    });
    vi.stubGlobal("fetch", fetchMock);
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Tienda"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    expect(screen.getByText("Escribe tu nombre.")).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    await user.type(screen.getByLabelText("Nombre"), "  Ana Pérez  ");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    const payload = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(payload.customerName).toBe("Ana Pérez");
  });

  it("distingue un error conocido de un intento con resultado incierto", async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: {
            code: "paused",
            message: "La sucursal pausó los pedidos.",
          },
        }),
      }),
    );
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(
      screen.getByRole("button", { name: /Ver pedido, 1 producto/ }),
    );
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "La sucursal pausó los pedidos.",
    );
    expect(
      screen.queryByRole("button", { name: "Recuperar intento" }),
    ).not.toBeInTheDocument();
  });

  it("al completar el pedido navega sin agregar una vista intermedia al historial", async () => {
    const user = userEvent.setup();
    const code = "b".repeat(32);
    window.history.replaceState(null, "", `/m/${code}?sucursal=${centro.id}`);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ accessToken: "e".repeat(32), paymentUrl: null }),
      }),
    );
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    const historyPush = vi.spyOn(window.history, "pushState");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(`/pedido/${"e".repeat(32)}`),
    );
    expect(historyPush).not.toHaveBeenCalled();
    expect(
      window.localStorage.getItem(`cobravoz.carrito.${code}.${centro.id}`),
    ).toBeNull();
  });

  it("recupera con los mismos datos un intento cuyo resultado se desconoce", async () => {
    const user = userEvent.setup();
    const code = "d".repeat(32);
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("red interrumpida"))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ accessToken: "e".repeat(32), paymentUrl: null }),
      });
    vi.stubGlobal("fetch", fetchMock);
    const view = render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    expect(
      await screen.findByText(/No sabemos si se creó el pedido anterior/),
    ).toBeInTheDocument();
    view.unmount();
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(
      screen.getAllByRole("button", { name: "Recuperar intento" })[0],
    );
    const checkoutCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).endsWith("/pedido"),
    );
    expect(checkoutCalls).toHaveLength(2);
    expect(checkoutCalls[1][1].body).toBe(checkoutCalls[0][1].body);
    expect(
      window.localStorage.getItem(`cobravoz.pedido.${code}.intento`),
    ).toBeNull();
    expect(
      window.localStorage.getItem(`cobravoz.carrito.${code}.${centro.id}`),
    ).toBeNull();
    expect(
      window.sessionStorage.getItem(
        `cobravoz.carrito.${code}.${centro.id}.whatsapp`,
      ),
    ).toBeNull();
    window.localStorage.removeItem(`cobravoz.pedido.${code}`);
  });

  it("aísla los intentos entre sucursales y no guarda WhatsApp en almacenamiento persistente", async () => {
    const user = userEvent.setup();
    const code = "f".repeat(32);
    const fetchMock = vi.fn().mockRejectedValue(new Error("red"));
    vi.stubGlobal("fetch", fetchMock);
    const props = {
      publicCode: code,
      merchantName: "Tienda",
      title: "Menú",
      branches: [centro, plaza],
      branch: centro,
      offers,
    };
    const view = render(<PublicMenu {...props} />);
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    await screen.findByText(/No sabemos si se creó el pedido anterior/);
    expect(
      window.sessionStorage.getItem(
        `cobravoz.pedido.${code}.${centro.id}.intento`,
      ),
    ).toContain("5512345678");
    expect(JSON.stringify(window.localStorage)).not.toContain("5512345678");
    view.rerender(<PublicMenu {...props} branch={plaza} />);
    expect(
      screen.queryByRole("button", { name: "Recuperar intento" }),
    ).not.toBeInTheDocument();
    view.rerender(<PublicMenu {...props} />);
    expect(
      screen.getAllByRole("button", { name: "Recuperar intento" }).length,
    ).toBeGreaterThan(0);
  });

  it("libera un intento rechazado como inválido para permitir corregir el pedido", async () => {
    const user = userEvent.setup();
    const code = "f".repeat(32);
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        json: async () => ({
          error: { code: "invalid_request", message: "Solicitud no válida." },
        }),
      }),
    );
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Tienda"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    expect(await screen.findByText("Solicitud no válida.")).toBeInTheDocument();
    expect(
      window.sessionStorage.getItem(
        `cobravoz.pedido.${code}.${centro.id}.intento`,
      ),
    ).toBeNull();
  });

  it("avisa antes de enviar un carrito con más de 40 productos diferentes", async () => {
    const user = userEvent.setup();
    const code = "f".repeat(32);
    const many = Array.from({ length: 41 }, (_, index) => ({
      ...offers[0],
      productId: `p${index}`,
      name: `Producto ${index}`,
    }));
    window.localStorage.setItem(
      `cobravoz.carrito.${code}.${centro.id}`,
      JSON.stringify(
        Object.fromEntries(many.map((offer) => [offer.productId, 1])),
      ),
    );
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Tienda"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={many}
      />,
    );
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    await user.click(screen.getByRole("button", { name: "Pagar con CoDi" }));
    expect(
      screen.getByText(
        "Puedes pedir hasta 40 productos diferentes por pedido.",
      ),
    ).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    expect(
      window.sessionStorage.getItem(
        `cobravoz.pedido.${code}.${centro.id}.intento`,
      ),
    ).toBeNull();
  });

  it("migra el intento anterior a la sesión de su sucursal sin perderlo", () => {
    const code = "f".repeat(32);
    const legacyKey = `cobravoz.pedido.${code}.intento`;
    const legacy = JSON.stringify({
      branchId: plaza.id,
      whatsapp: "5512345678",
    });
    window.localStorage.setItem(legacyKey, legacy);
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Tienda"
        title="Menú"
        branches={[centro, plaza]}
        branch={centro}
        offers={offers}
      />,
    );
    expect(window.localStorage.getItem(legacyKey)).toBeNull();
    expect(
      window.sessionStorage.getItem(
        `cobravoz.pedido.${code}.${plaza.id}.intento`,
      ),
    ).toBe(legacy);
    expect(
      screen.queryByRole("button", { name: "Recuperar intento" }),
    ).not.toBeInTheDocument();
  });

  it("mantiene el resumen y explica la pausa al revisar un pedido", async () => {
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[{ ...centro, ordersPaused: true }]}
        branch={{ ...centro, ordersPaused: true }}
        offers={offers}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(
      screen.getByRole("button", { name: /Ver pedido, 1 producto/ }),
    );
    const cart = screen.getByRole("complementary");
    expect(
      within(cart).getByText(
        "Por el momento esta sucursal no acepta pedidos nuevos.",
      ),
    ).toBeVisible();
    expect(
      within(cart).getAllByText("$20.00", { selector: "span" })[0],
    ).toBeVisible();
    expect(
      within(cart).queryByRole("button", { name: "Pagar con CoDi" }),
    ).not.toBeInTheDocument();
  });

  it("mantiene los límites de existencias y recalcula el total en el carrito", async () => {
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={[{ ...offers[0], availableUnits: 2 }]}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(
      screen.getByRole("button", { name: /Ver pedido, 1 producto/ }),
    );
    const cart = screen.getByRole("complementary");
    await user.click(
      within(cart).getByRole("button", { name: "Agregar Taco al pedido" }),
    );
    expect(
      within(cart).getByRole("button", { name: "Agregar Taco al pedido" }),
    ).toBeDisabled();
    expect(
      within(cart).getAllByText("$40.00", { exact: false }).length,
    ).toBeGreaterThan(0);
    await user.click(
      within(cart).getByRole("button", { name: "Quitar Taco del pedido" }),
    );
    expect(
      within(cart).getByRole("button", { name: "Agregar Taco al pedido" }),
    ).toBeEnabled();
  });

  it("abre el carrito desde un enlace directo aunque no hubiera vista guardada", async () => {
    const user = userEvent.setup();
    const code = "a".repeat(32);
    window.history.replaceState(null, "", `/m/${code}?vista=pedido`);
    window.localStorage.setItem(
      `cobravoz.carrito.${code}.${centro.id}`,
      JSON.stringify({ [offers[0].productId]: 1 }),
    );
    render(
      <PublicMenu
        publicCode={code}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
        initialReviewing
      />,
    );
    expect(
      await screen.findByRole("heading", { name: "Tu pedido" }),
    ).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Volver al menú" }));
    expect(screen.getByRole("complementary", { hidden: true })).toHaveClass(
      "hidden",
    );
  });

  it("abre la revisión del pedido y permite volver al menú", async () => {
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode={"a".repeat(32)}
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    expect(
      screen.queryByRole("button", { name: /Ver pedido, 0 productos/ }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    expect(
      screen.getByRole("heading", { name: "Tu pedido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeDisabled();
    expect(
      screen
        .getByRole("button", { name: "Pagar con CoDi" })
        .querySelector(".lucide-qr-code"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Ver pedido/ }),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Quitar Taco del pedido" }),
    );
    expect(screen.getByText("Todavía no agregas nada.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Volver al menú" }));
    expect(
      screen.queryByRole("button", { name: /Ver pedido, 0 productos/ }),
    ).not.toBeInTheDocument();
  });

  it("recupera la vista de confirmación al recargar y recuerda volver al menú", async () => {
    const user = userEvent.setup();
    const props = {
      publicCode: "c".repeat(32),
      merchantName: "Taquería",
      title: "Menú",
      branches: [centro],
      branch: centro,
      offers,
    };
    const view = render(<PublicMenu {...props} />);
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    await user.type(screen.getByLabelText("Nombre"), "Ana");
    await user.type(screen.getByLabelText("WhatsApp"), "5512345678");
    expect(new URL(window.location.href).searchParams.get("vista")).toBe(
      "pedido",
    );
    view.unmount();
    const reloaded = render(<PublicMenu {...props} />);
    expect(
      screen.getByRole("heading", { name: "Tu pedido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Eliminar Taco del pedido" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("WhatsApp")).toHaveValue("5512345678");
    expect(
      screen.getByRole("button", { name: "Pagar con CoDi" }),
    ).toBeEnabled();
    const phoneKey = `cobravoz.carrito.${props.publicCode}.${centro.id}.whatsapp`;
    expect(window.sessionStorage.getItem(phoneKey)).toBe("5512345678");
    expect(window.localStorage.getItem(phoneKey)).toBeNull();
    await user.click(screen.getByRole("button", { name: "Volver al menú" }));
    expect(new URL(window.location.href).searchParams.has("vista")).toBe(false);
    reloaded.unmount();
    render(<PublicMenu {...props} />);
    expect(
      screen.getByRole("button", { name: /Ver pedido, 1 producto/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    await user.click(
      screen.getByRole("button", { name: "Eliminar Taco del pedido" }),
    );
    expect(window.sessionStorage.getItem(phoneKey)).toBeNull();
  });

  it("vuelve de compras al menú aunque exista una vista antigua guardada y conserva el carrito", async () => {
    const code = "d".repeat(32);
    const base = `/m/${code}?sucursal=${centro.id}`;
    window.history.replaceState(null, "", `${base}&vista=pedido`);
    window.sessionStorage.setItem(
      `cobravoz.carrito.${code}.${centro.id}.confirmar`,
      "1",
    );
    window.sessionStorage.setItem(
      `cobravoz.vista.confirmar.${code}`,
      centro.id,
    );
    window.localStorage.setItem(
      `cobravoz.carrito.${code}.${centro.id}`,
      JSON.stringify({ [offers[0].productId]: 1 }),
    );
    const props = {
      publicCode: code,
      merchantName: "Taquería",
      title: "Menú",
      branches: [centro],
      branch: centro,
      offers,
    };
    const view = render(<PublicMenu {...props} initialReviewing />);
    expect(screen.getByRole("heading", { name: "Tu pedido" })).toBeVisible();
    view.unmount();
    window.history.replaceState(
      null,
      "",
      `/m/${code}/compras?sucursal=${centro.id}`,
    );
    window.history.replaceState(null, "", base);
    render(<PublicMenu {...props} />);
    expect(
      screen.getByRole("button", { name: /Ver pedido, 1 producto/ }),
    ).toBeVisible();
    expect(screen.getByRole("complementary", { hidden: true })).toHaveClass(
      "hidden",
    );
    act(() => {
      window.history.replaceState(null, "", `${base}&vista=pedido`);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(screen.getByRole("heading", { name: "Tu pedido" })).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Eliminar Taco del pedido" }),
    ).toBeVisible();
    act(() => {
      window.history.replaceState(null, "", base);
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(
      screen.getByRole("button", { name: /Ver pedido, 1 producto/ }),
    ).toBeVisible();
  });

  it("elimina todas las unidades de un producto y conserva los demás", async () => {
    const user = userEvent.setup();
    render(
      <PublicMenu
        publicCode="eliminar"
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={[
          offers[0],
          { ...offers[1], soldOut: false, availableUnits: 5 },
        ]}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Agregar Agua" }));
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    await user.click(
      screen.getByRole("button", { name: "Eliminar Taco del pedido" }),
    );
    expect(
      screen.queryByRole("button", { name: "Eliminar Taco del pedido" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Eliminar Agua del pedido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Total").parentElement?.parentElement,
    ).toHaveTextContent("$15.00");
  });

  it("conserva la selección al recargar y no mezcla sucursales", async () => {
    const user = userEvent.setup();
    const props = {
      publicCode: "recarga",
      merchantName: "Taquería",
      title: "Menú",
      branches: [centro, plaza],
      branch: centro,
      offers,
    };
    const view = render(<PublicMenu {...props} />);
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    await user.click(screen.getByRole("button", { name: "Agregar Taco" }));
    view.unmount();
    const next = render(<PublicMenu {...props} />);
    expect(
      screen.getByRole("button", { name: /Ver pedido, 2 productos/ }),
    ).toHaveTextContent("$40.00");
    next.rerender(<PublicMenu {...props} branch={plaza} />);
    expect(
      screen.queryByRole("button", { name: /Ver pedido, 0 productos/ }),
    ).not.toBeInTheDocument();
    next.rerender(<PublicMenu {...props} />);
    expect(
      screen.getByRole("button", { name: /Ver pedido, 2 productos/ }),
    ).toBeEnabled();
    await user.click(screen.getByRole("button", { name: /Ver pedido/ }));
    await user.click(screen.getByRole("button", { name: "Eliminar todos" }));
    const dialog = screen.getByRole("alertdialog");
    expect(
      within(dialog).getByRole("button", { name: "Cancelar" }),
    ).toHaveFocus();
    await user.click(within(dialog).getByRole("button", { name: "Cancelar" }));
    expect(
      screen.getByRole("heading", { name: "Tu pedido" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("Total").parentElement?.parentElement,
    ).toHaveTextContent("$40.00 MXN");
    await user.click(screen.getByRole("button", { name: "Eliminar todos" }));
    await user.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Eliminar todos",
      }),
    );
    expect(
      screen.queryByRole("button", { name: /Ver pedido, 0 productos/ }),
    ).not.toBeInTheDocument();
    next.unmount();
    render(<PublicMenu {...props} />);
    expect(
      screen.queryByRole("button", { name: /Ver pedido, 0 productos/ }),
    ).not.toBeInTheDocument();
  });

  it("reconcilia una selección guardada con existencias y ofertas actuales", () => {
    window.localStorage.setItem(
      `cobravoz.carrito.recarga.${centro.id}`,
      JSON.stringify({
        [offers[0].productId]: 99,
        [offers[1].productId]: 2,
        productoRetirado: 3,
      }),
    );
    render(
      <PublicMenu
        publicCode="recarga"
        merchantName="Taquería"
        title="Menú"
        branches={[centro]}
        branch={centro}
        offers={offers}
      />,
    );
    expect(
      screen.getByRole("button", { name: /Ver pedido, 4 productos/ }),
    ).toHaveTextContent("$80.00");
    expect(screen.getByRole("button", { name: "Agregar Taco" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Agregar Agua" })).toBeDisabled();
  });

  it("busca en todo el catálogo y carga tandas de 30", () => {
    const many: PublicOffer[] = Array.from({ length: 65 }, (_, index) => ({
      ...offers[0],
      productId: String(index),
      name: `Producto ${String(index + 1).padStart(2, "0")}`,
    }));
    render(
      <PublicMenu
        publicCode="abc"
        merchantName="Tienda"
        title="Catálogo"
        branches={[centro]}
        branch={centro}
        offers={many}
      />,
    );
    expect(
      screen.getByText("Mostrando 30 de 65 productos"),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Agregar Producto 31" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Mostrar más" }));
    expect(
      screen.getByRole("button", { name: "Agregar Producto 31" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Producto 31").closest("li")).toHaveFocus();
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Buscar producto" }),
      { target: { value: "Producto 65" } },
    );
    expect(
      screen.getByRole("button", { name: "Agregar Producto 65" }),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Mostrando/)).not.toBeInTheDocument();
    fireEvent.change(
      screen.getByRole("searchbox", { name: "Buscar producto" }),
      { target: { value: "" } },
    );
    expect(
      screen.getByText("Mostrando 30 de 65 productos"),
    ).toBeInTheDocument();
  });

  it("carga más productos al acercarse al final sin mover el foco", () => {
    const callbacks: IntersectionObserverCallback[] = [];
    const disconnect = vi.fn();
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: IntersectionObserverCallback) {
          callbacks.push(callback);
        }
        observe() {}
        disconnect() {
          disconnect();
        }
      },
    );
    const many: PublicOffer[] = Array.from({ length: 65 }, (_, index) => ({
      ...offers[0],
      productId: String(index),
      name: `Producto ${index + 1}`,
    }));
    render(
      <PublicMenu
        publicCode="abc"
        merchantName="Tienda"
        title="Catálogo"
        branches={[centro]}
        branch={centro}
        offers={many}
      />,
    );
    const search = screen.getByRole("searchbox", { name: "Buscar producto" });
    search.focus();
    const intersect = (callback: IntersectionObserverCallback) =>
      callback(
        [{ isIntersecting: true } as IntersectionObserverEntry],
        {} as IntersectionObserver,
      );
    act(() => {
      intersect(callbacks[0]);
      intersect(callbacks[0]);
    });
    expect(
      screen.getByText("Mostrando 60 de 65 productos"),
    ).toBeInTheDocument();
    expect(search).toHaveFocus();
    act(() => intersect(callbacks[1]));
    expect(
      screen.getByText("Mostrando 65 de 65 productos"),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Mostrar más" })).toBeNull();
    expect(disconnect).toHaveBeenCalled();
  });

  it("con el carrito vacío cambia de sucursal sin preguntar", async () => {
    const user = userEvent.setup();
    const destinationKey = `cobravoz.carrito.abc.${plaza.id}`;
    const destinationCart = JSON.stringify({ [offers[0].productId]: 2 });
    window.localStorage.setItem(destinationKey, destinationCart);
    render(
      <PublicMenu
        publicCode="abc"
        merchantName="Taquería"
        title="Menú"
        branches={[centro, plaza]}
        branch={centro}
        offers={offers}
      />,
    );
    await user.selectOptions(screen.getByLabelText("Sucursal"), plaza.id);
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(push).toHaveBeenCalledWith("/m/abc?sucursal=" + plaza.id);
    expect(window.localStorage.getItem(destinationKey)).toBe(destinationCart);
  });
});
