import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError } from "@/lib/api";

describe("central API client", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("sends a typed JSON POST and returns the backend response", async () => {
    const responseBody = { points: [{ id: 0, t: 0.2, x: -0.1 }] };
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify(responseBody), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("window", { setTimeout, clearTimeout });

    const payload = { expected_points: 2, duration: 1, seed: 12 };
    const result = await api.simulate("simulation", payload);

    expect(result).toEqual(responseBody);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0][0]).toBe("http://127.0.0.1:8000/api/v1/simulation");
    expect(fetchMock.mock.calls[0][1].body).toBe(JSON.stringify(payload));
  });

  it("surfaces API errors and does not retry computational POST requests", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ detail: "point limit exceeded" }), {
        status: 422,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("window", { setTimeout, clearTimeout });

    await expect(api.simulate("simulation", { expected_points: 301, duration: 1, seed: 12 })).rejects.toMatchObject({
      name: "ApiError",
      message: "point limit exceeded",
      status: 422,
    } satisfies Partial<ApiError>);
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("reports invalid JSON responses separately from network failures", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response("{invalid", {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("window", { setTimeout, clearTimeout });

    await expect(api.simulate("simulation", { expected_points: 2, duration: 1, seed: 12 }))
      .rejects.toMatchObject({
        name: "ApiError",
        message: "The research API returned invalid JSON.",
      });
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it("retries a transient health GET once", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("temporary network issue"))
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ status: "ok" }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal("window", { setTimeout, clearTimeout });

    await expect(api.health()).resolves.toEqual({ status: "ok" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
