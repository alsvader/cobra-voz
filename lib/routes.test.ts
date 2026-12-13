import { describe, expect, it } from "vitest";
import {
  businessesPath,
  destinationAfterSwitch,
  isPrivatePath,
  loginUrl,
  newBusinessPath,
  saleOrigin,
  salePath,
  sanitizeNextPath,
} from "./routes";

describe("isPrivatePath", () => {
  it("protege la app y la configuración, incluidas subrutas", () => {
    expect(isPrivatePath("/inicio")).toBe(true);
    expect(isPrivatePath("/configuracion")).toBe(true);
    expect(isPrivatePath("/inicio/algo")).toBe(true);
  });

  it("protege el recorrido de cobro (P02/P03)", () => {
    expect(isPrivatePath("/cobro")).toBe(true);
    expect(isPrivatePath("/cobro/confirmar")).toBe(true);
    expect(isPrivatePath("/cobros-falsos")).toBe(false);
  });

  it("protege Ventas y el detalle", () => {
    expect(isPrivatePath("/ventas")).toBe(true);
    expect(isPrivatePath("/ventas/3f2b8c1e-0000-4000-8000-000000000001")).toBe(
      true,
    );
    expect(isPrivatePath("/ventas-falsas")).toBe(false);
    expect(isPrivatePath("/mostrador")).toBe(true);
    expect(isPrivatePath("/mostrador-falso")).toBe(false);
    expect(isPrivatePath("/negocios")).toBe(true);
    expect(isPrivatePath("/negocios/nuevo")).toBe(true);
    expect(isPrivatePath("/negocios-falsos")).toBe(false);
    expect(isPrivatePath("/sucursales")).toBe(true);
    expect(isPrivatePath("/sucursales/nuevo")).toBe(true);
    expect(isPrivatePath("/sucursales-falsas")).toBe(false);
    expect(isPrivatePath("/productos")).toBe(true);
    expect(isPrivatePath("/productos/nuevo")).toBe(true);
    expect(isPrivatePath("/productos/categorias")).toBe(true);
    expect(isPrivatePath("/caja")).toBe(true);
    expect(isPrivatePath("/productos-falsos")).toBe(false);
    expect(isPrivatePath("/caja-falsa")).toBe(false);
  });

  it("deja públicas la landing y el acceso", () => {
    expect(isPrivatePath("/")).toBe(false);
    expect(isPrivatePath("/acceso")).toBe(false);
    expect(isPrivatePath("/registro")).toBe(false);
    expect(isPrivatePath("/enlace/pago-completado")).toBe(false);
    expect(isPrivatePath("/enlace/pago-cancelado")).toBe(false);
    expect(isPrivatePath("/m/0123456789abcdef0123456789abcdef")).toBe(false);
    expect(isPrivatePath("/pedido/0123456789abcdef0123456789abcdef")).toBe(
      false,
    );
    expect(isPrivatePath("/comandas")).toBe(true);
    expect(isPrivatePath("/productos/menu")).toBe(true);
    expect(isPrivatePath("/inicio-falso")).toBe(false);
  });
});

describe("sanitizeNextPath", () => {
  it("acepta rutas privadas propias, con query", () => {
    expect(sanitizeNextPath("/inicio")).toBe("/inicio");
    expect(sanitizeNextPath("/configuracion?x=1")).toBe("/configuracion?x=1");
  });

  it("descarta open redirects y rutas no privadas", () => {
    for (const raw of [
      "https://evil.example/inicio",
      "//evil.example/inicio",
      "/\\evil.example",
      "javascript:alert(1)",
      "/acceso",
      "/",
      "inicio",
      "",
    ]) {
      expect(sanitizeNextPath(raw), raw).toBeNull();
    }
    expect(sanitizeNextPath(null)).toBeNull();
    expect(sanitizeNextPath(undefined)).toBeNull();
  });
});

describe("saleOrigin", () => {
  it("conserva el mostrador para volver a esa pantalla", () => {
    expect(saleOrigin("mostrador")).toBe("mostrador");
    expect(salePath("3f2b8c1e-0000-4000-8000-000000000001", "mostrador")).toBe(
      "/ventas/3f2b8c1e-0000-4000-8000-000000000001?desde=mostrador",
    );
  });

  it("un origen desconocido vuelve a Ventas", () => {
    expect(saleOrigin("otro")).toBe("ventas");
    expect(saleOrigin(undefined)).toBe("ventas");
  });
});

describe("destinationAfterSwitch", () => {
  it("desde un cobro o un detalle abre Inicio", () => {
    expect(destinationAfterSwitch("/cobro/confirmar")).toBe("/inicio");
    expect(
      destinationAfterSwitch("/cobro/3f2b8c1e-0000-4000-8000-000000000001"),
    ).toBe("/inicio");
    expect(
      destinationAfterSwitch(
        "/ventas/3f2b8c1e-0000-4000-8000-000000000001?desde=ventas",
      ),
    ).toBe("/inicio");
  });

  it("conserva Inicio, Ventas, Configuración y Mostrador", () => {
    expect(destinationAfterSwitch("/ventas?estado=waiting_payment")).toBe(
      "/ventas?estado=waiting_payment",
    );
    expect(destinationAfterSwitch("/configuracion")).toBe("/configuracion");
    expect(destinationAfterSwitch("/mostrador")).toBe("/mostrador");
    expect(destinationAfterSwitch("/inicio")).toBe("/inicio");
  });

  it("un destino ajeno abre Inicio", () => {
    expect(destinationAfterSwitch("https://evil.example/inicio")).toBe(
      "/inicio",
    );
    expect(destinationAfterSwitch(null)).toBe("/inicio");
  });

  it("la lista recuerda el origen solo si es una ruta privada", () => {
    expect(businessesPath("/ventas")).toBe("/negocios?desde=%2Fventas");
    expect(newBusinessPath("/configuracion")).toBe(
      "/negocios/nuevo?desde=%2Fconfiguracion",
    );
    expect(businessesPath("https://evil.example")).toBe("/negocios");
  });
});

describe("loginUrl", () => {
  it("construye la URL con motivo y destino saneado", () => {
    expect(loginUrl()).toBe("/acceso");
    expect(loginUrl({ reason: "sesion-expirada", next: "/inicio" })).toBe(
      "/acceso?motivo=sesion-expirada&siguiente=%2Finicio",
    );
    expect(loginUrl({ next: "https://evil.example" })).toBe("/acceso");
  });
});
