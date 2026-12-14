import axios from 'axios';
import { clearStoredAuth, getStoredToken } from './authStorage.js';

const configuredUrl = import.meta.env.VITE_API_URL || import.meta.env.VITE_API_BASE_URL;

export const API_URL = (configuredUrl || '/api').replace(/\/$/, '');

export const apiClient = axios.create({
  baseURL: API_URL,
  timeout: 15000,
  headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
});

apiClient.interceptors.request.use((config) => {
  const token = getStoredToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const payload = error.response?.data;
    if (error.response?.status === 401 && getStoredToken()) {
      clearStoredAuth();
      window.dispatchEvent(new Event('gks:session-expired'));
    }
    const message =
      payload?.message ||
      (error.code === 'ECONNABORTED'
        ? 'Sunucu yanıt süresi aşıldı.'
        : error.code === 'ERR_NETWORK'
          ? 'Sunucuya ulaşılamadı. Bağlantınızı kontrol edip yeniden deneyin.'
          : 'İstek tamamlanamadı. Lütfen tekrar deneyin.');
    const apiError = new Error(message);
    apiError.name = 'ApiError';
    apiError.status = error.response?.status || 0;
    apiError.details = payload?.error || null;
    apiError.cause = error;
    return Promise.reject(apiError);
  },
);

export const getResponseData = (response) => response.data?.data;

export const checkApiHealth = async () => {
  const response = await apiClient.get('/health');
  return response.data;
};

export default apiClient;
