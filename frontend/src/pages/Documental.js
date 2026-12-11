import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import * as documentsService from '../services/api/documents.service';
import * as categoriesService from '../services/api/categories.service';
import './Documental.css';

function Documental() {
    const { user, isSuperuser, hasPermission, canManageCategory } = useAuth();
    const [searchTerm, setSearchTerm] = useState('');
    const [activeCategory, setActiveCategory] = useState('Todas');
    const [documents, setDocuments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
    const [editingDoc, setEditingDoc] = useState(null);
    const [categories, setCategories] = useState([]);

    // Category Modal State
    const [isCatModalOpen, setIsCatModalOpen] = useState(false);
    const [editingCat, setEditingCat] = useState(null);
    const [catNameInput, setCatNameInput] = useState('');
    const [catSubmitting, setCatSubmitting] = useState(false);

    // New Document State
    const [newDoc, setNewDoc] = useState({
        titulo: '',
        categoria: 'Gestión de Calidad',
        tipo: 'PDF',
        fecha: new Date().toISOString().split('T')[0],
        url: ''
    });
    const [selectedFile, setSelectedFile] = useState(null);

    useEffect(() => {
        loadInitialData();
    }, []);

    const loadInitialData = async () => {
        try {
            setLoading(true);
            const [docsData, catsData] = await Promise.all([
                documentsService.getDocuments(),
                categoriesService.getCategories()
            ]);
            setDocuments(docsData);
            setCategories(catsData);
            if (catsData.length > 0) {
                setNewDoc(prev => ({
                    ...prev,
                    categoria: catsData.some(c => c.nombre === prev.categoria) ? prev.categoria : catsData[0].nombre
                }));
            }
            setError(null);
        } catch (err) {
            console.error('Error loading documents/categories:', err);
            setError('Error al cargar los documentos');
        } finally {
            setLoading(false);
        }
    };

    const loadDocuments = async () => {
        try {
            const data = await documentsService.getDocuments();
            setDocuments(data);
        } catch (err) {
            console.error('Error loading documents:', err);
        }
    };

    const loadCategories = async () => {
        try {
            const data = await categoriesService.getCategories();
            setCategories(data);
        } catch (err) {
            console.error('Error loading categories:', err);
        }
    };

    const openCreateCategory = () => {
        setEditingCat(null);
        setCatNameInput('');
        setIsCatModalOpen(true);
    };

    const openEditCategory = (cat) => {
        setEditingCat(cat);
        setCatNameInput(cat.nombre);
        setIsCatModalOpen(true);
    };

    const handleSaveCategory = async (e) => {
        e.preventDefault();
        const trimmed = catNameInput.trim();
        if (!trimmed) return;
        setCatSubmitting(true);
        try {
            if (editingCat) {
                await categoriesService.updateCategory(editingCat.id, trimmed);
                if (activeCategory === editingCat.nombre) {
                    setActiveCategory(trimmed);
                }
            } else {
                await categoriesService.createCategory(trimmed);
            }
            await Promise.all([loadCategories(), loadDocuments()]);
            setIsCatModalOpen(false);
            setEditingCat(null);
            setCatNameInput('');
        } catch (err) {
            alert(err?.response?.data?.error || 'Error al guardar la categoría');
        } finally {
            setCatSubmitting(false);
        }
    };

    const handleDeleteCategory = async (cat) => {
        if (!window.confirm(`¿Eliminar la categoría "${cat.nombre}"? Solo se puede eliminar si no tiene documentos asociados.`)) {
            return;
        }
        try {
            await categoriesService.deleteCategory(cat.id);
            if (activeCategory === cat.nombre) {
                setActiveCategory('Todas');
            }
            await loadCategories();
        } catch (err) {
            alert(err?.response?.data?.error || 'Error al eliminar la categoría');
        }
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file) {
            setSelectedFile(file);
            // Ya no simulamos la URL falsa aquí. Dejamos que el backend la genere.
            setNewDoc({
                ...newDoc,
                titulo: newDoc.titulo || file.name.split('.')[0]
            });
        }
    };

    const handleAddDocument = async (e) => {
        e.preventDefault();
        try {
            const formData = new FormData();
            formData.append('titulo', newDoc.titulo);
            formData.append('categoria', newDoc.categoria);
            formData.append('tipo', newDoc.tipo);
            formData.append('fecha', newDoc.fecha);

            // Si el usuario seleccionó un archivo, lo enviamos
            if (selectedFile) {
                formData.append('archivo', selectedFile);
            } else if (newDoc.url) {
                // Si es edición y no cambiaron el archivo, mantenemos la URL existente (o si pegan una externa)
                formData.append('url', newDoc.url);
            }

            if (editingDoc) {
                await documentsService.updateDocument(editingDoc.id, formData);
                alert('Documento actualizado correctamente.');
            } else {
                await documentsService.createDocument(formData);
                alert('Documento agregado correctamente.');
            }
            loadDocuments();
            closeModal();
        } catch (err) {
            console.error('Error saving document:', err);
            alert('Error al guardar el documento');
        }
    };

    const handleEditDocument = (doc) => {
        setEditingDoc(doc);
        setNewDoc({
            titulo: doc.titulo,
            categoria: doc.categoria,
            tipo: doc.tipo,
            fecha: doc.fecha,
            url: doc.url || ''
        });
        setSelectedFile(null); // Resetear archivo seleccionado al editar
        setIsUploadModalOpen(true);
    };

    const handleDeleteDocument = async (docId) => {
        if (window.confirm('¿Estás seguro de que deseas eliminar este documento?')) {
            try {
                await documentsService.deleteDocument(docId);
                alert('Documento eliminado correctamente.');
                loadDocuments();
            } catch (err) {
                console.error('Error deleting document:', err);
                alert('Error al eliminar el documento');
            }
        }
    };

    const closeModal = () => {
        setIsUploadModalOpen(false);
        setEditingDoc(null);
        setNewDoc({
            titulo: '',
            categoria: availableCategoryNames[0] || 'Gestión de Calidad',
            tipo: 'PDF',
            fecha: new Date().toISOString().split('T')[0],
            url: ''
        });
    };

    // Get unique category names for select
    const allCategoryNames = categories.map(c => c.nombre);
    const availableCategoryNames = (isSuperuser && isSuperuser())
        ? allCategoryNames
        : allCategoryNames.filter(c => canManageCategory && canManageCategory(c));

    const getFilteredDocuments = () => {
        let filteredDocs = documents;

        if (activeCategory !== 'Todas') {
            filteredDocs = filteredDocs.filter(doc => doc.categoria === activeCategory);
        }

        if (searchTerm) {
            filteredDocs = filteredDocs.filter(doc =>
                doc.titulo.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        return filteredDocs;
    };

    const filteredDocs = getFilteredDocuments();

    const handleDownload = (doc) => {
        if (doc.url) {
            let downloadUrl = doc.url;
            // Si la URL es relativa y empieza por /uploads (generada por nuestro backend),
            // le añadimos el dominio de la API si estamos en desarrollo para que funcione el link directo.
            // Aunque el proxy debería manejarlo, a veces window.open ignora el proxy local.
            if (doc.url.startsWith('/uploads')) {
                const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001';
                downloadUrl = `${API_URL}${doc.url}`;
            } else if (doc.url.startsWith('/documentos/')) {
                // Manejo de legados: si empieza por /documentos/ (carpeta public), usar el dominio del frontend
                // No hacemos nada, es relativo al frontend
            }

            window.open(downloadUrl, '_blank');
        } else {
            alert('Este documento no tiene un enlace configurado.');
        }
    };

    if (loading) return <div className="loading-state">Cargando documentos...</div>;

    return (
        <div className="documental-page">
            <div className="documental-header">
                <h1>Gestión Documental</h1>
                <p>Consulta y descarga los documentos institucionales.</p>

                {user && (isSuperuser() || hasPermission('documental')) && (
                    <button className="add-doc-btn" onClick={() => setIsUploadModalOpen(true)}>
                        <i className="fas fa-plus-circle"></i> Agregar Documento
                    </button>
                )}

                <div className="doc-search-container">
                    <input
                        type="text"
                        placeholder="Buscar documento por nombre..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="doc-search-input"
                    />
                    <button className="doc-search-btn">
                        <i className="fas fa-search"></i>
                    </button>
                </div>
            </div>

            {error && <div className="error-message">{error}</div>}

            {/* Upload Modal */}
            {isUploadModalOpen && (
                <div className="modal-overlay">
                    <div className="upload-modal">
                        <button className="close-btn" onClick={closeModal}>&times;</button>
                        <h2>{editingDoc ? 'Editar Documento' : 'Agregar Nuevo Documento'}</h2>
                        <p style={{ textAlign: 'center', color: '#666', marginBottom: '1.5rem', fontSize: '0.9rem' }}>
                            {editingDoc ? 'Modifica los datos del documento' : 'Completa todos los campos para agregar un nuevo documento'}
                        </p>
                        <form onSubmit={handleAddDocument} noValidate>
                            <div className="form-group">
                                <label>Categoría *</label>
                                <select
                                    value={newDoc.categoria}
                                    onChange={(e) => setNewDoc({ ...newDoc, categoria: e.target.value })}
                                >
                                    {availableCategoryNames.map(name => (
                                        <option key={name} value={name}>{name}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Título del Documento *</label>
                                <input
                                    type="text"
                                    required
                                    value={newDoc.titulo}
                                    onChange={(e) => setNewDoc({ ...newDoc, titulo: e.target.value })}
                                    placeholder="Ej: Manual de Procedimientos 2024"
                                />
                            </div>

                            <div className="form-group">
                                <label>URL o Path del Documento</label>
                                <div style={{ display: 'flex', gap: '10px' }}>
                                    <input
                                        id="docUrl"
                                        type="text"
                                        value={newDoc.url}
                                        onChange={(e) => setNewDoc({ ...newDoc, url: e.target.value })}
                                        placeholder="/documentos/calidad/archivo.pdf"
                                        style={{ flex: 1 }}
                                    />
                                    <label className="file-upload-btn" style={{
                                        padding: '0.5rem 1rem',
                                        background: '#e9ecef',
                                        border: '1px solid #ced4da',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap',
                                        display: 'flex',
                                        alignItems: 'center',
                                        fontSize: '0.9rem',
                                        marginBottom: 0
                                    }}>
                                        <i className="fas fa-folder-open" style={{ marginRight: '5px' }}></i> Explorar
                                        <input
                                            type="file"
                                            onChange={handleFileSelect}
                                            style={{ display: 'none' }}
                                        />
                                    </label>
                                </div>
                                <small style={{ color: '#666', fontSize: '0.85rem' }}>
                                    Selecciona un archivo para autocompletar la ruta (asegúrate de que el archivo esté en la carpeta correcta).
                                </small>
                            </div>

                            <div className="form-group">
                                <label>Tipo de Archivo *</label>
                                <select
                                    value={newDoc.tipo}
                                    onChange={(e) => setNewDoc({ ...newDoc, tipo: e.target.value })}
                                >
                                    <option value="PDF">PDF</option>
                                    <option value="DOCX">Word (DOCX)</option>
                                    <option value="XLSX">Excel (XLSX)</option>
                                    <option value="IMG">Imagen</option>
                                    <option value="ZIP">ZIP</option>
                                </select>
                            </div>
                            <div className="form-actions">
                                <button type="button" className="cancel-btn" onClick={closeModal}>
                                    Cancelar
                                </button>
                                <button type="submit" className="submit-btn">
                                    {editingDoc ? 'Actualizar' : 'Guardar'} Documento
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Category Modal */}
            {isCatModalOpen && (
                <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) setIsCatModalOpen(false); }}>
                    <div className="upload-modal" style={{ maxWidth: '420px' }}>
                        <button className="close-btn" onClick={() => setIsCatModalOpen(false)}>&times;</button>
                        <h2>{editingCat ? 'Renombrar Categoría' : 'Nueva Categoría'}</h2>
                        <p style={{ textAlign: 'center', color: '#666', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
                            {editingCat
                                ? 'Al renombrar, los documentos asociados se actualizarán automáticamente.'
                                : 'Crea una nueva sección para organizar los documentos.'}
                        </p>
                        <form onSubmit={handleSaveCategory}>
                            <div className="form-group">
                                <label>Nombre de la Categoría *</label>
                                <input
                                    type="text"
                                    required
                                    autoFocus
                                    value={catNameInput}
                                    onChange={(e) => setCatNameInput(e.target.value)}
                                    placeholder="Ej: Seguridad del Paciente"
                                />
                            </div>
                            <div className="form-actions">
                                <button type="button" className="cancel-btn" onClick={() => setIsCatModalOpen(false)}>
                                    Cancelar
                                </button>
                                <button type="submit" className="submit-btn" disabled={catSubmitting}>
                                    {catSubmitting ? 'Guardando...' : (editingCat ? 'Actualizar' : 'Crear Categoría')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <div className="documental-content">
                <aside className="doc-categories">
                    <div className="side-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem', borderBottom: '2px solid var(--color-border)', paddingBottom: '0.5rem' }}>
                        <h3 style={{ margin: 0, borderBottom: 'none', paddingBottom: 0 }}>Secciones</h3>
                        {user && (isSuperuser() || hasPermission('documental')) && (
                            <button
                                type="button"
                                className="add-cat-btn"
                                onClick={openCreateCategory}
                                title="Agregar categoría"
                            >
                                <i className="fas fa-plus"></i>
                            </button>
                        )}
                    </div>
                    <ul>
                        <li>
                            <button
                                className={activeCategory === 'Todas' ? 'active' : ''}
                                onClick={() => setActiveCategory('Todas')}
                            >
                                Todas
                            </button>
                        </li>
                        {categories.map(cat => (
                            <li key={cat.id} className="category-item-container">
                                <button
                                    className={activeCategory === cat.nombre ? 'active' : ''}
                                    onClick={() => setActiveCategory(cat.nombre)}
                                >
                                    {cat.nombre}
                                </button>
                                {user && (isSuperuser() || hasPermission('documental')) && (
                                    <div className="cat-actions">
                                        <button
                                            type="button"
                                            title="Renombrar"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                openEditCategory(cat);
                                            }}
                                        >
                                            <i className="fas fa-edit"></i>
                                        </button>
                                        <button
                                            type="button"
                                            title="Eliminar"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteCategory(cat);
                                            }}
                                        >
                                            <i className="fas fa-trash"></i>
                                        </button>
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </aside>

                <section className="doc-results">
                    <div className="results-header">
                        <h2>{activeCategory === 'Todas' ? 'Todos los Documentos' : activeCategory}</h2>
                        <span className="count">{filteredDocs.length} documentos encontrados</span>
                    </div>

                    <div className="doc-grid">
                        {filteredDocs.map(doc => (
                            <div
                                key={doc.id}
                                className="doc-card"
                                onClick={() => handleDownload(doc)}
                                style={{ cursor: 'pointer' }}
                                title="Clic para visualizar"
                            >
                                {user && (isSuperuser() || canManageCategory(doc.categoria)) && (
                                    <div className="doc-card-actions">
                                        <button
                                            className="doc-edit-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleEditDocument(doc);
                                            }}
                                            title="Editar documento"
                                        >
                                            <i className="fas fa-edit"></i>
                                        </button>
                                        <button
                                            className="doc-delete-btn"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                handleDeleteDocument(doc.id);
                                            }}
                                            title="Eliminar documento"
                                        >
                                            <i className="fas fa-trash"></i>
                                        </button>
                                    </div>
                                )}
                                <div className={`doc-icon type-${doc.tipo.toLowerCase()}`}>
                                    <i className={`fas ${doc.tipo === 'IMG' ? 'fa-image' : 'fa-file-alt'}`}></i>
                                    <span className="doc-type">{doc.tipo}</span>
                                </div>
                                <div className="doc-info">
                                    <h4>{doc.titulo}</h4>
                                    <span className="doc-date"><i className="far fa-calendar-alt"></i> {doc.fecha}</span>
                                </div>
                                <button
                                    className="doc-download-btn"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        handleDownload(doc);
                                    }}
                                    title="Descargar"
                                >
                                    <i className="fas fa-download"></i>
                                </button>
                            </div>
                        ))}
                        {filteredDocs.length === 0 && (
                            <div className="no-results">
                                <p>No se encontraron documentos que coincidan con tu búsqueda.</p>
                            </div>
                        )}
                    </div>
                </section>
            </div>
        </div>
    );
}

export default Documental;
