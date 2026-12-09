import { API_BASE_URL } from "@/lib/config";
import type { ApiPath, ApiRequestPayload, ApiResponse } from "@/lib/types";
import type { components } from "@/lib/openapi";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

type RequestOptions = {
  signal?: AbortSignal;
  timeoutMs?: number;
};

async function request<T>(
  path: string,
  init: RequestInit,
  options: RequestOptions = {},
): Promise<T> {
  if (!API_BASE_URL) {
    throw new ApiError("NEXT_PUBLIC_API_URL is not configured for this deployment.");
  }
  const controller = new AbortController();
  const timeout = window.setTimeout(
    () => controller.abort(new DOMException("Request timed out", "TimeoutError")),
    options.timeoutMs ?? 30_000,
  );
  const abort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener("abort", abort, { once: true });

  try {
    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      signal: controller.signal,
      headers,
    });
    if (!response.ok) {
      let detail = `API request failed (${response.status})`;
      try {
        const body = (await response.json()) as { detail?: unknown };
        if (typeof body.detail === "string") detail = body.detail;
      } catch {
        // Keep the HTTP status message when the server does not return JSON.
      }
      throw new ApiError(detail, response.status);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (controller.signal.aborted) {
      const reason = controller.signal.reason;
      throw new ApiError(
        reason instanceof Error && reason.name === "TimeoutError"
          ? "The API request timed out. Try fewer points or retry."
          : "The request was cancelled.",
      );
    }
    if (error instanceof SyntaxError) {
      throw new ApiError("The research API returned invalid JSON.");
    }
    if (error instanceof TypeError) {
      throw new ApiError("Could not reach the research API. Check that the backend is running.");
    }
    if (error instanceof Error) {
      throw new ApiError(`The research API request failed: ${error.message}`);
    }
    throw new ApiError("The research API request failed unexpectedly.");
  } finally {
    window.clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abort);
  }
}

export const api = {
  health: async (signal?: AbortSignal) => {
    try {
      return await request<components["schemas"]["HealthResponse"]>("/api/health", { method: "GET" }, { signal, timeoutMs: 5_000 });
    } catch (error) {
      if (signal?.aborted) throw error;
      return request<components["schemas"]["HealthResponse"]>("/api/health", { method: "GET" }, { signal, timeoutMs: 5_000 });
    }
  },
  simulate: <P extends ApiPath>(path: P, payload: ApiRequestPayload<P>, signal?: AbortSignal) =>
    request<ApiResponse<P>>(`/api/v1/${path}`, { method: "POST", body: JSON.stringify(payload) }, { signal }),
};
