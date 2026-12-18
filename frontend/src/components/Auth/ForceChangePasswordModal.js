import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, KeyRound, Check, X, LogOut, Lock } from 'lucide-react';
import './ForceChangePasswordModal.css';

const ForceChangePasswordModal = () => {
    const { user, updatePassword, logout } = useAuth();

    const [currentPassword, setCurrentPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [submitting, setSubmitting] = useState(false);

    // Si el usuario no está logueado o no requiere cambiar contraseña, no renderizar
    if (!user || !user.debe_cambiar_password) {
        return null;
    }

    // Validaciones de fortaleza
    const hasMinLength = newPassword.length >= 8;
    const hasUpperCase = /[A-Z]/.test(newPassword);
    const hasNumberOrSymbol = /[0-9!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(newPassword);
    const passwordsMatch = newPassword.length > 0 && newPassword === confirmPassword;
    const isDifferent = newPassword.length > 0 && currentPassword !== newPassword;

    const isFormValid = hasMinLength && hasUpperCase && hasNumberOrSymbol && passwordsMatch && isDifferent;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setSuccess('');

        if (!isFormValid) {
            setError('Por favor cumple todos los requisitos de seguridad para la nueva contraseña.');
            return;
        }

        setSubmitting(true);
        try {
            const res = await updatePassword(currentPassword, newPassword);
            if (res.success) {
                setSuccess('¡Contraseña actualizada con éxito! Redirigiendo...');
            } else {
                setError(res.message || 'Error al actualizar la contraseña');
            }
        } catch (err) {
            setError(err.message || 'Error de conexión con el servidor');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="force-pass-overlay">
            <div className="force-pass-card">
                <div className="force-pass-header">
                    <div className="force-pass-icon-badge">
                        <ShieldAlert size={36} color="#e53e3e" />
                    </div>
                    <h2>Cambio de Contraseña Obligatorio</h2>
                    <p>
                        Hola, <strong>{user.nombre || user.username}</strong>. Por motivos de seguridad institucional, 
                        es obligatorio cambiar tu contraseña inicial o temporal antes de continuar navegando en la plataforma.
                        {user.limite_password ? ` Alcanzaste el límite de ${user.limite_password} ingresos con la contraseña inicial.` : ''}
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="force-pass-form">
                    {error && (
                        <div className="force-pass-alert error">
                            <X size={18} />
                            <span>{error}</span>
                        </div>
                    )}
                    {success && (
                        <div className="force-pass-alert success">
                            <Check size={18} />
                            <span>{success}</span>
                        </div>
                    )}

                    <div className="force-pass-field">
                        <label>Contraseña Actual / Inicial</label>
                        <div className="input-with-icon">
                            <KeyRound size={18} className="input-icon" />
                            <input
                                type="password"
                                value={currentPassword}
                                onChange={(e) => setCurrentPassword(e.target.value)}
                                placeholder="Ingresa la contraseña actual"
                                required
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className="force-pass-field">
                        <label>Nueva Contraseña Segura</label>
                        <div className="input-with-icon">
                            <Lock size={18} className="input-icon" />
                            <input
                                type="password"
                                value={newPassword}
                                onChange={(e) => setNewPassword(e.target.value)}
                                placeholder="Crea tu nueva contraseña"
                                required
                            />
                        </div>
                    </div>

                    <div className="force-pass-field">
                        <label>Confirmar Nueva Contraseña</label>
                        <div className="input-with-icon">
                            <Lock size={18} className="input-icon" />
                            <input
                                type="password"
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                placeholder="Repite la nueva contraseña"
                                required
                            />
                        </div>
                    </div>

                    {/* Checklist de requisitos de seguridad */}
                    <div className="password-requirements">
                        <div className="req-title">Requisitos de la nueva contraseña:</div>
                        <ul>
                            <li className={hasMinLength ? 'met' : 'unmet'}>
                                {hasMinLength ? <Check size={14} /> : <X size={14} />}
                                <span>Mínimo 8 caracteres</span>
                            </li>
                            <li className={hasUpperCase ? 'met' : 'unmet'}>
                                {hasUpperCase ? <Check size={14} /> : <X size={14} />}
                                <span>Al menos una letra mayúscula</span>
                            </li>
                            <li className={hasNumberOrSymbol ? 'met' : 'unmet'}>
                                {hasNumberOrSymbol ? <Check size={14} /> : <X size={14} />}
                                <span>Al menos un número o símbolo</span>
                            </li>
                            <li className={passwordsMatch ? 'met' : 'unmet'}>
                                {passwordsMatch ? <Check size={14} /> : <X size={14} />}
                                <span>Las contraseñas coinciden</span>
                            </li>
                            <li className={isDifferent ? 'met' : 'unmet'}>
                                {isDifferent ? <Check size={14} /> : <X size={14} />}
                                <span>Debe ser diferente a la contraseña actual</span>
                            </li>
                        </ul>
                    </div>

                    <div className="force-pass-actions">
                        <button
                            type="submit"
                            className="btn-submit-change"
                            disabled={!isFormValid || submitting}
                        >
                            {submitting ? 'Actualizando...' : 'Actualizar Contraseña y Continuar'}
                        </button>

                        <button
                            type="button"
                            className="btn-cancel-logout"
                            onClick={logout}
                            disabled={submitting}
                        >
                            <LogOut size={16} />
                            <span>Cerrar Sesión</span>
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ForceChangePasswordModal;

