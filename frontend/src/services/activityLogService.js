import apiClient, { getResponseData } from './apiClient.js';

export const getActivityLogs = async (filters = {}) => {
  const response = await apiClient.get('/activity-logs', {
    params: {
      search: filters.search || undefined,
      category: filters.category && filters.category !== 'all' ? filters.category : undefined,
      status: filters.status && filters.status !== 'all' ? filters.status : undefined,
      startDate: filters.startDate || undefined,
      endDate: filters.endDate || undefined,
    },
  });
  return getResponseData(response) || [];
};
