export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Ana Panel', path: '/dashboard', icon: 'shield', permissions: ['Ana Panel görüntüleme'] },
  { id: 'residents', label: 'Site Sakinleri', path: '/site-sakinleri', icon: 'users', permissions: ['Kullanıcıları görüntüleme'] },
  { id: 'doors', label: 'Kapı ve Turnikeler', path: '/kapilar', icon: 'lock', permissions: ['Kapıları görüntüleme'] },
  { id: 'face-recognition', label: 'Yüz Tanıma', path: '/yuz-tanima', icon: 'scan-face', permissions: ['Kullanıcı düzenleme', 'Rolleri yönetme'] },
  { id: 'access-logs', label: 'Geçiş Kayıtları', path: '/gecis-kayitlari', icon: 'history', permissions: ['Logları görüntüleme'] },
  { id: 'alarms', label: 'Alarmlar', path: '/alarmlar', icon: 'bell', permissions: ['Alarmları görüntüleme'] },
  { id: 'settings', label: 'Ayarlar / Yetkilendirme', path: '/ayarlar', icon: 'settings', permissions: ['Rolleri yönetme', 'Sistem ayarlarını değiştirme'] },
];

