// API Temel URL'si - Backend adresi
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

// Kullanıcı Rolleri
export const USER_ROLES = {
  ADMIN: 'admin',
  MANAGER: 'manager',
  GUARD: 'guard',
};

// Erişim Durumları
export const ACCESS_STATUS = {
  GRANTED: 'granted',
  DENIED: 'denied',
  PENDING: 'pending',
};

// Route Yolları
export const ROUTES = {
  LOGIN: '/login',
  DASHBOARD: '/dashboard',
  PERSONNEL: '/site-sakinleri',
  DOORS: '/kapilar',
  ACCESS_LOGS: '/gecis-kayitlari',
  ALARMS: '/alarmlar',
  SETTINGS: '/ayarlar',
};
