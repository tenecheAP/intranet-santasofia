import React, { useState, useEffect, useRef } from 'react';
import usersService from '../services/api/users.service';
import * as categoriesService from '../services/api/categories.service';
import { useAuth } from '../context/AuthContext';
import { categoriasData } from '../data/categoriasData';
import { 
    Users, 
    UserPlus, 
    Edit, 
    Trash2, 
    Key, 
    ShieldCheck, 
    ShieldAlert, 
    Check, 
    X,
    FileText,
    Bell,
    Newspaper,
    Sliders,
    Monitor,
    BarChart3,
    AlertCircle,
    FileEdit,
    Phone,
    Network
} from 'lucide-react';
import './UsersAdmin.css';
import './NotificationsAdmin.css';

const SECCIONES_DISPONIBLES = [
    { id: 'noticias', label: 'Gestión de Noticias', icon: <Newspaper size={16} /> },
    { id: 'slider', label: 'Gestión de Sliders', icon: <Sliders size={16} /> },
    { id: 'sistemas', label: 'Gestión de Sistemas', icon: <Monitor size={16} /> },
    { id: 'notificaciones', label: 'Gestión de Notificaciones', icon: <Bell size={16} /> },
    { id: 'documental', label: 'Gestión Documental', icon: <FileText size={16} /> },
    { id: 'analytics', label: 'Panel de Analíticas', icon: <BarChart3 size={16} /> },
    { id: 'paginas', label: 'Gestión de Páginas y Artículos', icon: <FileEdit size={16} /> },
    { id: 'directorio', label: 'Gestión del Directorio Telefónico', icon: <Phone size={16} /> },
    { id: 'mapa', label: 'Mapa de Procesos', icon: <Network size={16} /> },
];

const UsersAdmin = () => {
    const { isSuperuser } = useAuth();
    const formRef = useRef(null);

    const [users, setUsers] = useState([]);
    const [categoriesList, setCategoriesList] = useState(categoriasData);
    const [loading, setLoading] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    // Modal de reseteo de contraseña
    const [passModalUser, setPassModalUser] = useState(null);
    const [newPasswordValue, setNewPasswordValue] = useState('');

    const getDefaultForm = () => ({
        username: '',
        nombre: '',
        password: '',
        rol: 'editor',
        activo: true,
        debe_cambiar_password: true,
        permisos: {
            secciones: [],
            categorias_documentos: []
        }
    });

    const [formData, setFormData] = useState(getDefaultForm());

    useEffect(() => {
        if (isSuperuser()) {
            fetchUsers();
            categoriesService.getCategories()
                .then(data => { if (Array.isArray(data) && data.length > 0) setCategoriesList(data); })
                .catch(() => {});
        }
    }, [isSuperuser]);

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const data = await usersService.getUsers();
            setUsers(data || []);
        } catch (error) {
            console.error('Error al cargar usuarios:', error);
            alert('Error al cargar la lista de usuarios');
        } finally {
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    const handleSeccionToggle = (seccionId) => {
        setFormData(prev => {
            const secciones = prev.permisos.secciones || [];
            const newSecciones = secciones.includes(seccionId)
                ? secciones.filter(s => s !== seccionId)
                : [...secciones, seccionId];
            return {
                ...prev,
                permisos: {
                    ...prev.permisos,
                    secciones: newSecciones
                }
            };
        });
    };

    const handleCategoriaToggle = (catNombre) => {
        setFormData(prev => {
            const categorias = prev.permisos.categorias_documentos || [];
            let newCats = [];
            if (catNombre === '*') {
                newCats = categorias.includes('*') ? [] : ['*'];
            } else {
                newCats = categorias.includes(catNombre)
                    ? categorias.filter(c => c !== catNombre && c !== '*')
                    : [...categorias.filter(c => c !== '*'), catNombre];
            }
            return {
                ...prev,
                permisos: {
                    ...prev.permisos,
                    categorias_documentos: newCats
                }
            };
        });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);

        try {
            // Si el rol es superuser, se le otorgan todas las secciones y categorías
            const payloadPermisos = formData.rol === 'superuser'
                ? { secciones: ['*'], categorias_documentos: ['*'] }
                : formData.permisos;

            const payload = {
                ...formData,
                permisos: payloadPermisos
            };

            if (editingId) {
                await usersService.updateUser(editingId, {
                    nombre: payload.nombre,
                    rol: payload.rol,
                    permisos: payload.permisos,
                    activo: payload.activo
                });
                alert('¡Usuario actualizado exitosamente!');
            } else {
                await usersService.createUser(payload);
                alert('¡Usuario creado exitosamente!');
            }

            handleCancel();
            await fetchUsers();
        } catch (error) {
            alert(error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const handleEdit = (userItem) => {
        setFormData({
            username: userItem.username,
            nombre: userItem.nombre,
            password: '',
            rol: userItem.rol,
            activo: userItem.activo !== undefined ? userItem.activo : true,
            permisos: userItem.permisos || { secciones: [], categorias_documentos: [] }
        });
        setEditingId(userItem.id);
        if (formRef.current) {
            formRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const handleResetPasswordSubmit = async (e) => {
        e.preventDefault();
        if (!newPasswordValue || newPasswordValue.length < 6) {
            alert('La nueva contraseña debe tener al menos 6 caracteres');
            return;
        }

        try {
            await usersService.resetPassword(passModalUser.id, newPasswordValue);
            alert(`Contraseña restablecida exitosamente para ${passModalUser.username}. Deberá cambiarla al iniciar sesión.`);
            setPassModalUser(null);
            setNewPasswordValue('');
            await fetchUsers();
        } catch (err) {
            alert(err.message);
        }
    };

    const handleDelete = async (userItem) => {
        if (window.confirm(`¿Estás seguro de eliminar permanentemente al usuario "${userItem.username}"?`)) {
            try {
                await usersService.deleteUser(userItem.id);
                if (editingId === userItem.id) handleCancel();
                await fetchUsers();
            } catch (err) {
                alert(err.message);
            }
        }
    };

    const handleCancel = () => {
        setFormData(getDefaultForm());
        setEditingId(null);
    };

    if (!isSuperuser()) {
        return (
            <div className="users-admin-container" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
                <AlertCircle size={48} color="#dc3545" style={{ marginBottom: '1rem' }} />
                <h2>Acceso Restringido</h2>
                <p>Esta sección está reservada exclusivamente para el Superusuario del sistema.</p>
            </div>
        );
    }

    return (
        <div className="users-admin-container">
            <div className="users-header">
                <div style={{ background: '#e0f2fe', padding: '12px', borderRadius: '12px' }}>
                    <Users size={32} color="#0056b3" />
                </div>
                <div>
                    <h1>Gestión de Usuarios y Roles</h1>
                    <p>Crea administradores y editores con permisos específicos para gestionar secciones o categorías.</p>
                </div>
            </div>

            {/* Formulario de Creación / Edición */}
            <div className="users-form-card" ref={formRef}>
                <div className="users-form-title">
                    {editingId ? <Edit size={22} color="#0056b3" /> : <UserPlus size={22} color="#0056b3" />}
                    <strong>{editingId ? 'Editar Usuario y Permisos' : 'Crear Nuevo Usuario'}</strong>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="notif-grid-3">
                        <div className="notif-form-group">
                            <label>Nombre Completo: *</label>
                            <input
                                type="text"
                                name="nombre"
                                value={formData.nombre}
                                onChange={handleInputChange}
                                placeholder="Ej: Dra. María Pérez"
                                required
                            />
                        </div>

                        <div className="notif-form-group">
                            <label>Nombre de Usuario (Login): *</label>
                            <input
                                type="text"
                                name="username"
                                value={formData.username}
                                onChange={handleInputChange}
                                placeholder="Ej: mperez"
                                disabled={!!editingId}
                                required
                            />
                        </div>

                        {!editingId && (
                            <>
                                <div className="notif-form-group">
                                    <label>Contraseña Inicial: *</label>
                                    <input
                                        type="password"
                                        name="password"
                                        value={formData.password}
                                        onChange={handleInputChange}
                                        placeholder="Mínimo 8 caracteres"
                                        required={!editingId}
                                    />
                                </div>
                                <div className="notif-form-group" style={{ display: 'flex', alignItems: 'center', gap: '8px', paddingTop: '28px' }}>
                                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', margin: 0, fontSize: '0.85rem', color: '#475569' }}>
                                        <input
                                            type="checkbox"
                                            checked={formData.debe_cambiar_password !== false}
                                            onChange={(e) => setFormData(prev => ({ ...prev, debe_cambiar_password: e.target.checked }))}
                                        />
                                        <span>Exigir cambio de clave al ingresar</span>
                                    </label>
                                </div>
                            </>
                        )}

                        <div className="notif-form-group">
                            <label>Rol del Usuario:</label>
                            <select
                                name="rol"
                                value={formData.rol}
                                onChange={handleInputChange}
                            >
                                <option value="editor">Editor (Acceso según permisos asignados)</option>
                                <option value="admin">Administrador (Acceso ampliado)</option>
                                <option value="superuser">Superusuario (Acceso total a todo el sistema)</option>
                            </select>
                        </div>
                    </div>

                    {/* Matriz de Permisos Granulares (si no es Superusuario) */}
                    {formData.rol !== 'superuser' ? (
                        <div className="permissions-section">
                            <h3><ShieldCheck size={18} color="#0056b3" /> Secciones Permitidas para este usuario:</h3>
                            <div className="permissions-grid">
                                {SECCIONES_DISPONIBLES.map((sec) => (
                                    <label key={sec.id} className="checkbox-label">
                                        <input
                                            type="checkbox"
                                            checked={formData.permisos?.secciones?.includes(sec.id) || false}
                                            onChange={() => handleSeccionToggle(sec.id)}
                                        />
                                        {sec.icon}
                                        <span>{sec.label}</span>
                                    </label>
                                ))}
                            </div>

                            {/* Si tiene permiso para Gestión Documental, selector de categorías */}
                            {formData.permisos?.secciones?.includes('documental') && (
                                <div className="doc-categories-box">
                                    <h4>📂 Categorías de Documentos autorizadas para subir/editar:</h4>
                                    <div className="permissions-grid">
                                        <label className="checkbox-label" style={{ fontWeight: 'bold' }}>
                                            <input
                                                type="checkbox"
                                                checked={formData.permisos?.categorias_documentos?.includes('*') || false}
                                                onChange={() => handleCategoriaToggle('*')}
                                            />
                                            <span>🌟 Todas las Categorías</span>
                                        </label>

                                        {!formData.permisos?.categorias_documentos?.includes('*') && categoriesList.map((cat) => (
                                            <label key={cat.id} className="checkbox-label">
                                                <input
                                                    type="checkbox"
                                                    checked={formData.permisos?.categorias_documentos?.includes(cat.nombre) || false}
                                                    onChange={() => handleCategoriaToggle(cat.nombre)}
                                                />
                                                <span>{cat.nombre}</span>
                                            </label>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="notif-preview-box preview-info" style={{ marginTop: '1rem' }}>
                            <ShieldAlert size={20} />
                            <div><strong>Rol Superusuario:</strong> Tiene acceso total a todas las secciones, categorías, backups y administración de usuarios.</div>
                        </div>
                    )}

                    <div style={{ marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '10px' }}>
                        <label style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <input
                                type="checkbox"
                                name="activo"
                                checked={formData.activo}
                                onChange={handleInputChange}
                                style={{ width: '18px', height: '18px' }}
                            />
                            <strong>Cuenta Activa (Puede iniciar sesión)</strong>
                        </label>
                    </div>

                    <div className="notif-actions-row">
                        <button type="submit" className="btn-notif-primary" disabled={submitting}>
                            <Check size={18} />
                            {submitting ? 'Guardando...' : (editingId ? 'Actualizar Usuario' : 'Crear Usuario')}
                        </button>

                        {editingId && (
                            <button type="button" className="btn-notif-secondary" onClick={handleCancel}>
                                Cancelar
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Listado de Usuarios */}
            <div className="notif-list-header">
                <h2>Usuarios Registrados ({users.length})</h2>
                <button onClick={fetchUsers} className="btn-action btn-action-toggle">
                    Recargar lista
                </button>
            </div>

            {loading ? (
                <p style={{ textAlign: 'center', color: '#666', padding: '2rem' }}>Cargando usuarios...</p>
            ) : (
                <div style={{ overflowX: 'auto' }}>
                    <table className="users-table">
                        <thead>
                            <tr>
                                <th>Estado</th>
                                <th>Usuario</th>
                                <th>Nombre</th>
                                <th>Rol</th>
                                <th>Permisos Asignados</th>
                                <th style={{ textAlign: 'center' }}>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            {users.map((u) => {
                                const isSuper = u.rol === 'superuser';
                                const secciones = u.permisos?.secciones || [];
                                const cats = u.permisos?.categorias_documentos || [];

                                return (
                                    <tr key={u.id}>
                                        <td>
                                            <span className={`status-dot ${u.activo ? 'status-active' : 'status-inactive'}`} />
                                            {u.activo ? 'Activo' : 'Inactivo'}
                                        </td>
                                        <td>
                                            <strong>{u.username}</strong>
                                            {u.debe_cambiar_password && (
                                                <span 
                                                    style={{ 
                                                        display: 'inline-block',
                                                        marginLeft: '8px',
                                                        fontSize: '0.72rem',
                                                        background: '#fef3c7',
                                                        color: '#b45309',
                                                        padding: '2px 6px',
                                                        borderRadius: '4px',
                                                        fontWeight: '600',
                                                        border: '1px solid #fde68a'
                                                    }}
                                                    title="Debe cambiar la contraseña en su próximo inicio de sesión"
                                                >
                                                    Cambio pendiente
                                                </span>
                                            )}
                                        </td>
                                        <td>{u.nombre}</td>
                                        <td>
                                            <span className={`role-badge role-${u.rol}`}>
                                                {u.rol}
                                            </span>
                                        </td>
                                        <td>
                                            {isSuper ? (
                                                <span className="perm-tag all">Acceso Total</span>
                                            ) : (
                                                <div className="permissions-tags">
                                                    {secciones.length === 0 ? (
                                                        <span style={{ color: '#94a3b8', fontSize: '0.8rem' }}>Sin permisos</span>
                                                    ) : (
                                                        secciones.map(s => (
                                                            <span key={s} className="perm-tag">
                                                                {s === 'documental' && cats.length > 0 && !cats.includes('*')
                                                                    ? `Docs (${cats.length})`
                                                                    : s}
                                                            </span>
                                                        ))
                                                    )}
                                                </div>
                                            )}
                                        </td>
                                        <td>
                                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                                                <button
                                                    className="btn-action btn-action-edit"
                                                    onClick={() => handleEdit(u)}
                                                    title="Editar datos y permisos"
                                                >
                                                    <Edit size={15} />
                                                </button>

                                                <button
                                                    className="btn-action btn-action-toggle"
                                                    onClick={() => setPassModalUser(u)}
                                                    title="Restablecer contraseña"
                                                >
                                                    <Key size={15} />
                                                </button>

                                                <button
                                                    className="btn-action btn-action-delete"
                                                    onClick={() => handleDelete(u)}
                                                    title="Eliminar usuario"
                                                >
                                                    <Trash2 size={15} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Modal Restablecer Contraseña */}
            {passModalUser && (
                <div className="modal-pass-overlay">
                    <div className="modal-pass-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                            <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                <Key size={20} color="#0056b3" /> Restablecer Contraseña
                            </h3>
                            <button 
                                onClick={() => { setPassModalUser(null); setNewPasswordValue(''); }}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.2rem' }}
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <p style={{ fontSize: '0.9rem', color: '#64748b' }}>
                            Ingresa la nueva contraseña para el usuario <strong>{passModalUser.username}</strong>:
                        </p>

                        <form onSubmit={handleResetPasswordSubmit}>
                            <input
                                type="password"
                                value={newPasswordValue}
                                onChange={(e) => setNewPasswordValue(e.target.value)}
                                placeholder="Nueva contraseña (mínimo 6 caracteres)"
                                style={{
                                    width: '100%',
                                    padding: '10px',
                                    borderRadius: '6px',
                                    border: '1px solid #cbd5e1',
                                    marginBottom: '1.2rem',
                                    fontSize: '0.95rem'
                                }}
                                autoFocus
                                required
                            />

                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
                                <button
                                    type="button"
                                    className="btn-notif-secondary"
                                    onClick={() => { setPassModalUser(null); setNewPasswordValue(''); }}
                                >
                                    Cancelar
                                </button>
                                <button type="submit" className="btn-notif-primary">
                                    Guardar Contraseña
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UsersAdmin;

