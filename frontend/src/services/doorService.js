import apiClient, { getResponseData } from './apiClient.js';
import { doorStatusToApi, doorToApi, normalizeDoor } from './normalizers.js';

export const getDoors = async () => {
  const response = await apiClient.get('/doors');
  return (getResponseData(response) || []).map(normalizeDoor);
};

export const getDoorById = async (id) => {
  const response = await apiClient.get(`/doors/${id}`);
  return normalizeDoor(getResponseData(response));
};

export const createDoor = async (data) => {
  const response = await apiClient.post('/doors', doorToApi(data));
  return normalizeDoor(getResponseData(response));
};

export const updateDoor = async (id, data) => {
  const response = await apiClient.put(`/doors/${id}`, doorToApi(data));
  return normalizeDoor(getResponseData(response));
};

export const deleteDoor = async (id) => {
  const response = await apiClient.delete(`/doors/${id}`);
  return normalizeDoor(getResponseData(response));
};

export const updateDoorStatus = async (id, status) => {
  const apiStatus = doorStatusToApi(status);
  const response = await apiClient.put(`/doors/${id}`, {
    status: apiStatus,
    isActive: apiStatus !== 'passive',
    lastMovement: new Date().toISOString(),
  });
  return normalizeDoor(getResponseData(response));
};
