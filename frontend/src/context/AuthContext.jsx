import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);
const STORAGE_NS = import.meta.env.VITE_STORAGE_NS || 'ga';
const STORAGE_KEYS = Object.freeze({
    TOKEN: `${STORAGE_NS}.t`,
    USER: `${STORAGE_NS}.u`,
    LOCAL_USERS: `${STORAGE_NS}.lu`,
});
const LEGACY_KEYS = Object.freeze({
    TOKEN: 'token',
    USER: 'user',
    LOCAL_USERS: 'local_users',
});

const readStorageValue = (primaryKey, legacyKey) => {
    const value = localStorage.getItem(primaryKey);
    if (value !== null) {
        return value;
    }

    const legacyValue = localStorage.getItem(legacyKey);
    if (legacyValue !== null) {
        localStorage.setItem(primaryKey, legacyValue);
    }
    return legacyValue;
};

const clearAuthSession = () => {
    localStorage.removeItem(STORAGE_KEYS.TOKEN);
    localStorage.removeItem(STORAGE_KEYS.USER);
    localStorage.removeItem(LEGACY_KEYS.TOKEN);
    localStorage.removeItem(LEGACY_KEYS.USER);
};

const saveAuthSession = (user, token = `local-token-${Date.now()}`) => {
    localStorage.setItem(STORAGE_KEYS.TOKEN, token);
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
};

const readLocalUsers = () => {
    try {
        const raw = readStorageValue(STORAGE_KEYS.LOCAL_USERS, LEGACY_KEYS.LOCAL_USERS);
        return raw ? JSON.parse(raw) : [];
    } catch {
        localStorage.removeItem(STORAGE_KEYS.LOCAL_USERS);
        localStorage.removeItem(LEGACY_KEYS.LOCAL_USERS);
        return [];
    }
};

const writeLocalUsers = (users) => {
    localStorage.setItem(STORAGE_KEYS.LOCAL_USERS, JSON.stringify(users));
};

const getErrorMessage = (error, fallback) => {
    return error?.response?.data?.message || fallback;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);


    useEffect(() => {
        // Check if user is logged in
        const token = readStorageValue(STORAGE_KEYS.TOKEN, LEGACY_KEYS.TOKEN);
        const savedUser = readStorageValue(STORAGE_KEYS.USER, LEGACY_KEYS.USER);

        if (token && savedUser) {
            try {
                setUser(JSON.parse(savedUser));
            } catch {
                clearAuthSession();
                setUser(null);
            }
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            const { user, token } = response.data.data;

            saveAuthSession(user, token);
            setUser(user);

            return { success: true };
        } catch (error) {
            // Fallback to local auth if backend is unavailable or returns 5xx
            if (!error.response || error.response.status >= 500) {
                const users = readLocalUsers();
                const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

                if (found && found.password === password) {
                    const sessionUser = { id: found.id, name: found.name, email: found.email };
                    saveAuthSession(sessionUser);
                    setUser(sessionUser);
                    return { success: true };
                }

                // If backend is unavailable and local account does not exist yet,
                // bootstrap a demo local account so the UI can still be tested end-to-end.
                const inferredName = email.split('@')[0] || 'User';
                const localUser = {
                    id: Date.now(),
                    name: inferredName,
                    email,
                    password,
                };

                writeLocalUsers([...users, localUser]);

                const sessionUser = { id: localUser.id, name: localUser.name, email: localUser.email };
                saveAuthSession(sessionUser);
                setUser(sessionUser);
                return { success: true };
            }

            if (error.response?.status === 400 || error.response?.status === 401) {
                clearAuthSession();
                setUser(null);
            }

            return {
                success: false,
                message: getErrorMessage(error, 'Login failed')
            };
        }
    };

    const register = async (name, email, password) => {
        try {
            const response = await api.post('/auth/signup', { name, email, password });
            const { user, token } = response.data.data;

            saveAuthSession(user, token);
            setUser(user);

            return { success: true };
        } catch (error) {
            // Fallback to local auth if backend is unavailable or returns 5xx
            if (!error.response || error.response.status >= 500) {
                const users = readLocalUsers();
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

                writeLocalUsers([...users, newUser]);

                const sessionUser = { id: newUser.id, name: newUser.name, email: newUser.email };
                saveAuthSession(sessionUser);
                setUser(sessionUser);
                return { success: true };
            }

            if (error.response?.status === 400 || error.response?.status === 401) {
                clearAuthSession();
                setUser(null);
            }

            return {
                success: false,
                message: getErrorMessage(error, 'Registration failed')
            };
        }
    };

    const logout = () => {
        clearAuthSession();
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