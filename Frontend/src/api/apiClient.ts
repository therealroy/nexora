import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL || 'https://nexora.winpritam.dev';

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

// Handle 401 Unauthorized response
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('API returned 401 Unauthorized:', error.config?.url);
    }
    return Promise.reject(error);
  }
);
