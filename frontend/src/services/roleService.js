import apiClient, { getResponseData } from './apiClient.js';
import {
  normalizePanelUser,
  normalizeRole,
  normalizeSystemSettings,
  systemSettingsToApi,
} from './normalizers.js';

export const getRoles = async () => {
  const response = await apiClient.get('/roles');
  return (getResponseData(response) || []).map(normalizeRole);
};

export const createRole = async (data) => {
  const response = await apiClient.post('/roles', data);
  return normalizeRole(getResponseData(response));
};

export const updateRole = async (id, data) => {
  const response = await apiClient.put(`/roles/${id}`, data);
  return normalizeRole(getResponseData(response));
};

export const deleteRole = async (id) => {
  const response = await apiClient.delete(`/roles/${id}`);
  return getResponseData(response);
};

export const getPanelUsers = async () => {
  const response = await apiClient.get('/panel-users');
  return (getResponseData(response) || []).map(normalizePanelUser);
};

export const createPanelUser = async (data) => {
  const response = await apiClient.post('/panel-users', data);
  return normalizePanelUser(getResponseData(response));
};

export const updatePanelUser = async (id, data) => {
  const response = await apiClient.put(`/panel-users/${id}`, data);
  return normalizePanelUser(getResponseData(response));
};

export const updatePanelUserRole = async (id, roleId) => {
  const response = await apiClient.patch(`/panel-users/${id}/role`, { roleId });
  return normalizePanelUser(getResponseData(response));
};

export const deletePanelUser = async (id) => {
  const response = await apiClient.delete(`/panel-users/${id}`);
  return normalizePanelUser(getResponseData(response));
};

export const getSystemSettings = async () => {
  const response = await apiClient.get('/settings');
  return normalizeSystemSettings(getResponseData(response));
};

export const updateSystemSettings = async (settings) => {
  const response = await apiClient.put('/settings', systemSettingsToApi(settings));
  return normalizeSystemSettings(getResponseData(response));
};
