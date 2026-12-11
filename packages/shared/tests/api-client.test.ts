import { describe, expect, it, vi } from "vitest";
import {
  ApiClient,
  ApiError,
  MemoryTokenStorage,
  SortDirection,
} from "../src/index.js";

function jsonResponse(body: unknown, status = 200, statusText = "OK"): Response {
  return new Response(JSON.stringify(body), {
    status,
    statusText,
    headers: { "Content-Type": "application/json" },
  });
}

describe("ApiClient", () => {
  it("normalizes baseUrl and supports runtime baseUrl updates", async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ ok: true }));
    const client = new ApiClient({
      baseUrl: "http://localhost:8080///",
      fetchImpl: fetchMock,
    });

    expect(client.baseUrl).toBe("http://localhost:8080");
    await client.get("/api/v1/health/");
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/api/v1/health/",
      expect.objectContaining({ method: "GET" }),
    );

    client.baseUrl = "https://api.example.com/";
    expect(client.baseUrl).toBe("https://api.example.com");
    await client.get("api/v1/health/");
    expect(fetchMock).toHaveBeenLastCalledWith(
      "https://api.example.com/api/v1/health/",
      expect.objectContaining({ method: "GET" }),
    );
  });

  it("serializes query params while omitting undefined and null values", () => {
    const client = new ApiClient({ baseUrl: "http://localhost:8080" });
    const url = client.buildUrl("/api/v1/users/admin/", {
      page: 2,
      limit: 20,
      order_by: "id",
      sort_by: SortDirection.DESC,
      search: undefined,
      extra: null,
    });

    expect(url).toBe(
      "http://localhost:8080/api/v1/users/admin/?page=2&limit=20&order_by=id&sort_by=DESC",
    );
  });

  it("attaches Bearer token from TokenStorage unless skipAuth is set", async () => {
    const storage = new MemoryTokenStorage();
    storage.setTokens({ access: "access-123", refresh: "refresh-456" });

    const fetchMock = vi.fn<typeof fetch>(async () => jsonResponse({ id: 1 }));
    const client = new ApiClient({
      baseUrl: "http://localhost:8080",
      tokenStorage: storage,
      fetchImpl: fetchMock,
    });

    await client.get("/api/v1/users/me/");
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: "Bearer access-123",
    });

    await client.post(
      "/api/v1/auth/register/",
      { email: "a@b.com" },
      { skipAuth: true },
    );
    expect(fetchMock.mock.calls[1]?.[1]?.headers).toEqual({
      "Content-Type": "application/json",
    });
  });

  it("refreshes expired access token once across concurrent 401 responses", async () => {
    const storage = new MemoryTokenStorage();
    storage.setTokens({ access: "expired-access", refresh: "valid-refresh" });

    let refreshCalls = 0;
    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url.endsWith("/api/v1/auth/refresh/")) {
        refreshCalls += 1;
        return jsonResponse({ access: "fresh-access" });
      }

      const authHeader = (init?.headers as Record<string, string>)?.Authorization;
      if (authHeader === "Bearer expired-access") {
        return jsonResponse({ error: "Token expired" }, 401, "Unauthorized");
      }

      return jsonResponse({ url, token: authHeader });
    });

    const client = new ApiClient({
      baseUrl: "http://localhost:8080",
      tokenStorage: storage,
      fetchImpl: fetchMock,
    });

    const [resA, resB] = await Promise.all([
      client.get<{ url: string; token: string }>("/api/v1/users/me/"),
      client.get<{ url: string; token: string }>("/api/v1/cars/"),
    ]);

    expect(refreshCalls).toBe(1);
    expect(resA.token).toBe("Bearer fresh-access");
    expect(resB.token).toBe("Bearer fresh-access");
    expect(storage.getTokens()).toEqual({
      access: "fresh-access",
      refresh: "valid-refresh",
    });
  });

  it("clears tokens and notifies onUnauthorized when refresh fails", async () => {
    const storage = new MemoryTokenStorage();
    storage.setTokens({ access: "expired", refresh: "bad-refresh" });
    const onUnauthorized = vi.fn();

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url.endsWith("/api/v1/auth/refresh/")) {
        return jsonResponse({ error: "Invalid refresh" }, 401, "Unauthorized");
      }
      return jsonResponse({ error: "Unauthorized" }, 401, "Unauthorized");
    });

    const client = new ApiClient({
      baseUrl: "http://localhost:8080",
      tokenStorage: storage,
      fetchImpl: fetchMock,
      onUnauthorized,
    });

    await expect(client.get("/api/v1/users/me/")).rejects.toBeInstanceOf(ApiError);
    expect(storage.getTokens()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it("does not attempt token refresh on login 401 responses", async () => {
    const storage = new MemoryTokenStorage();
    storage.setTokens({ access: "old", refresh: "old-refresh" });

    const fetchMock = vi.fn<typeof fetch>(async () =>
      jsonResponse({ error: "Invalid credentials" }, 401, "Unauthorized"),
    );

    const client = new ApiClient({
      baseUrl: "http://localhost:8080",
      tokenStorage: storage,
      fetchImpl: fetchMock,
    });

    await expect(
      client.post("/api/v1/auth/login/", { email: "a@b.com", password: "wrong" }),
    ).rejects.toMatchObject({
      status: 401,
      message: "Invalid credentials",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("parses structured ApiError details and handles 204 No Content", async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        jsonResponse(
          {
            error: "Validation failed",
            details: { license_plate: ["Already registered"] },
          },
          400,
          "Bad Request",
        ),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));

    const client = new ApiClient({
      baseUrl: "http://localhost:8080",
      fetchImpl: fetchMock,
    });

    try {
      await client.post("/api/v1/cars/", {});
      expect.unreachable("Expected ApiError to be thrown");
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError);
      const apiErr = err as ApiError;
      expect(apiErr.status).toBe(400);
      expect(apiErr.message).toBe("Validation failed");
      expect(apiErr.details).toEqual({
        license_plate: ["Already registered"],
      });
    }

    const empty = await client.delete("/api/v1/cars/1/");
    expect(empty).toBeUndefined();
  });
});
