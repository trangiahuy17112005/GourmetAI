import { createContext, useContext, useState } from 'react';
import { dummyUser } from '../data/dummyData';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    // Initialize with dummy user for boilerplate
    const [user, setUser] = useState(dummyUser);

    const login = async () => {
        // UI-only login (no API call needed in boilerplate)
        setUser(dummyUser);
        return { success: true };
    };

    const register = async (name) => {
        // UI-only register (no API call needed in boilerplate)
        setUser({ ...dummyUser, name });
        return { success: true };
    };

    const logout = () => {
        // Just clear user (no API call)
        setUser(null);
    };

    const value = {
        user,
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