import { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

const AuthContext = createContext(null);
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

const getMockUsers = () => {
    const raw = localStorage.getItem('mock_users');
    return raw ? JSON.parse(raw) : [];
};

const saveMockUsers = (users) => {
    localStorage.setItem('mock_users', JSON.stringify(users));
};

const saveSession = (user, token = `mock-token-${Date.now()}`) => {
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        // Check if user is logged in
        const token = localStorage.getItem('token');
        const savedUser = localStorage.getItem('user');

        if (token && savedUser) {
            setUser(JSON.parse(savedUser));
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            const response = await axios.post(`${API_BASE_URL}/auth/login`, { email, password });
            const { user, token } = response.data.data;

            saveSession(user, token);
            setUser(user);

            return { success: true };
        } catch (error) {
            const shouldUseFallback = !error.response || error.response.status >= 500;

            if (shouldUseFallback) {
                const users = getMockUsers();
                const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

                if (!found || found.password !== password) {
                    return { success: false, message: 'Invalid login credentials' };
                }

                const sessionUser = { id: found.id, name: found.name, email: found.email };
                saveSession(sessionUser);
                setUser(sessionUser);
                return { success: true };
            }

            return {
                success: false,
                message: error.response?.data?.message || 'Login failed'
            };
        }
    };

    const register = async (name, email, password) => {
        try {
            const response = await axios.post(`${API_BASE_URL}/auth/signup`, { name, email, password });
            const { user, token } = response.data.data;

            saveSession(user, token);
            setUser(user);

            return { success: true };
        } catch (error) {
            const shouldUseFallback = !error.response || error.response.status >= 500;

            if (shouldUseFallback) {
                const users = getMockUsers();
                const existed = users.some((u) => u.email.toLowerCase() === email.toLowerCase());

                if (existed) {
                    return { success: false, message: 'A user already exists with this email' };
                }

                const newUser = {
                    id: Date.now(),
                    name,
                    email,
                    password,
                };

                saveMockUsers([...users, newUser]);

                const sessionUser = { id: newUser.id, name: newUser.name, email: newUser.email };
                saveSession(sessionUser);
                setUser(sessionUser);
                return { success: true };
            }

            return {
                success: false,
                message: error.response?.data?.message || 'Registration failed'
            };
        }
    };

    const logout = () => {
        localStorage.removeItem('token');
localStorage.removeItem('user');
setUser(null);
    };

    const value = {
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: !!user
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within AuthProvider');
    }
    return context;
};