import axios from 'axios';

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';
const API_BASE_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl}/api`;

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 60000,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor — inject JWT token
api.interceptors.request.use(
  (config) => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('drinkit_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor — handle token refresh on 401
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value: unknown) => void;
  reject: (reason?: unknown) => void;
}> = [];

const processQueue = (error: unknown | null, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (!originalRequest) return Promise.reject(error);

    const isAuthEndpoint =
      typeof originalRequest.url === 'string' &&
      (originalRequest.url.includes('/auth/login') ||
       originalRequest.url.includes('/auth/register') ||
       originalRequest.url.includes('/auth/refresh') ||
       originalRequest.url.includes('/auth/logout'));

    // If 401, not already retried, and not an auth endpoint
    if (error.response?.status === 401 && !originalRequest._retry && !isAuthEndpoint) {
      const storedRefresh = typeof window !== 'undefined' ? localStorage.getItem('drinkit_refresh_token') : null;

      // If no stored token and no cookie, reject cleanly without spamming /refresh
      if (!storedRefresh && typeof document !== 'undefined' && !document.cookie.includes('refreshToken')) {
        return Promise.reject(error);
      }
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => Promise.reject(err));
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const storedRefresh = typeof window !== 'undefined' ? localStorage.getItem('drinkit_refresh_token') : null;
        const { data } = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          { refreshToken: storedRefresh },
          { withCredentials: true }
        );

        const newToken = data.data.token;
        const newRefreshToken = data.data.refreshToken;
        if (typeof window !== 'undefined') {
          localStorage.setItem('drinkit_token', newToken);
          if (newRefreshToken) {
            localStorage.setItem('drinkit_refresh_token', newRefreshToken);
          }
        }

        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        // Clear auth data on refresh failure
        if (typeof window !== 'undefined') {
          localStorage.removeItem('drinkit_token');
          localStorage.removeItem('drinkit_refresh_token');
          localStorage.removeItem('drinkit_user');
        }
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
