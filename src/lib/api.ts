import axios from 'axios';

const envBaseUrl =
  (import.meta as any).env?.VITE_API_BASE_URL ??
  (import.meta as any).env?.VITE_API_URL ??
  '';

export const API_BASE_URL = (envBaseUrl || 'http://localhost:8000/api/v1').replace(/\/$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

export function getApiErrorMessage(error: unknown): string {
  if (!isRecord(error)) return 'Something went wrong';

  const response = error.response as unknown;
  if (isRecord(response)) {
    const data = response.data as unknown;
    if (typeof data === 'string' && data.trim()) return data;
    if (isRecord(data)) {
      const detail = data.detail;
      if (typeof detail === 'string' && detail.trim()) return detail;
      if (Array.isArray(detail)) {
        const first = detail[0] as unknown;
        if (isRecord(first) && typeof first.msg === 'string' && first.msg.trim()) return first.msg;
      }
      if (typeof data.message === 'string' && data.message.trim()) return data.message;
      if (typeof data.error === 'string' && data.error.trim()) return data.error;
    }
  }

  const message = error.message;
  if (typeof message === 'string' && message.trim()) return message;
  return 'Something went wrong';
}

// Request interceptor - add token to headers
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('authToken') ?? localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor - handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Unauthorized - clear token and redirect to login
      localStorage.removeItem('authToken');
      localStorage.removeItem('auth_token');
      localStorage.removeItem('auth_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
