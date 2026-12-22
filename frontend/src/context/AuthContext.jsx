import { useEffect, useState } from 'react';
import api from '../services/api';
import { AuthContext } from './auth-context';

const readStoredUser = () => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    if (!token || !savedUser) return null;

    try {
        return JSON.parse(savedUser);
    } catch {
        return null;
    }
};

export const AuthProvider = ({ children }) => {
    // Initialize synchronously from storage so there is no loading flash or
    // cascading setState inside an effect.
    const [user, setUser] = useState(readStoredUser);
    const loading = false;

    useEffect(() => {
        if (!user?.id) return undefined;

        let lastActiveTime = Date.now();
        const idleLimit = 5 * 60 * 1000;
        const updateActivity = () => {
            lastActiveTime = Date.now();
        };
        const sendHeartbeat = () => {
            if (document.visibilityState !== 'visible' || Date.now() - lastActiveTime > idleLimit) {
                return;
            }

            api.post('/users/presence/heartbeat', {}).catch((error) => {
                console.error('Presence heartbeat failed:', error);
            });
        };

        const activityEvents = ['mousemove', 'keydown', 'scroll', 'click'];
        activityEvents.forEach((eventName) => {
            window.addEventListener(eventName, updateActivity, { passive: true });
        });

        sendHeartbeat();
        const heartbeatTimer = window.setInterval(sendHeartbeat, 45000);
        document.addEventListener('visibilitychange', sendHeartbeat);

        return () => {
            window.clearInterval(heartbeatTimer);
            document.removeEventListener('visibilitychange', sendHeartbeat);
            activityEvents.forEach((eventName) => {
                window.removeEventListener(eventName, updateActivity);
            });
        };
    }, [user?.id]);

    const login = async (email, password) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            const { user, token } = response.data.data;

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            setUser(user);

            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'Login failed'
            };
        }
    };

    const register = async (name, email, password) => {
        try {
            const response = await api.post('/auth/signup', { name, email, password });
            const { user, token } = response.data.data;

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            setUser(user);

            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'Registration failed'
            };
        }
    };

    const completeOAuth = async (code) => {
        try {
            const response = await api.post('/auth/oauth/exchange', { code });
            const { user, token } = response.data.data;

            localStorage.setItem('token', token);
            localStorage.setItem('user', JSON.stringify(user));
            setUser(user);

            return { success: true };
        } catch (error) {
            return {
                success: false,
                message: error.response?.data?.message || 'OAuth login failed'
            };
        }
    };

    const logout = async () => {
        try {
            await api.post('/auth/logout', {});
        } catch {
            // Ignore API logout errors and proceed with local cleanup.
        }

        localStorage.removeItem('token');
        localStorage.removeItem('user');
        setUser(null);
    };

    const value = {
        user,
        loading,
        login,
        register,
        completeOAuth,
        logout,
        isAuthenticated: !!user
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export default AuthProvider;
