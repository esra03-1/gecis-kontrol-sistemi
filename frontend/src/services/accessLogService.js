import apiClient, { getResponseData } from './apiClient.js';
import { accessLogFiltersToApi, accessLogToApi, normalizeAccessLog } from './normalizers.js';

export const getAccessLogs = async (filters = {}) => {
  const response = await apiClient.get('/access-logs', { params: accessLogFiltersToApi(filters) });
  return (getResponseData(response) || []).map(normalizeAccessLog);
};

export const getAccessLogById = async (id) => {
  const response = await apiClient.get(`/access-logs/${id}`);
  return normalizeAccessLog(getResponseData(response));
};

export const getAccessLogsByUser = async (userId) => {
  const response = await apiClient.get(`/access-logs/user/${userId}`);
  return (getResponseData(response) || []).map(normalizeAccessLog);
};

export const getAccessLogsByDoor = async (doorId) => {
  const response = await apiClient.get(`/access-logs/door/${doorId}`);
  return (getResponseData(response) || []).map(normalizeAccessLog);
};

export const createAccessLog = async (data) => {
  const response = await apiClient.post('/access-logs', accessLogToApi(data));
  return normalizeAccessLog(getResponseData(response));
};
