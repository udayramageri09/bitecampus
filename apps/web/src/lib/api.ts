export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const error = body?.error;
    throw new ApiError(error?.code ?? "UNKNOWN", error?.message ?? "Request failed", res.status);
  }
  return body as T;
}

export interface LoginResponse {
  user: { id: string; email: string; displayName: string };
  roles: string[];
  permissions: string[];
  student: { id: string; status: string } | null;
}

export function signInWithCredential(credential: string): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/google", {
    method: "POST",
    body: JSON.stringify({ credential }),
  });
}

export function demoLogin(role: string): Promise<LoginResponse> {
  return request<LoginResponse>("/auth/demo-login", {
    method: "POST",
    body: JSON.stringify({ role }),
  });
}

export interface MeResponse {
  user: { id: string; email: string; displayName: string };
  roles: string[];
  permissions: string[];
  student: { id: string; status: string } | null;
}

export function getMe(): Promise<MeResponse> {
  return request<MeResponse>("/me");
}

export async function signOut(): Promise<void> {
  const { csrfToken } = await request<{ csrfToken: string }>("/auth/csrf");
  await request<void>("/auth/logout", { method: "POST", headers: { "X-CSRF-Token": csrfToken } });
}
