import { ApiError } from "./errors";

// src/api/client.ts
export const API_URL = import.meta.env.VITE_API_URL as string;

function getToken(): string | null {
  return localStorage.getItem("token");
}

let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers ?? {}),
    },
  });

  const text = await res.text();

  if (!res.ok) {
    const data = safeParse(text) ?? {};
    if (res.status === 401) onUnauthorized?.();
    throw new ApiError(data.message || "Request failed", res.status);
  }

  if (!text) return undefined as T;

  const data = safeParse(text);
  if (data === null) throw new ApiError("Invalid JSON in response", res.status);

  return data as T;
}

function safeParse(text: string): any | null {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
