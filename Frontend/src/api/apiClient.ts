import axios from 'axios';

/**
 * Automatically resolves the API Base URL for BOTH Local and Live environments:
 * 1. Checks VITE_API_URL / VITE_API_BASE_URL if explicitly supplied.
 * 2. In browser runtime, auto-detects localhost/127.0.0.1 to connect to the local .NET API (http://localhost:5225).
 * 3. On production (nexora.winpritam.dev or other non-localhost domains), connects to the live production API (https://nexora.winpritam.dev).
 */
const resolveApiBaseUrl = (): string => {
  const envUrl = (import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || '').trim();

  if (typeof window !== 'undefined') {
    const hostname = window.location.hostname;
    // Local development mode: browser is on localhost or loopback
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      // If an explicit localhost URL was passed in env, use it; otherwise default to local .NET API
      return envUrl.includes('localhost') ? envUrl : 'http://localhost:5225';
    }

    // Live production mode
    if (hostname.includes('winpritam.dev') || !hostname.includes('localhost')) {
      return envUrl.startsWith('http') && !envUrl.includes('localhost')
        ? envUrl
        : 'https://nexora.winpritam.dev';
    }
  }

  // Fallback for build / SSR
  return envUrl || 'https://nexora.winpritam.dev';
};

const API_BASE_URL = resolveApiBaseUrl();

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper to safely extract user-friendly error messages from API responses
export const extractErrorMessage = (err: any): string => {
  if (err?.response?.data) {
    const data = err.response.data;
    if (typeof data === 'string') return data;
    if (data.message) return data.message;
    if (data.error) return data.error;
    if (data.title) return data.title;
    if (data.errors && typeof data.errors === 'object') {
      const messages: string[] = [];
      for (const key in data.errors) {
        if (Array.isArray(data.errors[key])) {
          messages.push(...data.errors[key]);
        }
      }
      if (messages.length > 0) return messages.join('; ');
    }
  }
  return err?.message || 'An unexpected error occurred. Please try again.';
};

// Attach Bearer token from localStorage to every request & fix FormData content-type
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('autojob_token');
  if (token && token !== 'undefined' && token !== 'null' && token.includes('.') && config.headers) {
    if (typeof config.headers.set === 'function') {
      config.headers.set('Authorization', `Bearer ${token}`);
    } else {
      config.headers['Authorization'] = `Bearer ${token}`;
    }
  }
  if (config.data instanceof FormData && config.headers) {
    if (typeof config.headers.delete === 'function') {
      config.headers.delete('Content-Type');
    } else {
      delete config.headers['Content-Type'];
    }
  }
  return config;
}, (error) => Promise.reject(error));

// Handle response and automatic live fallback if local backend is offline
apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    // Automatic failover: If local backend is unreachable (Network Error / connection refused), fail over to live server
    if (
      (!error.response || error.code === 'ERR_NETWORK' || error.message === 'Network Error') &&
      originalRequest &&
      !originalRequest._retryWithLive &&
      (originalRequest.baseURL?.includes('localhost') || originalRequest.baseURL?.includes('127.0.0.1'))
    ) {
      originalRequest._retryWithLive = true;
      console.warn('[apiClient] Local backend (localhost:5225) unreachable. Automatically falling over to live server (https://nexora.winpritam.dev)...');
      originalRequest.baseURL = 'https://nexora.winpritam.dev';
      return axios(originalRequest);
    }

    if (error.response && error.response.status === 401) {
      console.warn('API returned 401 Unauthorized:', error.config?.url);
    }
    return Promise.reject(error);
  }
);
