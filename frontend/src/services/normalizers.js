const idOf = (item) => item?._id || item?.id;

const typeFromApi = {
  door: 'Kapı',
  general: 'Kapı',
  manager: 'Kapı',
  turnstile: 'Turnike',
  barrier: 'Otopark bariyeri',
};

const typeToApi = {
  Kapı: 'door',
  Turnike: 'turnstile',
  'Otopark bariyeri': 'barrier',
};

const statusFromApi = {
  active: 'Aktif',
  locked: 'Kilitli',
  maintenance: 'Bakımda',
  passive: 'Pasif',
};

const statusToApi = {
  Aktif: 'active',
  Kilitli: 'locked',
  Bakımda: 'maintenance',
  Pasif: 'passive',
};

const methodFromApi = { card: 'Kart', password: 'Şifre', face: 'Yüz tanıma', manual: 'Manuel' };
const methodToApi = { Kart: 'card', Şifre: 'password', 'Yüz tanıma': 'face', Manuel: 'manual' };

const resultFromApi = { successful: 'Başarılı', rejected: 'Reddedildi', unauthorized: 'Yetkisiz' };
const resultToApi = { Başarılı: 'successful', Reddedildi: 'rejected', Yetkisiz: 'unauthorized' };

const levelFromApi = { low: 'Düşük', medium: 'Orta', high: 'Yüksek', critical: 'Kritik' };
const levelToApi = { Düşük: 'low', Orta: 'medium', Yüksek: 'high', Kritik: 'critical' };

const roleFromApi = { resident: 'Sakin', manager: 'Yönetici', admin: 'Admin' };
const roleToApi = { Sakin: 'resident', Yönetici: 'manager', Admin: 'admin' };

const formatRoles = (roles = []) =>
  roles
    .map((role) => roleFromApi[role] || role)
    .filter(Boolean)
    .join(', ');

const alarmTypeFromApi = {
  unauthorized_card: 'Yetkisiz kart',
  expired_permission: 'Süresi dolmuş yetki',
  forced_entry: 'Zorla giriş',
  repeated_failure: 'Tekrarlı başarısız deneme',
  unknown_face: 'Tanınmayan yüz',
};

const alarmTypeToApi = Object.fromEntries(Object.entries(alarmTypeFromApi).map(([key, value]) => [value, key]));
const alarmStatusFromApi = { new: 'Yeni', reviewing: 'İnceleniyor', resolved: 'Çözüldü' };
const alarmStatusToApi = { Yeni: 'new', İnceleniyor: 'reviewing', Çözüldü: 'resolved' };

const lockModeFromApi = { active: 'Aktif', locked: 'Kilitli', passive: 'Pasif' };
const lockModeToApi = { Aktif: 'active', Kilitli: 'locked', Pasif: 'passive' };

const createCode = (value) =>
  String(value || `DOOR-${Date.now()}`)
    .trim()
    .toLocaleUpperCase('tr-TR')
    .replaceAll('İ', 'I')
    .replaceAll('Ş', 'S')
    .replaceAll('Ö', 'O')
    .replaceAll('Ü', 'U')
    .replaceAll('Ğ', 'G')
    .replaceAll('Ç', 'C')
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');

export const normalizeDoor = (door) => ({
  ...door,
  id: idOf(door),
  type: typeFromApi[door.doorType] || door.type || 'Kapı',
  status: statusFromApi[door.status] || (door.isActive === false ? 'Pasif' : 'Aktif'),
  lastMovement: door.lastMovement || door.updatedAt || door.createdAt || new Date().toISOString(),
  deviceCode: door.deviceCode || door.code || '',
  authorizedGroup: formatRoles(door.allowedRoles) || door.authorizedGroup || 'Tüm Kullanıcılar',
});

export const doorToApi = (door) => {
  const status = statusToApi[door.status] || door.status || 'active';
  return {
    name: door.name?.trim(),
    code: createCode(door.code || door.deviceCode || door.name),
    doorType: typeFromApi[door.doorType] === door.type ? door.doorType : typeToApi[door.type] || 'door',
    status,
    location: door.location?.trim() || '',
    allowedRoles: door.allowedRoles || ['resident', 'manager', 'admin'],
    deviceCode: door.deviceCode?.trim() || '',
    authorizedGroup: formatRoles(door.allowedRoles) || 'Tüm Kullanıcılar',
    lastMovement: door.lastMovement || new Date().toISOString(),
    description: door.description || '',
    isActive: status !== 'passive',
  };
};

export const doorStatusToApi = (status) => statusToApi[status] || status;

export const normalizeAccessLog = (log) => {
  const userName = log.user
    ? `${log.user.firstName || ''} ${log.user.lastName || ''}`.trim()
    : log.detectedUserName || 'Bilinmeyen Kullanıcı';
  const resultType =
    log.resultType || (log.accessStatus === 'granted' ? 'successful' : log.user ? 'rejected' : 'unauthorized');
  return {
    ...log,
    id: idOf(log),
    userName,
    identity: log.user?.identityNo || log.user?.cardId || log.cardId || idOf(log.user) || 'UNKNOWN',
    doorName: log.door?.name || log.doorName || 'Bilinmeyen Kapı',
    dateTime: log.accessTime || log.dateTime || log.createdAt,
    status: resultFromApi[resultType] || 'Reddedildi',
    method: methodFromApi[log.accessMethod] || log.method || 'Manuel',
    description: log.reason || log.description || 'Açıklama bulunmuyor.',
    securityLevel:
      levelFromApi[log.securityLevel] || (resultType === 'successful' ? 'Düşük' : resultType === 'unauthorized' ? 'Kritik' : 'Yüksek'),
  };
};

export const accessLogFiltersToApi = (filters) => ({
  search: filters.search || undefined,
  doorName: filters.doorName && filters.doorName !== 'all' ? filters.doorName : undefined,
  resultType: filters.status && filters.status !== 'all' ? resultToApi[filters.status] : undefined,
  accessMethod: filters.method && filters.method !== 'all' ? methodToApi[filters.method] : undefined,
  startDate: filters.startDate || undefined,
  endDate: filters.endDate || undefined,
});

export const accessLogToApi = (log) => ({
  user: log.userId || log.user || undefined,
  door: log.doorId || log.door,
  accessMethod: methodToApi[log.method] || log.accessMethod,
  accessStatus: (resultToApi[log.status] || log.resultType) === 'successful' ? 'granted' : 'denied',
  resultType: resultToApi[log.status] || log.resultType,
  securityLevel: levelToApi[log.securityLevel] || log.securityLevel,
  reason: log.description || log.reason || '',
  detectedUserName: log.userName || log.detectedUserName || '',
  cardId: log.identity || log.cardId || '',
  confidenceScore: log.confidenceScore ?? null,
  deviceInfo: log.deviceInfo || '',
  imagePath: log.imagePath || '',
});

export const normalizeAlarm = (alarm) => ({
  ...alarm,
  id: idOf(alarm),
  userName:
    alarm.userName ||
    (alarm.user ? `${alarm.user.firstName || ''} ${alarm.user.lastName || ''}`.trim() : 'Bilinmeyen Kullanıcı'),
  doorName: alarm.doorName || alarm.door?.name || 'Bilinmeyen Kapı',
  dateTime: alarm.occurredAt || alarm.dateTime || alarm.createdAt,
  type: alarmTypeFromApi[alarm.alarmType] || alarm.type || 'Tekrarlı başarısız deneme',
  priority: levelFromApi[alarm.priority] || alarm.priority || 'Orta',
  status: alarmStatusFromApi[alarm.status] || alarm.status || 'Yeni',
});

export const alarmToApi = (alarm) => ({
  title: alarm.title,
  user: alarm.userId || alarm.user?._id || undefined,
  userName: alarm.userName,
  door: alarm.doorId || alarm.door?._id || undefined,
  doorName: alarm.doorName,
  alarmType: alarmTypeToApi[alarm.type] || alarm.alarmType,
  priority: levelToApi[alarm.priority] || alarm.priority,
  status: alarmStatusToApi[alarm.status] || alarm.status,
  description: alarm.description || '',
  occurredAt: alarm.dateTime || alarm.occurredAt,
});

export const alarmStatusToApiValue = (status) => alarmStatusToApi[status] || status;

export const normalizeRole = (role) => ({ ...role, id: idOf(role) });

export const normalizePanelUser = (user) => ({
  ...user,
  id: idOf(user),
  roleId: idOf(user.role) || user.roleId,
  status: user.status === 'passive' ? 'Pasif' : 'Aktif',
});

export const normalizeSystemSettings = (settings) => ({
  sessionTimeout: settings?.sessionTimeout ?? 30,
  alarmNotifications: settings?.alarmNotifications ?? true,
  defaultLockMode: lockModeFromApi[settings?.defaultLockMode] || settings?.defaultLockMode || 'Aktif',
  logRetentionDays: settings?.logRetentionDays ?? 180,
});

export const systemSettingsToApi = (settings) => ({
  ...settings,
  defaultLockMode: lockModeToApi[settings.defaultLockMode] || settings.defaultLockMode,
});

export const normalizeResident = (user) => {
  const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim();
  return {
    ...user,
    id: idOf(user),
    fullName,
    tcNo: user.identityNo || '',
    phone: user.phone || '',
    email: user.email || '',
    role: user.role || 'resident',
    roleLabel: roleFromApi[user.role] || user.role || 'Sakin',
    cardId: user.cardId || '',
    status: user.isActive === false ? 'passive' : 'active',
    unit: user.apartmentNo || '',
    avatar: fullName
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase('tr-TR'))
      .join(''),
  };
};

export const residentToApi = (resident) => {
  const parts = (resident.fullName || '').trim().split(/\s+/).filter(Boolean);
  const lastName = parts.length > 1 ? parts.pop() : '-';
  return {
    firstName: parts.join(' ') || (resident.fullName || '').trim(),
    lastName,
    identityNo: resident.tcNo?.trim() || undefined,
    phone: resident.phone?.trim() || '',
    email: resident.email?.trim() || undefined,
    cardId: resident.cardId?.trim() || undefined,
    apartmentNo: resident.unit?.trim() || '',
    isActive: resident.status === 'active',
    role: roleToApi[resident.role] || resident.role || 'resident',
  };
};

export const normalizeDashboard = (summary) => ({
  stats: summary?.stats || {},
  recentAccess: (summary?.recentAccess || []).map(normalizeAccessLog),
  doors: (summary?.doors || []).map(normalizeDoor),
});
