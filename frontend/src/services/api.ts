import type { Session, ApiCall } from "../types";
const base = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(base + path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed");
  return data as T;
}
export function authenticate(
  register: boolean,
  data: { name: string; email: string; password: string },
) {
  return request<Session>(`/auth/${register ? "register" : "login"}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}
export function createApi(token: string): ApiCall {
  return <T>(path: string, options: RequestInit = {}) =>
    request<T>(path, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    });
}
