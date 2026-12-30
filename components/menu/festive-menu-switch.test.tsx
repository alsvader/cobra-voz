import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { FestiveMenuSwitch } from "./festive-menu-switch";

afterEach(() => vi.unstubAllGlobals());

it("guarda la activación y desactivación", async () => {
  const fetchMock = vi
    .fn()
    .mockResolvedValueOnce({ ok: true, json: async () => ({ enabled: true }) })
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({ enabled: false }),
    });
  vi.stubGlobal("fetch", fetchMock);
  const user = userEvent.setup();
  render(<FestiveMenuSwitch initialEnabled={false} />);
  const toggle = screen.getByRole("switch", { name: "Diseño festivo" });
  await user.click(toggle);
  await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "true"));
  await waitFor(() => expect(toggle).toBeEnabled());
  await user.click(toggle);
  await waitFor(() => expect(toggle).toHaveAttribute("aria-checked", "false"));
  expect(fetchMock).toHaveBeenLastCalledWith(
    "/api/configuracion/menu-festivo",
    expect.objectContaining({ body: JSON.stringify({ enabled: false }) }),
  );
});

it("revierte el cambio si no se puede guardar", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("red")));
  const user = userEvent.setup();
  render(<FestiveMenuSwitch initialEnabled={false} />);
  const toggle = screen.getByRole("switch", { name: "Diseño festivo" });
  await user.click(toggle);
  expect(await screen.findByText("No se guardó")).toBeInTheDocument();
  expect(toggle).toHaveAttribute("aria-checked", "false");
});
