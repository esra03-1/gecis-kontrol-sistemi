import apiClient, { getResponseData } from './apiClient.js';
import { normalizeResident, residentToApi } from './normalizers.js';

export const getUsers = async (filters = {}) => {
  const response = await apiClient.get('/users', {
    params: { ...filters, _ts: Date.now() },
  });
  return (getResponseData(response) || []).map(normalizeResident);
};

export const getUserById = async (id) => {
  const response = await apiClient.get(`/users/${id}`);
  return normalizeResident(getResponseData(response));
};

export const createUser = async (data) => {
  const response = await apiClient.post('/users', residentToApi(data));
  return normalizeResident(getResponseData(response));
};

export const updateUser = async (id, data) => {
  const response = await apiClient.put(`/users/${id}`, residentToApi(data));
  return normalizeResident(getResponseData(response));
};

export const deleteUser = async (id) => {
  const response = await apiClient.delete(`/users/${id}`);
  return normalizeResident(getResponseData(response));
};
