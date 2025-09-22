import React, { createContext, useState, useEffect } from 'react';
import type { User, Role, Permission } from '../types';
import useLocalStorage from '../hooks/useLocalStorage';
import { defaultUsers, defaultRoles } from '../demoData';

export interface AuthenticatedUser extends Omit<User, 'password'> {
    role: Role;
}

interface AuthContextType {
    user: AuthenticatedUser | null;
    login: (username: string, password: string) => boolean;
    logout: () => void;
}

export const AuthContext = createContext<AuthContextType>({
    user: null,
    login: () => false,
    logout: () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [user, setUser] = useState<AuthenticatedUser | null>(null);
    const { data: users, getById: getUserById } = useLocalStorage<User>('users', defaultUsers);
    const { data: roles, getById: getRoleById } = useLocalStorage<Role>('roles', defaultRoles);

    useEffect(() => {
        const userId = localStorage.getItem('tms_user_id');
        if (userId) {
            const loggedInUser = getUserById(userId);
            if(loggedInUser) {
                const role = getRoleById(loggedInUser.roleId);
                if (role) {
                    const { password, ...userWithoutPassword } = loggedInUser;
                    setUser({ ...userWithoutPassword, role });
                }
            }
        }
    }, [getUserById, getRoleById]);

    const login = (username: string, password: string): boolean => {
        const foundUser = users.find(u => u.username === username);
        if (foundUser && foundUser.password && atob(foundUser.password) === password && foundUser.status === 'Aktif') {
            const role = getRoleById(foundUser.roleId);
            if (role) {
                const { password: userPassword, ...userToStore } = foundUser;
                setUser({ ...userToStore, role });
                localStorage.setItem('tms_user_id', foundUser.id);
                return true;
            }
        }
        return false;
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('tms_user_id');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout }}>
            {children}
        </AuthContext.Provider>
    );
};