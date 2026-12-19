const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('vivaMateToken');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
    signal: AbortSignal.timeout(50000),
  };

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, config);
  } catch (error) {
    if (error.name === 'TimeoutError') throw new Error('The request took too long. Check the backend and try again.');
    throw new Error('Cannot reach the backend. Make sure its terminal is running, then try again.');
  }
  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message = payload?.message || 'Request failed.';
    throw new Error(message);
  }

  return payload;
}

export const api = {
  signup: (payload) => request('/auth/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  login: (payload) => request('/auth/login', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  getProfile: () => request('/profile'),

  getSubjects: () => request('/subjects'),

  createSubject: (payload) => request('/subjects', {
    method: 'POST',
    body: JSON.stringify(payload),
  }),

  chat: (messages) => request('/ai/chat', { method: 'POST', body: JSON.stringify({ messages }) }),

  generateVivaQuestions: (payload) => request('/ai/viva-questions', { method: 'POST', body: JSON.stringify(payload) }),
};
