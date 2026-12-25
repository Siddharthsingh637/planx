import type { HealthResponse } from "@planx/types";

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly code?: string) {
    super(message);
    this.name = "ApiError";
  }
}

export function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

export async function apiRequest(
  path: string,
  options: RequestInit = {},
  csrf?: string,
): Promise<Response> {
  const headers = new Headers(options.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");
  if (options.body) headers.set("Content-Type", "application/json");
  if (csrf) headers.set("X-CSRF-Token", csrf);
  let response: Response;
  try {
    response = await fetch(apiUrl(path), { ...options, headers, credentials: "include", cache: "no-store" });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiError(0, "Could not connect to PlanX. Try again when the API is available.");
  }
  if (!response.ok) {
    const body: unknown = await response.json().catch(() => null);
    if (body && typeof body === "object" && "error" in body) {
      const error = body.error;
      if (error && typeof error === "object" && "message" in error && typeof error.message === "string") {
        throw new ApiError(response.status, error.message, "code" in error && typeof error.code === "string" ? error.code : undefined);
      }
    }
    throw new ApiError(response.status, "PlanX could not complete the request.");
  }
  return response;
}

export async function apiJson<T>(path: string, options?: RequestInit, csrf?: string): Promise<T> {
  const response = await apiRequest(path, options, csrf);
  return (response.status === 204 ? undefined : await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return apiJson<HealthResponse>("/health");
}
