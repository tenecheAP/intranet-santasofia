import React, { useState, useEffect } from 'react';
import { Archive, Save, ExternalLink, AlertTriangle, KeyRound } from 'lucide-react';
import configService from '../services/api/config.service';
import { useAuth } from '../context/AuthContext';
import './ConfigAdmin.css';

const CLAVE = 'intranet_vieja';

const formInicial = {
    activo: true,
    etiqueta: 'Intranet antigua',
    url: 'http://192.168.40.81/intraweb/',
    abrir_nueva: true,
    ayuda: 'Acceso a la intranet anterior. Solo funciona dentro de la red del Hospital.'
};

const ConfigAdmin = () => {
    const { isSuperuser } = useAuth();
    const [form, setForm] = useState(formInicial);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState(null);
    const [formPol, setFormPol] = useState({ activo: true, limite_ingresos: 5 });
    const [savingPol, setSavingPol] = useState(false);
    const [toastPol, setToastPol] = useState(null);

    useEffect(() => {
        (async () => {
            try {
                const data = await configService.getConfig(CLAVE);
                if (data && typeof data === 'object') {
                    setForm({
                        activo: !!data.activo,
                        etiqueta: data.etiqueta || 'Intranet antigua',
                        url: data.url || '',
                        abrir_nueva: data.abrir_nueva !== false,
                        ayuda: data.ayuda || ''
                    });
                }
                const pol = await configService.getConfig('politica_password');
                if (pol && typeof pol === 'object') {
                    setFormPol({
                        activo: pol.activo !== false,
                        limite_ingresos: parseInt(pol.limite_ingresos, 10) || 5
                    });
                }
            } catch (e) {
                console.error('No se pudo cargar la configuración:', e);
            } finally {
                setLoading(false);
            }
        })();
    }, []);

    const set = (campo, valor) => setForm(prev => ({ ...prev, [campo]: valor }));

    const guardar = async (e) => {
        e.preventDefault();
        if (form.activo && !form.url.trim()) {
            alert('Si el botón está activo, debes indicar la URL de la intranet antigua.');
            return;
        }
        setSaving(true);
        try {
            await configService.updateConfig(CLAVE, form);
            setToast({ tipo: 'ok', texto: 'Configuración guardada. El cambio se verá en el encabezado.' });
            setTimeout(() => setToast(null), 3500);
        } catch (err) {
            setToast({ tipo: 'error', texto: 'No se pudo guardar: ' + (err.message || '') });
            setTimeout(() => setToast(null), 4000);
        } finally {
            setSaving(false);
        }
    };

    const guardarPolitica = async (e) => {
        e.preventDefault();
        setSavingPol(true);
        try {
            await configService.updateConfig('politica_password', formPol);
            setToastPol({ tipo: 'ok', texto: 'Política de contraseña guardada.' });
            setTimeout(() => setToastPol(null), 3500);
        } catch (err) {
            setToastPol({ tipo: 'error', texto: 'No se pudo guardar: ' + (err.message || '') });
            setTimeout(() => setToastPol(null), 4000);
        } finally {
            setSavingPol(false);
        }
    };

    if (!isSuperuser()) {
        return (
            <div className="config-denied">
                <AlertTriangle size={48} />
                <h2>Acceso denegado</h2>
                <p>Solo el superusuario puede editar la configuración del sitio.</p>
            </div>
        );
    }

    return (
        <div className="config-page">
            <h1>Configuración del sitio</h1>

            <form className="config-card" onSubmit={guardar}>
                <div className="config-card-head">
                    <span className="config-ico"><Archive size={22} /></span>
                    <div>
                        <h2>Acceso a la Intranet antigua</h2>
                        <p>Muestra un botón con ícono en el encabezado para entrar a la intranet anterior. Puedes activarlo o desactivarlo cuando ya no se necesite.</p>
                    </div>
                </div>

                <label className="config-toggle">
                    <input
                        type="checkbox"
                        checked={form.activo}
                        onChange={e => set('activo', e.target.checked)}
                    />
                    <span>Mostrar el botón en el encabezado</span>
                </label>

                <div className="config-grid">
                    <div className="config-field">
                        <label>Etiqueta del botón</label>
                        <input
                            type="text"
                            value={form.etiqueta}
                            onChange={e => set('etiqueta', e.target.value)}
                            placeholder="Intranet antigua"
                            maxLength={80}
                        />
                    </div>
                    <div className="config-field">
                        <label>URL de la intranet antigua</label>
                        <input
                            type={loading ? 'text' : 'text'}
                            value={form.url}
                            onChange={e => set('url', e.target.value)}
                            placeholder="http://intranet/intraweb/"
                            maxLength={500}
                        />
                        <small>Dirección interna, por ejemplo http://intranet/intraweb/</small>
                    </div>
                </div>

                <label className="config-toggle">
                    <input
                        type="checkbox"
                        checked={form.abrir_nueva}
                        onChange={e => set('abrir_nueva', e.target.checked)}
                    />
                    <span>Abrir en una pestaña nueva</span>
                </label>

                <div className="config-field">
                    <label>Texto de ayuda (opcional)</label>
                    <input
                        type="text"
                        value={form.ayuda}
                        onChange={e => set('ayuda', e.target.value)}
                        placeholder="Solo funciona dentro de la red del Hospital."
                        maxLength={200}
                    />
                </div>

                <div className="config-preview">
                    <span className="config-preview-label">Vista previa del botón:</span>
                    <span className="config-preview-btn" title={form.etiqueta}>
                        <Archive size={20} />
                        <span>{form.etiqueta || 'Intranet antigua'}</span>
                    </span>
                    {form.url && (
                        <a className="config-preview-url" href={form.url} target="_blank" rel="noopener noreferrer">
                            {form.url} <ExternalLink size={14} />
                        </a>
                    )}
                </div>

                <div className="config-actions">
                    <button type="submit" className="config-save" disabled={saving}>
                        <Save size={18} /> {saving ? 'Guardando…' : 'Guardar cambios'}
                    </button>
                    {toast && (
                        <span className={`config-toast ${toast.tipo}`}>{toast.texto}</span>
                    )}
                </div>
            </form>

            <form className="config-card" onSubmit={guardarPolitica}>
                <div className="config-card-head">
                    <span className="config-ico"><KeyRound size={22} /></span>
                    <div>
                        <h2>Política de contraseña del admin</h2>
                        <p>Mientras el administrador conserve la contraseña inicial, se le avisa en cada ingreso y se le obliga a cambiarla al llegar al límite de ingresos.</p>
                    </div>
                </div>

                <label className="config-toggle">
                    <input
                        type="checkbox"
                        checked={formPol.activo}
                        onChange={e => setFormPol(p => ({ ...p, activo: e.target.checked }))}
                    />
                    <span>Aplicar la política</span>
                </label>

                <div className="config-field">
                    <label>Número de ingresos antes de obligar el cambio</label>
                    <input
                        type="number"
                        min="1"
                        max="100"
                        value={formPol.limite_ingresos}
                        onChange={e => setFormPol(p => ({ ...p, limite_ingresos: parseInt(e.target.value, 10) || 5 }))}
                    />
                    <small>Por defecto 5. Solo aplica mientras la contraseña inicial no se haya cambiado.</small>
                </div>

                <div className="config-actions">
                    <button type="submit" className="config-save" disabled={savingPol}>
                        <Save size={18} /> {savingPol ? 'Guardando…' : 'Guardar política'}
                    </button>
                    {toastPol && (
                        <span className={`config-toast ${toastPol.tipo}`}>{toastPol.texto}</span>
                    )}
                </div>
            </form>
        </div>
    );
};

export default ConfigAdmin;
