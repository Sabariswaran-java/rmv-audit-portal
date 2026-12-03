export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080")
  .trim()
  .replace(/\/+$/, "");

export function apiUrl(path: string) {
  return `${API_BASE_URL}${path}`;
}

export async function fetchApiResponse(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (!headers.has("Accept")) headers.set("Accept", "application/json");

  try {
    return await fetch(apiUrl(path), {
      ...init,
      headers,
      cache: init.cache ?? "no-store"
    });
  } catch (cause) {
    if (cause instanceof TypeError) {
      throw new Error(
        `Cannot reach the backend API at ${API_BASE_URL}. Confirm Spring Boot and PostgreSQL are available, and that PORTAL_ALLOWED_ORIGIN includes this frontend.`,
        { cause }
      );
    }
    throw cause;
  }
}

export async function fetchApi<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetchApiResponse(path, { signal });
  if (!response.ok) throw new Error(`API request failed (${response.status})`);
  return response.json() as Promise<T>;
}
