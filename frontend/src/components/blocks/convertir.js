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

// Serializa una lista de bloques a HTML "plano". Sirve como respaldo de `contenido`
// (para el listado de noticias, buscador y compatibilidad) cuando el contenido se
// edita por bloques. El render principal sigue usando BlockRenderer.
const esc = (s) => String(s == null ? '' : s);

export function bloquesAHtml(bloques) {
    if (!Array.isArray(bloques) || bloques.length === 0) return '';
    return bloques.map((b) => {
        const d = (b && b.datos) || {};
        switch (b && b.tipo) {
            case 'encabezado': {
                const n = Math.min(3, Math.max(1, parseInt(d.nivel, 10) || 2));
                return `<h${n}>${esc(d.texto)}</h${n}>`;
            }
            case 'texto':
                return esc(d.html);
            case 'aviso':
                return `<blockquote>${d.titulo ? `<strong>${esc(d.titulo)}:</strong> ` : ''}${esc(d.html)}</blockquote>`;
            case 'lista': {
                const tag = d.estilo === 'ol' ? 'ol' : 'ul';
                return `<${tag}>${(d.items || []).map((it) => `<li>${esc(it)}</li>`).join('')}</${tag}>`;
            }
            case 'enlace':
                return `<p><a href="${esc(d.url)}">${esc(d.texto || d.url)}</a></p>`;
            case 'imagen':
                return d.url ? `<figure><img src="${esc(d.url)}" alt="${esc(d.alt)}" />${d.pie ? `<figcaption>${esc(d.pie)}</figcaption>` : ''}</figure>` : '';
            case 'divisor':
                return '<hr />';
            case 'cita':
                return `<blockquote>${esc(d.html)}${d.autor ? ` — ${esc(d.autor)}` : ''}</blockquote>`;
            case 'tabla': {
                const cols = d.columnas || [];
                const filas = d.filas || [];
                const head = cols.length ? `<thead><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>` : '';
                const body = `<tbody>${filas.map((f) => `<tr>${(f || []).map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>`;
                return `<table>${head}${body}</table>`;
            }
            case 'columnas':
                return `<div>${(d.columnas || []).map((col) => bloquesAHtml(col)).join('')}</div>`;
            case 'seccion': {
                const n = Math.min(3, Math.max(2, parseInt(d.nivel, 10) || 2));
                const inner = bloquesAHtml(d.bloques || []);
                return `<section>${d.titulo ? `<h${n}>${esc(d.titulo)}</h${n}>` : ''}${inner}</section>`;
            }
            case 'video':
                return d.url ? `<p><a href="${esc(d.url)}">Video</a></p>` : '';
            case 'html':
                return esc(d.codigo);
            default:
                return '';
        }
    }).join('\n');
}
