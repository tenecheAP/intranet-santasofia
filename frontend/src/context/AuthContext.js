import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/api/auth.service';

const AuthContext = createContext();

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        const token = localStorage.getItem('token');
        if (storedUser && token) {
            try {
                setUser(JSON.parse(storedUser));
            } catch (e) {
                localStorage.removeItem('user');
                localStorage.removeItem('token');
            }
        }
        setLoading(false);
    }, []);

    const login = async (username, password) => {
        try {
            const data = await authService.login(username, password);
            if (!data || !data.token) {
                return { success: false, message: 'Respuesta inválida del servidor' };
            }

            // Normalizar rol a 'role' por compatibilidad con código existente
            const normalizedUser = {
                ...data.user,
                role: data.user.rol // Soporta tanto user.role como user.rol
            };

            setUser(normalizedUser);
            localStorage.setItem('user', JSON.stringify(normalizedUser));
            localStorage.setItem('token', data.token);
            return { success: true };
        } catch (error) {
            return { success: false, message: error.message || 'Error al iniciar sesión' };
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('user');
        localStorage.removeItem('token');
    };

    const updatePassword = async (currentPassword, newPassword) => {
        try {
            await authService.changePassword(currentPassword, newPassword);
            const updatedUser = {
                ...user,
                debe_cambiar_password: false,
                password_inicial: false,
                ingresos: 0,
                restantes: null,
                aviso_password: null
            };
            setUser(updatedUser);
            localStorage.setItem('user', JSON.stringify(updatedUser));
            return { success: true };
        } catch (error) {
            return { success: false, message: error.message || 'Error al cambiar la contraseña' };
        }
    };

    // Helper: Es Superusuario
    const isSuperuser = () => {
        return user && (user.rol === 'superuser' || user.role === 'superuser');
    };

    // Helper: Tiene permiso para una sección
    const hasPermission = (seccion) => {
        if (!user) return false;
        if (isSuperuser()) return true;
        const secciones = user.permisos?.secciones || [];
        return secciones.includes('*') || secciones.includes(seccion);
    };

    // Helper: Tiene permiso para gestionar una categoría documental
    const canManageCategory = (categoria) => {
        if (!user) return false;
        if (isSuperuser()) return true;
        if (!hasPermission('documental')) return false;
        const cats = user.permisos?.categorias_documentos || [];
        return cats.includes('*') || cats.includes(categoria);
    };

    return (
        <AuthContext.Provider value={{
            user,
            loading,
            login,
            logout,
            updatePassword,
            isSuperuser,
            hasPermission,
            canManageCategory
        }}>
            {children}
        </AuthContext.Provider>
    );
};
