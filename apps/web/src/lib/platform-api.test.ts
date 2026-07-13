import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearDemoSession, saveDemoSession } from "./auth-session";
import { getAdminOverview } from "./platform-api";

describe("platform API session propagation", () => {
  beforeEach(() => {
    clearDemoSession();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({})
      })
    );
  });

  afterEach(() => {
    clearDemoSession();
    vi.unstubAllGlobals();
  });

  it("envia o token emitido pelo servidor no Authorization", async () => {
    saveDemoSession({
      token: "server-issued-token",
      email: "admin@example.com",
      fullName: "Admin",
      role: "platform_admin",
      nextRoute: "/admin"
    });

    await getAdminOverview();

    expect(fetch).toHaveBeenCalledWith(
      "/api/admin/overview",
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: "Bearer server-issued-token"
        })
      })
    );
  });

  it("nao fabrica Authorization quando nao ha token de sessao", async () => {
    await getAdminOverview();

    expect(fetch).toHaveBeenCalledWith(
      "/api/admin/overview",
      expect.objectContaining({
        headers: expect.not.objectContaining({ Authorization: expect.anything() })
      })
    );
  });
});
