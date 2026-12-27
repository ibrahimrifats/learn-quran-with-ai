import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { rpcMock, revokeAppleMock, guardMock } = vi.hoisted(() => ({
  rpcMock: vi.fn(),
  revokeAppleMock: vi.fn(),
  guardMock: vi.fn(),
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn(() => ({ rpc: rpcMock })),
}));

vi.mock("@/lib/supabase/admin", () => ({
  getAdminSupabase: vi.fn(() => ({})),
}));

vi.mock("@/lib/supabase/config", () => ({
  supabaseConfig: { url: "https://example.supabase.co", publishableKey: "pub_key" },
}));

vi.mock("@/lib/mobile/mobile-guard", async () => {
  const actual = await vi.importActual<typeof import("@/lib/mobile/mobile-guard")>(
    "@/lib/mobile/mobile-guard",
  );
  return {
    ...actual,
    createSupabaseMobileDeps: vi.fn(() => ({})),
    guardMobileRequest: guardMock,
  };
});

vi.mock("@/lib/mobile/apple-token", () => ({
  revokeAppleAuthorization: revokeAppleMock,
}));

import { POST } from "./route";

function makeRequest(body?: string) {
  return new NextRequest("https://learnquranwithai.org/api/mobile/v1/me/delete", {
    method: "POST",
    headers: body !== undefined ? { "content-type": "application/json" } : undefined,
    body,
  });
}

describe("POST /api/mobile/v1/me/delete", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    guardMock.mockResolvedValue({
      ok: true,
      context: { userId: "user-1", userJwt: "jwt-1" },
    });
    rpcMock.mockResolvedValue({ error: null });
    revokeAppleMock.mockResolvedValue(true);
  });

  it("deletes without calling Apple when the body is empty or has no code", async () => {
    for (const body of [undefined, "", "{}"]) {
      const response = await POST(makeRequest(body));
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({ deleted: true });
    }

    expect(revokeAppleMock).not.toHaveBeenCalled();
    expect(rpcMock).toHaveBeenCalledTimes(3);
    expect(rpcMock).toHaveBeenCalledWith("delete_my_account");
  });

  it("revokes the Apple authorization code before calling delete_my_account", async () => {
    const order: string[] = [];
    revokeAppleMock.mockImplementation(async (code: string) => {
      order.push(`revoke:${code}`);
      return true;
    });
    rpcMock.mockImplementation(async (fn: string) => {
      order.push(`rpc:${fn}`);
      return { error: null };
    });

    const response = await POST(makeRequest(JSON.stringify({ apple_authorization_code: "apple-code-1" })));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ deleted: true });
    expect(order).toEqual(["revoke:apple-code-1", "rpc:delete_my_account"]);
  });

  it("still deletes the account when Apple revocation fails", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    revokeAppleMock.mockResolvedValue(false);

    const response = await POST(makeRequest(JSON.stringify({ apple_authorization_code: "secret-code-123" })));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ deleted: true });
    expect(revokeAppleMock).toHaveBeenCalledWith("secret-code-123");
    expect(rpcMock).toHaveBeenCalledWith("delete_my_account");
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(String(warnSpy.mock.calls[0]?.[0] ?? "")).not.toContain("secret-code-123");
    warnSpy.mockRestore();
  });

  it("rejects an empty or overly long apple_authorization_code", async () => {
    const emptyResponse = await POST(makeRequest(JSON.stringify({ apple_authorization_code: "" })));
    expect(emptyResponse.status).toBe(400);

    const longResponse = await POST(
      makeRequest(JSON.stringify({ apple_authorization_code: "a".repeat(1025) })),
    );
    expect(longResponse.status).toBe(400);

    expect(revokeAppleMock).not.toHaveBeenCalled();
    expect(rpcMock).not.toHaveBeenCalled();
  });
});
