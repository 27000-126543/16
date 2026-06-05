const BASE_URL = '/api';

export interface RequestOptions extends RequestInit {
  params?: Record<string, unknown>;
  skipAuth?: boolean;
}

function getToken(): string | null {
  try {
    const raw = localStorage.getItem('user-storage');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed.state?.token || parsed.token || null;
  } catch {
    return null;
  }
}

function buildUrl(path: string, params?: Record<string, unknown>): string {
  let url = BASE_URL + path;
  if (params && Object.keys(params).length > 0) {
    const usp = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v === undefined || v === null || v === '') continue;
      usp.append(k, String(v));
    }
    const qs = usp.toString();
    if (qs) url += '?' + qs;
  }
  return url;
}

export async function request<T = unknown>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { params, skipAuth, headers, ...rest } = options;

  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string> | undefined),
  };

  if (!skipAuth) {
    const token = getToken();
    if (token) {
      finalHeaders['Authorization'] = `Bearer ${token}`;
    }
  }

  const url = buildUrl(path, params);
  const res = await fetch(url, {
    ...rest,
    headers: finalHeaders,
  });

  if (!res.ok) {
    let msg = `Request failed: ${res.status}`;
    try {
      const err = await res.json();
      if (err?.error) msg = err.error;
    } catch {
      // ignore
    }
    throw new Error(msg);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/pdf') || contentType.includes('octet-stream')) {
    return (await res.blob()) as unknown as T;
  }

  if (res.status === 204 || contentType.length === 0) {
    return undefined as unknown as T;
  }

  return (await res.json()) as T;
}

export const api = {
  get: <T = unknown>(path: string, params?: Record<string, unknown>, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'GET', params }),
  post: <T = unknown>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'POST', body: body !== undefined ? JSON.stringify(body) : undefined }),
  put: <T = unknown>(path: string, body?: unknown, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'PUT', body: body !== undefined ? JSON.stringify(body) : undefined }),
  delete: <T = unknown>(path: string, opts?: RequestOptions) =>
    request<T>(path, { ...opts, method: 'DELETE' }),
};
