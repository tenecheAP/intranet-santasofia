// Convierte HTML "plano" (legado) a bloques, en la medida de lo posible.
// Es una ayuda de migración (best-effort): el usuario luego ajusta lo que haga falta.

let seq = 0;
const newId = () => `c${Date.now().toString(36)}${(seq++).toString(36)}`;

function extraerTabla(table) {
    const columnas = [];
    const filas = [];
    const thead = table.querySelector('thead');
    if (thead) {
        thead.querySelectorAll('th,td').forEach(c => columnas.push(c.textContent.trim()));
    }
    const rows = table.querySelectorAll('tbody tr, tr');
    let primera = true;
    rows.forEach(tr => {
        const celdas = [...tr.querySelectorAll('td,th')].map(c => c.textContent.trim());
        if (celdas.length === 0) return;
        // Si no hay thead, la primera fila sirve de encabezado
        if (primera && columnas.length === 0 && tr.querySelector('th')) {
            columnas.push(...celdas);
        } else {
            filas.push(celdas);
        }
        primera = false;
    });
    return { columnas, filas };
}

export function htmlABloques(html) {
    if (!html || typeof html !== 'string') return [];
    let doc;
    try {
        doc = new DOMParser().parseFromString(html, 'text/html');
    } catch (e) {
        return [];
    }
    const bloques = [];
    let buffer = [];
    const flush = () => {
        const contenido = buffer.join('');
        if (contenido.replace(/<[^>]*>/g, '').trim() || /<img/i.test(contenido)) {
            bloques.push({ id: newId(), tipo: 'texto', datos: { html: contenido } });
        }
        buffer = [];
    };

    const nodos = Array.from(doc.body.childNodes);
    for (const n of nodos) {
        if (n.nodeType === 3) { // texto suelto
            if (n.textContent.trim()) buffer.push(`<p>${n.textContent.trim()}</p>`);
            continue;
        }
        if (n.nodeType !== 1) continue;
        const tag = n.tagName.toLowerCase();

        if (['h1', 'h2', 'h3', 'h4'].includes(tag)) {
            flush();
            const nivel = Math.min(3, parseInt(tag[1], 10));
            bloques.push({ id: newId(), tipo: 'encabezado', datos: { nivel, texto: n.textContent.trim() } });
        } else if (tag === 'ul' || tag === 'ol') {
            flush();
            bloques.push({ id: newId(), tipo: 'lista', datos: { estilo: tag, items: [...n.querySelectorAll('li')].map(li => li.textContent.trim()) } });
        } else if (tag === 'table') {
            flush();
            bloques.push({ id: newId(), tipo: 'tabla', datos: extraerTabla(n) });
        } else if (tag === 'blockquote') {
            flush();
            bloques.push({ id: newId(), tipo: 'cita', datos: { html: n.innerHTML, autor: '' } });
        } else if (tag === 'img') {
            flush();
            bloques.push({ id: newId(), tipo: 'imagen', datos: { url: n.getAttribute('src') || '', alt: n.getAttribute('alt') || '', pie: '', ancho: '' } });
        } else if (tag === 'hr') {
            flush();
            bloques.push({ id: newId(), tipo: 'divisor', datos: {} });
        } else if (tag === 'p' || tag === 'div' || tag === 'section' || tag === 'article') {
            // si el bloque es "una sola imagen", conviértelo en bloque imagen
            const imgs = n.querySelectorAll('img');
            if (imgs.length === 1 && n.textContent.trim() === '') {
                flush();
                bloques.push({ id: newId(), tipo: 'imagen', datos: { url: imgs[0].getAttribute('src') || '', alt: imgs[0].getAttribute('alt') || '', pie: '', ancho: '' } });
            } else {
                buffer.push(n.outerHTML);
            }
        } else {
            buffer.push(n.outerHTML);
        }
    }
    flush();
    return bloques;
}
