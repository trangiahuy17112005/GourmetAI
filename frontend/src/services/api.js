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

// Request interceptor to add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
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
                if (!refreshRequest) {
                    refreshRequest = refreshClient.post('/auth/refresh', {});
                }

                const refreshResponse = await refreshRequest;
                const nextToken = refreshResponse.data?.data?.token;
                const nextUser = refreshResponse.data?.data?.user;

                if (!nextToken) {
                    throw new Error('No refreshed token returned');
                }

                localStorage.setItem('token', nextToken);
                if (nextUser) {
                    localStorage.setItem('user', JSON.stringify(nextUser));
                }

                originalRequest.headers.Authorization = `Bearer ${nextToken}`;
                return api(originalRequest);
            } catch (refreshError) {
                localStorage.removeItem('token');
                localStorage.removeItem('user');
                window.location.href = '/login';
                return Promise.reject(refreshError);
            } finally {
                refreshRequest = null;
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
