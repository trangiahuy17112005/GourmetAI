import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';
const API_URL = rawApiUrl.endsWith('/api') ? rawApiUrl : `${rawApiUrl.replace(/\/$/, '')}/api`;
let refreshRequest = null;

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

const refreshClient = axios.create({
    baseURL: API_URL,
    withCredentials: true,
    headers: {
        'Content-Type': 'application/json',
    },
});

const decodeJwtExpiry = (token) => {
    try {
        const payload = token.split('.')[1];
        const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
        const decoded = JSON.parse(atob(normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')));
        return decoded.exp ? decoded.exp * 1000 : null;
    } catch {
        return null;
    }
};

const refreshAccessToken = async () => {
    if (!refreshRequest) {
        refreshRequest = refreshClient.post('/auth/refresh', {}).then((response) => {
            const nextToken = response.data?.data?.token;
            const nextUser = response.data?.data?.user;
            if (!nextToken) throw new Error('No refreshed token returned');

            localStorage.setItem('token', nextToken);
            if (nextUser) localStorage.setItem('user', JSON.stringify(nextUser));
            return nextToken;
        }).finally(() => {
            refreshRequest = null;
        });
    }
    return refreshRequest;
};

// Request interceptor to add auth token
api.interceptors.request.use(
    async (config) => {
        const isAuthEndpoint = config.url?.includes('/auth/login') ||
            config.url?.includes('/auth/signup') ||
            config.url?.includes('/auth/refresh') ||
            config.url?.includes('/auth/oauth/exchange');
        if (isAuthEndpoint) return config;

        let token = localStorage.getItem('token');
        const expiry = token ? decodeJwtExpiry(token) : null;
        if (!token || (expiry !== null && expiry - Date.now() < 30 * 1000)) {
            try {
                token = await refreshAccessToken();
            } catch (refreshError) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login';
                throw refreshError;
            }
        }

        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;
        const status = error.response?.status;
        const isAuthEndpoint = originalRequest?.url?.includes('/auth/login') ||
            originalRequest?.url?.includes('/auth/signup') ||
            originalRequest?.url?.includes('/auth/refresh') ||
            originalRequest?.url?.includes('/auth/oauth/exchange');

        // Don't intercept auth endpoint errors - let them bubble up
        if (isAuthEndpoint) {
            return Promise.reject(error);
        }

        if (status === 401 && !originalRequest?._retry) {
            originalRequest._retry = true;

            try {
                const nextToken = await refreshAccessToken();
                originalRequest.headers.Authorization = `Bearer ${nextToken}`;
                return api(originalRequest);
            } catch (refreshError) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login';
                return Promise.reject(refreshError);
            }
        }

        if (status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            window.location.href = '/login';
        }

        return Promise.reject(error);
    }
);

export { API_URL };
export default api;
