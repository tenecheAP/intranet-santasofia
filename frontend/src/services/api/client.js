// Usar variable de entorno si está disponible, sino usar proxy (para desarrollo local)
const baseUrl = process.env.REACT_APP_API_URL || '';

const request = async (method, path, body = null) => {
  const isFormData = body instanceof FormData;

  const options = {
    method,
    headers: {},
  };

  // Adjuntar token JWT si el usuario ha iniciado sesión
  const token = localStorage.getItem('token');
  if (token) {
    options.headers['Authorization'] = `Bearer ${token}`;
  }

  if (!isFormData) {
    options.headers['Content-Type'] = 'application/json';
  }

  if (body) {
    options.body = isFormData ? body : JSON.stringify(body);
  }

  // Construir la URL completa: baseUrl + path
  const url = baseUrl ? `${baseUrl}${path}` : path;
  const response = await fetch(url, options);

  if (!response.ok) {
    const errorBody = await response.text();
    let parsed = null;
    try {
      parsed = JSON.parse(errorBody);
    } catch (e) {
      parsed = null;
    }

    const message = (parsed && (parsed.error || parsed.message)) || errorBody || `Error HTTP ${response.status}`;
    const err = new Error(message);
    err.status = response.status;
    err.response = { status: response.status, data: parsed || { error: message } };
    throw err;
  }

  // Handle 204 No Content
  if (response.status === 204) {
    return { data: null };
  }

  const data = await response.json();
  return { data };
};

const client = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  delete: (path) => request('DELETE', path),
};

export default client;
