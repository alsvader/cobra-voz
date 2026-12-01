import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { PendingChargeNotice } from "@/components/charge/pending-charge-notice";

describe("PendingChargeNotice", () => {
  it("abre Ventas filtrada y no elige un cobro", () => {
    render(<PendingChargeNotice />);

    expect(screen.getByText("Cobros pendientes")).toBeInTheDocument();
    expect(
      screen.getByText("Hay cobros que siguen esperando el pago."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/CV-/)).not.toBeInTheDocument();
    expect(screen.queryByText(/pago recibido/i)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ver en Ventas" })).toHaveAttribute(
      "href",
      "/ventas?estado=waiting_payment",
    );
  });
});
