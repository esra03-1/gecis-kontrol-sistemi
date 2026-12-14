import apiClient, { getResponseData } from './apiClient.js';
import { alarmStatusToApiValue, alarmToApi, normalizeAlarm } from './normalizers.js';

export const getAlarms = async (filters = {}) => {
  const response = await apiClient.get('/alarms', { params: filters });
  return (getResponseData(response) || []).map(normalizeAlarm);
};

export const getAlarmById = async (id) => {
  const response = await apiClient.get(`/alarms/${id}`);
  return normalizeAlarm(getResponseData(response));
};

export const createAlarm = async (data) => {
  const response = await apiClient.post('/alarms', alarmToApi(data));
  return normalizeAlarm(getResponseData(response));
};

export const updateAlarm = async (id, data) => {
  const response = await apiClient.put(`/alarms/${id}`, alarmToApi(data));
  return normalizeAlarm(getResponseData(response));
};

export const updateAlarmStatus = async (id, status) => {
  const response = await apiClient.patch(`/alarms/${id}`, { status: alarmStatusToApiValue(status) });
  return normalizeAlarm(getResponseData(response));
};

export const deleteAlarm = async (id) => {
  const response = await apiClient.delete(`/alarms/${id}`);
  return normalizeAlarm(getResponseData(response));
};
