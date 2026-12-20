import { clearUserSession } from "./utils/session";

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

function handleUnauthorized(response, token, endpoint) {
  if (response.status === 401 && token && !endpoint.startsWith('/auth/')) {
    clearUserSession();
    window.dispatchEvent(new Event('vivamate:session-expired'));
  }
}

async function request(endpoint, options = {}) {
  const { timeoutMs = 50000, ...requestOptions } = options;
  const token = localStorage.getItem('vivaMateToken');

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...requestOptions,
    signal: AbortSignal.timeout(timeoutMs),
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
    const error = new Error(message);
    error.status = response.status;
    handleUnauthorized(response, token, endpoint);
    throw error;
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

  updateSubject: (id, payload) => request(`/subjects/${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  deleteSubject: (id) => request(`/subjects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getQuizHistory: () => request('/quiz-history'),
  saveQuizHistory: (payload) => request('/quiz-history', { method: 'POST', body: JSON.stringify(payload) }),
  getPracticeSets: () => request('/practice-sets'),
  savePracticeSet: (payload) => request('/practice-sets', { method: 'POST', body: JSON.stringify(payload) }),

  chat: (messages) => request('/ai/chat', { method: 'POST', body: JSON.stringify({ messages }) }),

  generateVivaQuestions: (payload) => request('/ai/viva-questions', { method: 'POST', body: JSON.stringify(payload), timeoutMs: 100000 }),
  generateStudyMaterial: (payload) => request('/ai/study-material', { method: 'POST', body: JSON.stringify(payload), timeoutMs: 100000 }),
  getDocuments: () => request('/documents'),
  uploadDocument: async (file, { title, subject = "" }) => {
    const form = new FormData();
    form.append('file', file);
    form.append('title', title);
    if (subject) form.append('subject', subject);
    const token = localStorage.getItem('vivaMateToken');
    let response;
    try {
      response = await fetch(`${API_BASE_URL}/documents`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: form, signal: AbortSignal.timeout(60000) });
    } catch (requestError) {
      if (requestError.name === 'TimeoutError') throw new Error('The upload took too long. Check your connection and try again.');
      throw new Error('Could not reach the backend while uploading. Make sure it is running and try again.');
    }
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      handleUnauthorized(response, token, '/documents');
      const error = new Error(payload.message || 'Document upload failed.');
      error.status = response.status;
      throw error;
    }
    return payload;
  },
  deleteDocument: (id) => request(`/documents/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  getDocumentFile: async (id, filename) => {
    const token = localStorage.getItem('vivaMateToken');
    const response = await fetch(`${API_BASE_URL}/documents/${encodeURIComponent(id)}/download`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
    if (!response.ok) {
      handleUnauthorized(response, token, '/documents');
      const error = new Error('Could not retrieve the saved document.');
      error.status = response.status;
      throw error;
    }
    return new File([await response.blob()], filename, { type: response.headers.get('Content-Type') || 'application/octet-stream' });
  },
  downloadDocument: async (id, filename) => {
    const file = await api.getDocumentFile(id, filename);
    const blob = file;
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },
};
