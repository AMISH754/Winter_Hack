export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://127.0.0.1:3000';
const TOKEN_STORAGE_KEY = 'blanket_run_session_token';

export interface ApiResponse<T> {
  ok: boolean;
  data?: T;
  code?: string;
  error?: string;
  details?: unknown;
}

export function getStoredToken(): string | null {
  try {
    return window.sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors in restricted contexts
  }
}

export async function apiRequest<T>(
  method: string,
  path: string,
  body?: unknown,
  explicitToken?: string | null
): Promise<{ status: number; payload: ApiResponse<T> }> {
  const token = explicitToken !== undefined ? explicitToken : getStoredToken();
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const payload = (await res.json()) as ApiResponse<T>;
  return { status: res.status, payload };
}
