import apiClient, { getResponseData } from './apiClient.js';
import { normalizeAccessLog } from './normalizers.js';

export const checkAccessPermission = async (data) => {
  const response = await apiClient.post('/access-control/check', data);
  return {
    ...response.data,
    data: getResponseData(response) ? normalizeAccessLog(getResponseData(response)) : null,
  };
};

export const detectFaceFromImage = async (image) => {
  const response = await apiClient.post('/access-control/face-detect', { image });
  return {
    ...response.data,
    data: getResponseData(response) || null,
  };
};

export const recognizeFaceFromImage = async (descriptor) => {
  const response = await apiClient.post('/access-control/face-recognize', { descriptor });
  return {
    ...response.data,
    data: getResponseData(response) || null,
  };
};

export const enrollFaceSample = async (userId, descriptor) => {
  const response = await apiClient.post(`/access-control/face-enroll/${userId}`, { descriptor });
  return {
    ...response.data,
    data: getResponseData(response) || null,
  };
};

export const getFaceEnrollments = async () => {
  const response = await apiClient.get('/access-control/face-enrollments');
  return Array.isArray(getResponseData(response)) ? getResponseData(response) : [];
};

export const deleteFaceEnrollment = async (userId) => {
  const response = await apiClient.delete(`/access-control/face-enroll/${userId}`);
  return response.data;
};

export const enrollPanelFaceSample = async (panelUserId, descriptor) => {
  const response = await apiClient.post(`/auth/face-enroll/${panelUserId}`, { descriptor });
  return {
    ...response.data,
    data: getResponseData(response) || null,
  };
};

export const getPanelFaceEnrollments = async () => {
  const response = await apiClient.get('/auth/face-enrollments');
  return Array.isArray(getResponseData(response)) ? getResponseData(response) : [];
};

export const deletePanelFaceEnrollment = async (panelUserId) => {
  const response = await apiClient.delete(`/auth/face-enroll/${panelUserId}`);
  return response.data;
};
