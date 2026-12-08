import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api';
const TOKEN_KEY = 'nova_ai_token';

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    return Promise.reject(error);
  }
);

export const extractErrorMessage = (
  error,
  fallback = 'Something went wrong. Please try again.'
) => {
  return error?.response?.data?.message || error?.message || fallback;
};

export const authApi = {
  register: (data) => apiClient.post('/auth/register', data),
  login: (data) => apiClient.post('/auth/login', data),
  getMe: () => apiClient.get('/auth/me'),
};

export const conversationApi = {
  getAll: (query = '') =>
    apiClient.get('/conversations', {
      params: query ? { q: query } : undefined,
    }),
  create: (data = {}) => apiClient.post('/conversations', data),
  getById: (id) => apiClient.get(`/conversations/${id}`),
  rename: (id, title) => apiClient.put(`/conversations/${id}`, { title }),
  remove: (id) => apiClient.delete(`/conversations/${id}`),
  clearMessages: (id) => apiClient.delete(`/conversations/${id}/messages`),
  deleteMessage: (conversationId, messageId) =>
    apiClient.delete(`/conversations/${conversationId}/messages/${messageId}`),
};

export const settingsApi = {
  get: () => apiClient.get('/settings'),
  update: (data) => apiClient.put('/settings', data),
};

export const dashboardApi = {
  getOverview: (range = '7d') =>
    apiClient.get('/dashboard/overview', { params: { range } }),
  getRecommendations: () => apiClient.get('/dashboard/recommendations'),
  getRoadmap: () => apiClient.get('/dashboard/roadmap'),
  updateRoadmap: (stages) => apiClient.put('/dashboard/roadmap', { stages }),
  getGoals: (date) =>
    apiClient.get('/dashboard/goals', { params: date ? { date } : undefined }),
  updateGoals: (payload) => apiClient.put('/dashboard/goals', payload),
};

export const learningApi = {
  // DSA Progress
  getDsa: () => apiClient.get('/learning/dsa'),
  createDsa: (data) => apiClient.post('/learning/dsa', data),
  updateDsa: (id, data) => apiClient.put(`/learning/dsa/${id}`, data),
  deleteDsa: (id) => apiClient.delete(`/learning/dsa/${id}`),

  // Quiz Center
  getQuizHistory: () => apiClient.get('/learning/quiz'),
  generateQuiz: (data) => apiClient.post('/learning/quiz/generate', data),
  submitQuiz: (data) => apiClient.post('/learning/quiz/submit', data),

  // Mock Interviews
  getInterviews: () => apiClient.get('/learning/interviews'),
  completeInterview: (data) => apiClient.post('/learning/interviews/complete', data),

  // Knowledge Base Notes
  getNotes: (params = {}) => apiClient.get('/learning/notes', { params }),
  createNote: (data) => apiClient.post('/learning/notes', data),
  updateNote: (id, data) => apiClient.put(`/learning/notes/${id}`, data),
  deleteNote: (id) => apiClient.delete(`/learning/notes/${id}`),
};

/**
 * Stream AI completions over SSE using fetch + ReadableStream.
 * Supports both JSON payloads and multipart FormData (for document/resume upload).
 */
export const streamChatRequest = async ({
  endpoint,
  body,
  signal,
  onMeta,
  onDelta,
  onDone,
  onError,
}) => {
  const token = localStorage.getItem(TOKEN_KEY);
  const isFormData = body instanceof FormData;

  const headers = {
    Accept: 'text/event-stream',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  let requestBody;
  if (isFormData) {
    if (!body.has('stream')) {
      body.append('stream', 'true');
    }
    requestBody = body;
  } else {
    headers['Content-Type'] = 'application/json';
    requestBody = JSON.stringify({ ...body, stream: body?.stream ?? true });
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers,
    body: requestBody,
    signal,
  });

  if (!response.ok) {
    if (response.status === 401) {
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    let errorMsg = `Request failed with status ${response.status}`;
    try {
      const errJson = await response.json();
      if (errJson?.message) errorMsg = errJson.message;
    } catch {
      // Ignore non-JSON error payloads
    }
    throw new Error(errorMsg);
  }

  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('text/event-stream')) {
    const json = await response.json();
    onMeta?.(json);
    onDone?.(json);
    return;
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';

  const processEventBlock = (block) => {
    const lines = block.split(/\r?\n/);
    let eventType = 'message';
    const dataLines = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) return;
    const rawData = dataLines.join('\n');

    let parsed;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      parsed = { content: rawData };
    }

    if (eventType === 'meta') {
      onMeta?.(parsed);
    } else if (eventType === 'delta') {
      onDelta?.(parsed);
    } else if (eventType === 'done') {
      onDone?.(parsed);
    } else if (eventType === 'error') {
      onError?.(new Error(parsed?.message || 'AI generation failed.'));
    }
  };

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const parts = buffer.split(/\r?\n\r?\n/);
    buffer = parts.pop() || '';

    for (const part of parts) {
      if (part.trim()) {
        processEventBlock(part);
      }
    }
  }

  if (buffer.trim()) {
    processEventBlock(buffer);
  }
};

export default apiClient;
