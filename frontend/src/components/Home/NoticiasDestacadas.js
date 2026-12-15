import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import newsService from '../../services/api/news.service';
import API_URL from '../../config';
import './NoticiasDestacadas.css';

const stripHtml = (html) => {
    if (!html) return '';
    const tmp = document.createElement('DIV');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
};

const resolverImagen = (url) => {
    if (!url) return '';
    if (url.startsWith('http')) return url;
    return `${API_URL}${url}`;
};

function NoticiasDestacadas({ limite = 6 }) {
    const [noticias, setNoticias] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let mounted = true;
        newsService.getDestacadas(limite)
            .then((data) => { if (mounted && Array.isArray(data)) setNoticias(data); })
            .catch(() => { if (mounted) setNoticias([]); })
            .finally(() => { if (mounted) setLoading(false); });
        return () => { mounted = false; };
    }, [limite]);

    if (loading) {
        return <div className="noticias-destacadas-cargando">Cargando noticias…</div>;
    }

    if (noticias.length === 0) {
        return <p className="noticias-destacadas-vacio">Aún no hay noticias publicadas.</p>;
    }

    return (
        <div className="noticias-destacadas-grid">
            {noticias.map((n) => (
                <Link to={`/noticias/${n.id}`} key={n.id} className="noticia-destacada-card">
                    <div className="noticia-destacada-img">
                        {n.imagen_url ? (
                            <img
                                src={resolverImagen(n.imagen_url)}
                                alt={n.titulo}
                                onError={(e) => { e.target.onerror = null; e.target.style.display = 'none'; }}
                            />
                        ) : (
                            <div className="noticia-destacada-img-ph">Sin imagen</div>
                        )}
                    </div>
                    <div className="noticia-destacada-body">
                        <span className="noticia-destacada-fecha">
                            📅 {new Date(n.fecha_publicacion).toLocaleDateString('es-CO', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                        <h3>{n.titulo}</h3>
                        <p>{stripHtml(n.contenido).slice(0, 120)}…</p>
                        <span className="noticia-destacada-more">Leer más →</span>
                    </div>
                </Link>
            ))}
        </div>
    );
}

export default NoticiasDestacadas;
