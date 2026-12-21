import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoiceAnnouncementsSwitch } from "@/components/settings/voice-announcements-switch";

function jsonResponse(body: unknown, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  };
}

describe("VoiceAnnouncementsSwitch", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("muestra la etiqueta, la ayuda exacta y el estado inicial", () => {
    render(<VoiceAnnouncementsSwitch initialEnabled />);

    const toggle = screen.getByRole("switch", { name: "Anunciar pagos" });
    expect(toggle).toBeChecked();
    expect(screen.getByText("El aviso visual siempre aparece.")).toBeVisible();
  });

  it("persiste el cambio en /api/preferences", async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ voiceAnnouncementsEnabled: false }));
    vi.stubGlobal("fetch", fetchMock);
    render(<VoiceAnnouncementsSwitch initialEnabled />);

    const toggle = screen.getByRole("switch", { name: "Anunciar pagos" });
    await user.click(toggle);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledOnce());
    expect(fetchMock).toHaveBeenCalledWith("/api/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ voiceAnnouncementsEnabled: false }),
    });
    await waitFor(() => expect(toggle).not.toBeChecked());
  });

  it("revierte el interruptor y avisa si falla el guardado", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    render(<VoiceAnnouncementsSwitch initialEnabled />);

    const toggle = screen.getByRole("switch", { name: "Anunciar pagos" });
    await user.click(toggle);

    expect(
      await screen.findByText(/no pudimos guardar tu preferencia/i),
    ).toBeInTheDocument();
    expect(toggle).toBeChecked();
  });
});
