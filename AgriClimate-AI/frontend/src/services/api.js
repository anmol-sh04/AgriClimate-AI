import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 25000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('agriclimate_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const authApi = {
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  register: (payload) => api.post('/auth/register', payload).then((r) => r.data),
  demoLogin: () => api.post('/auth/demo-login').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
  updatePrefs: (payload) => api.patch('/auth/preferences', payload).then((r) => r.data),
};

export const farmApi = {
  list: () => api.get('/farms').then((r) => r.data),
  create: (payload) => api.post('/farms', payload).then((r) => r.data),
  update: (id, payload) => api.patch(`/farms/${id}`, payload).then((r) => r.data),
  remove: (id) => api.delete(`/farms/${id}`).then((r) => r.data),
  upsertCrop: (farmId, payload) => api.post(`/farms/${farmId}/crops`, payload).then((r) => r.data),
};

export const sensorApi = {
  list: (farmId) => api.get(`/sensors/${farmId}`).then((r) => r.data),
  create: (farmId, payload) => api.post(`/sensors/${farmId}`, payload).then((r) => r.data),
  simulate: (farmId, scenario) => api.post(`/sensors/${farmId}/simulate`, { scenario }).then((r) => r.data),
};

export const weatherApi = {
  get: (farmId, refresh = false) =>
    api.get(`/weather/${farmId}${refresh ? '?refresh=true' : ''}`).then((r) => r.data),
};

export const aiApi = {
  info: () => api.get('/recommendations/ai-info').then((r) => r.data),
  list: (farmId) => api.get(`/recommendations/${farmId}`).then((r) => r.data),
  generate: (farmId, overrides = {}) => api.post(`/recommendations/${farmId}/generate`, overrides).then((r) => r.data),
  simulate: (farmId, overrides) => api.post(`/recommendations/${farmId}/simulate`, overrides).then((r) => r.data),
  chat: (farmId, payload) => api.post(`/recommendations/${farmId}/assistant`, payload).then((r) => r.data),
  setAction: (id, actionTaken) => api.patch(`/recommendations/action/${id}`, { actionTaken }).then((r) => r.data),
};

export const irrigationApi = {
  logs: (farmId) => api.get(`/irrigation/${farmId}`).then((r) => r.data),
  logCycle: (farmId, payload) => api.post(`/irrigation/${farmId}`, payload).then((r) => r.data),
  climateImpact: (farmId) => api.get(`/irrigation/${farmId}/climate-impact`).then((r) => r.data),
  pumpState: (farmId) => api.get(`/irrigation/${farmId}/pump`).then((r) => r.data),
  controlPump: (farmId, payload) => api.post(`/irrigation/${farmId}/pump`, payload).then((r) => r.data),
  downloadCsv: async (farmId, farmName = 'farm') => {
    const response = await api.get(`/irrigation/${farmId}/export-csv`, { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([response.data], { type: 'text/csv' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `agriclimate-${String(farmName).replace(/\s+/g, '_')}-logs.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  },
};

export default api;
