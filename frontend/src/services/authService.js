import apiClient, { getResponseData } from './apiClient.js';
import { clearStoredAuth, getStoredAuth, storeAuth } from './authStorage.js';

export const login = async ({ email, password, remember }) => {
  const response = await apiClient.post('/auth/login', { email, password });
  const auth = getResponseData(response);
  storeAuth(auth, remember);
  return auth;
};

export const faceLogin = async (descriptor, remember = false) => {
  const response = await apiClient.post('/auth/face-login', { descriptor });
  const auth = getResponseData(response);
  storeAuth(auth, remember);
  return { ...auth, message: response.data?.message || 'Yüz doğrulaması başarılı.' };
};

export const getCurrentUser = async () => {
  const response = await apiClient.get('/auth/me');
  return getResponseData(response);
};

export const restoreAuth = () => getStoredAuth();

export const logout = () => clearStoredAuth();
