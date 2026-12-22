import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './HelpDesk.css';
import { ExternalLink, FileText, BarChart3, Megaphone, Activity, Truck, ShieldCheck, Scale, Users, BookOpen, Edit3 } from 'lucide-react';
import pagesService from '../services/api/pages.service';
import { useAuth } from '../context/AuthContext';
import API_URL from '../config';

// Página editable desde el CMS (slug 'mesa-de-ayuda'). Aquí solo viven los enlaces
// fijos a los sistemas de mesa de ayuda; el texto descriptivo y los documentos
// (el "Manual de Usuario") se administran desde /admin/paginas.
const SLUG = 'mesa-de-ayuda';

const resolveMediaUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/uploads')) return `${API_URL}${url}`;
    return url;
};

const helpDesks = [
    { name: "Mesa de Ayuda Planeación e Información", url: "http://192.168.40.250:8202/index.php?noAUTO=1", icon: BarChart3 },
    { name: "Mesa de Ayuda Comunicación y Mercadeo", url: "http://192.168.40.250:8205/index.php?noAUTO=1", icon: Megaphone },
    { name: "Mesa de Ayuda Ingeniería Biomédica", url: "http://192.168.40.250:8203/index.php?noAUTO=1", icon: Activity },
    { name: "Mesa de Ayuda Apoyo Logístico", url: "http://192.168.40.250:8204/index.php?noAUTO=1", icon: Truck },
    { name: "Mesa de Ayuda Control Interno", url: "http://192.168.40.250:8208/index.php?noAUTO=1", icon: ShieldCheck },
    { name: "Mesa de Ayuda Jurídica", url: "http://192.168.40.250:8207/index.php?noAUTO=1", icon: Scale },
    { name: "Mesa de Ayuda Talento Humano", url: "http://192.168.40.250:8206/index.php?noAUTO=1", icon: Users },
];

// Respaldo si la página del CMS no carga (mismo texto que en la BD).
const DESC_FALLBACK = (
    <>
        <p className="description-text">
            Es una plataforma de servicio especializado que reúne un grupo de recursos, que a través de uno o varios medios de contacto, ofrece la posibilidad de hacer requerimientos relacionados con Tecnologías de la Información y Comunicación, desde su inicio hasta su cierre, con el objetivo de lograr un máximo nivel de productividad de los integrantes del hospital y el mayor grado de disponibilidad de los recursos informáticos, tecnológicos y de comunicación que éstos emplean en su gestión diaria.
        </p>
        <p className="description-text highlight">
            Una solicitud que antes se realizaba en papel hoy se realiza mediante la Mesa de Ayuda de Planeación e Información, Comunicación y Mercadeo, Ingeniería Biomédica y Apoyo Logístico.
        </p>
    </>
);

const HelpDesk = () => {
    const { user, isSuperuser, hasPermission } = useAuth();
    const canEdit = user && (isSuperuser() || hasPermission('paginas'));

    const [page, setPage] = useState(null);

    useEffect(() => {
        pagesService.getPageBySlug(SLUG)
            .then((data) => setPage(data))
            .catch(() => setPage(null));
    }, []);

    const adjuntos = Array.isArray(page?.adjuntos)
        ? page.adjuntos
        : (typeof page?.adjuntos === 'string' ? JSON.parse(page.adjuntos || '[]') : []);

    return (
        <div className="help-desk-page">
            <div className="help-desk-header">
                <h1>{page?.titulo || 'Mesa de Ayuda del Hospital Santa Sofía'}</h1>
                {canEdit && page?.id && (
                    <Link to={`/admin/paginas?edit=${page.id}`} className="help-desk-edit">
                        <Edit3 size={15} /> Editar contenido
                    </Link>
                )}
            </div>

            <div className="help-desk-grid">
                {helpDesks.map((desk, index) => (
                    <a key={index} href={desk.url} className="help-desk-item" target="_blank" rel="noopener noreferrer">
                        <desk.icon size={32} className="desk-icon" />
                        <span className="desk-name">{desk.name}</span>
                        <ExternalLink size={16} className="external-icon" />
                    </a>
                ))}

                {/* Documentos (editables desde el CMS). Si no hay, se usa el manual por defecto. */}
                {adjuntos.length > 0 ? (
                    adjuntos.map((doc, idx) => (
                        <a key={`doc-${idx}`} href={resolveMediaUrl(doc.url)} className="help-desk-item manual-item" target="_blank" rel="noopener noreferrer">
                            <BookOpen size={32} className="desk-icon" />
                            <span className="desk-name">{doc.nombre || 'Documento'}</span>
                            <FileText size={16} className="external-icon" />
                        </a>
                    ))
                ) : (
                    <a href={resolveMediaUrl('/uploads/15%20-%20Mesa%20de%20ayuda/Paso-a-Paso-Solicitudes-Mesa-de-Ayuda-ese-hdussc.pdf')} className="help-desk-item manual-item" target="_blank" rel="noopener noreferrer">
                        <BookOpen size={32} className="desk-icon" />
                        <span className="desk-name">Manual de Usuario</span>
                        <FileText size={16} className="external-icon" />
                    </a>
                )}
            </div>

            <div className="description-container">
                {page?.contenido ? (
                    <div dangerouslySetInnerHTML={{ __html: page.contenido }} />
                ) : (
                    DESC_FALLBACK
                )}
            </div>
        </div>
    );
};

export default HelpDesk;
