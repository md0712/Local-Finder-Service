import axios from 'axios';

const rawApiUrl = import.meta.env.VITE_API_URL;
const isLocalApiUrl =
  rawApiUrl && /^https?:\/\/(localhost|127\.0\.0\.1)/i.test(rawApiUrl);
const API_URL =
  import.meta.env.PROD && isLocalApiUrl ? '/api' : rawApiUrl || '/api';

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lsf_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('lsf_token');
    }
    return Promise.reject(error);
  }
);

export default api;
