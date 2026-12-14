import apiClient, { getResponseData } from './apiClient.js';
import { normalizeDashboard } from './normalizers.js';

export const getDashboardSummary = async () => {
  const data = getResponseData(await apiClient.get('/dashboard/summary'));
  if (!Number.isFinite(data?.stats?.openAlerts)) throw new Error('Panel özeti alınamadı.');
  return normalizeDashboard(data);
};
