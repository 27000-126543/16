import { useUserStore } from '../stores/userStore';

export interface ApiError {
  message: string;
  status: number;
  data?: unknown;
}

export interface RequestOptions extends RequestInit {
  params?: Record<string, unknown>;
  blob?: boolean;
}

const BASE_URL = '/api';

function buildUrl(url: string, params?: Record<string, unknown>): string {
  let fullUrl = url.startsWith('http') ? url : `${BASE_URL}${url}`;
  if (params) {
    const searchParams = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      fullUrl += `?${queryString}`;
    }
  }
  return fullUrl;
}

async function parseResponse<T>(response: Response, blob = false): Promise<T> {
  if (response.status === 204) {
    return undefined as T;
  }
  if (blob) {
    return (await response.blob()) as unknown as T;
  }
  const contentType = response.headers.get('content-type');
  if (contentType && contentType.includes('application/json')) {
    return (await response.json()) as T;
  }
  return (await response.text()) as unknown as T;
}

async function request<T = unknown>(url: string, options: RequestOptions = {}): Promise<T> {
  const { params, blob, headers, ...rest } = options;

  const fullUrl = buildUrl(url, params);

  const userStore = useUserStore.getState();
  const user = userStore.user;

  const finalHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  if (user && (user as unknown as { token?: string }).token) {
    finalHeaders['Authorization'] = `Bearer ${(user as unknown as { token: string }).token}`;
  }

  try {
    const response = await fetch(fullUrl, {
      credentials: 'include',
      ...rest,
      headers: finalHeaders,
    });

    if (response.status === 401) {
      useUserStore.getState().logout();
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
      const error: ApiError = {
        message: 'Unauthorized',
        status: 401,
      };
      throw error;
    }

    const data = await parseResponse<T>(response, blob);

    if (!response.ok) {
      const errorData = data as unknown as { message?: string };
      const error: ApiError = {
        message: errorData?.message || response.statusText || 'Request failed',
        status: response.status,
        data,
      };
      throw error;
    }

    return data;
  } catch (err) {
    if ((err as ApiError).status) {
      throw err;
    }
    const error: ApiError = {
      message: (err as Error).message || 'Network error',
      status: 0,
    };
    throw error;
  }
}

export function get<T = unknown>(url: string, options: RequestOptions = {}): Promise<T> {
  return request<T>(url, { ...options, method: 'GET' });
}

export function post<T = unknown>(url: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  return request<T>(url, {
    ...options,
    method: 'POST',
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function put<T = unknown>(url: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
  return request<T>(url, {
    ...options,
    method: 'PUT',
    body: body ? JSON.stringify(body) : undefined,
  });
}

export function del<T = unknown>(url: string, options: RequestOptions = {}): Promise<T> {
  return request<T>(url, { ...options, method: 'DELETE' });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}

export default {
  request,
  get,
  post,
  put,
  delete: del,
};
