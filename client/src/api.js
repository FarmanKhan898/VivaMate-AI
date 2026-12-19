const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/$/, '');

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('vivaMateToken');
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (response.status === 204) return null;

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload?.message || `Request failed (${response.status}).`;
    throw new Error(message);
  }

  return payload;
}

const jsonBody = (method, payload) => ({
  method,
  body: JSON.stringify(payload),
});

export const api = {
  health: () => request('/health'),

  signup: (payload) => request('/auth/signup', jsonBody('POST', payload)),
  login: (payload) => request('/auth/login', jsonBody('POST', payload)),
  getProfile: () => request('/profile'),

  getSubjects: () => request('/subjects'),
  createSubject: (payload) => request('/subjects', jsonBody('POST', payload)),

  getTasks: () => request('/tasks'),
  createTask: (payload) => request('/tasks', jsonBody('POST', payload)),
  updateTask: (id, payload) => request(`/tasks/${encodeURIComponent(id)}`, jsonBody('PATCH', payload)),
  deleteTask: (id) => request(`/tasks/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  getQuizHistory: () => request('/quiz-history'),
  saveQuizAttempt: (payload) => request('/quiz-history', jsonBody('POST', payload)),
  chat: (messages) => request('/ai/chat', jsonBody('POST', { messages })),
};
