import { Fragment, useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Icon, NotificationDropdown, ProfileModal, UserMenu } from '../components/common';
import { useTheme } from '../hooks/useTheme.js';
import { getAlarms } from '../services/alarmService.js';
import { useAuth } from '../hooks/useAuth.js';

import { NAV_ITEMS } from '../routes/navigation.js';

const PAGE_TITLES = {
  '/sakin-ekle': 'Yeni Sakin Ekle',
  '/kapilar': 'Kapı ve Turnikeler',
  '/yuz-tanima': 'Yüz Tanıma',
  '/gecis-kayitlari': 'Geçiş Kayıtları',
  '/alarmlar': 'Alarmlar',
  '/ayarlar': 'Ayarlar ve Yetkilendirme',
};

const PAGE_DESCRIPTIONS = {
  '/dashboard': 'Günlük hareketler ve kapı durumları',
  '/site-sakinleri': 'Sakinler, daireler ve kart bilgileri',
  '/sakin-ekle': 'Kimlik, iletişim ve erişim bilgileri',
  '/kapilar': 'Geçiş noktaları ve cihaz durumları',
  '/alarmlar': 'Öncelikler ve inceleme durumları',
  '/ayarlar': 'Roller, hesaplar ve sistem tercihleri',
  '/yuz-tanima': 'Kapı ve panel için yüz kaydı',
  '/gecis-kayitlari': 'Kapı hareketleri ve panel işlemleri'
};

const mobileLabels = {
  dashboard: 'Panel', residents: 'Sakinler', doors: 'Kapılar',
  'access-logs': 'Kayıtlar', alarms: 'Alarmlar',
};

const sectionOf = id => ({
  dashboard: 'Genel bakış', residents: 'Erişim yönetimi', doors: 'Erişim yönetimi',
  'face-recognition': 'Erişim yönetimi', 'access-logs': 'İzleme', alarms: 'İzleme', settings: 'Yönetim',
})[id];

const DashboardLayout = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark, toggleTheme } = useTheme();
  const { hasAnyPermission, hasPermission, logout, user } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [alarmNotifications, setAlarmNotifications] = useState([]);
  useEffect(() => {
    if (!sidebarOpen) return;
    document.getElementById('close-menu')?.focus();
    const close = (event) => {
      if (event.key === 'Escape' || event.matches) setSidebarOpen(false);
    };
    const desktop = window.matchMedia('(min-width: 64rem)');
    desktop.addEventListener('change', close);
    window.addEventListener('keydown', close);
    return () => {
      desktop.removeEventListener('change', close);
      window.removeEventListener('keydown', close);
      document.getElementById('sidebar-toggle')?.focus();
    };
  }, [sidebarOpen]);

  const canViewAlarms = hasPermission('Alarmları görüntüleme') && user?.alarmNotifications !== false;
  const readKey = 'gks.notifications.' + user?.id;
  const [readIds, setReadIds] = useState(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(readKey) || '[]');
      return new Set(Array.isArray(ids) ? ids : []);
    } catch { return new Set(); }
  });
  const [alarmRevision, setAlarmRevision] = useState(0);
  useEffect(() => {
    const reload = () => setAlarmRevision(value => value + 1);
    window.addEventListener('gks:alarms-changed', reload);
    return () => window.removeEventListener('gks:alarms-changed', reload);
  }, []);
  const visibleNavItems = useMemo(
    () => NAV_ITEMS.filter((item) => hasAnyPermission(item.permissions)),
    [hasAnyPermission],
  );

  useEffect(() => {
    let cancelled = false;

    if (!canViewAlarms) {
      setAlarmNotifications([]);
      return undefined;
    }

    getAlarms()
      .then((alarms) => {
        if (!cancelled) setAlarmNotifications(alarms);
      })
      .catch(() => {
        if (!cancelled) setAlarmNotifications([]);
      });

    return () => {
      cancelled = true;
    };
  }, [canViewAlarms, location.pathname, alarmRevision, activeMenu]);

  const newAlarmCount = useMemo(
    () => alarmNotifications.filter((alarm) => alarm.status === 'Yeni' && !readIds.has(alarm.id)).length,
    [alarmNotifications, readIds],
  );
  const notifications = useMemo(
    () =>
      alarmNotifications.map((alarm) => ({
        id: alarm.id,
        title: alarm.title,
        description: `${alarm.doorName}: ${alarm.description || alarm.type}`,
        time: new Date(alarm.dateTime).toLocaleString('tr-TR', {
          dateStyle: 'short',
          timeStyle: 'short',
        }),
        status: alarm.priority,
        unread: alarm.status === 'Yeni' && !readIds.has(alarm.id),
      })),
    [alarmNotifications, readIds],
  );

  const shortcuts = visibleNavItems.filter(item => mobileLabels[item.id]);
  const activeItem = visibleNavItems.find((item) => item.path === location.pathname);
  const activeLabel = activeItem?.label ?? PAGE_TITLES[location.pathname] ?? 'Ana Panel';
  const openProfileModal = () => {
    setActiveMenu(null);
    setIsProfileModalOpen(true);
  };
  const closeProfileModal = () => setIsProfileModalOpen(false);
  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };
  const markNotificationsAsRead = () => {
    const ids = alarmNotifications.filter(alarm => alarm.status === 'Yeni').map(alarm => alarm.id);
    localStorage.setItem(readKey, JSON.stringify(ids));
    setReadIds(new Set(ids));
  };

  return (
    <div className="workspace flex h-dvh w-full overflow-hidden bg-slate-100 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-[110] bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside id="navigation"
        className={[
          'fixed inset-y-0 left-0 z-[120] flex w-64 flex-col bg-slate-950 shadow-2xl',
          'transition-transform duration-300 ease-in-out',
          sidebarOpen ? 'translate-x-0' : 'invisible -translate-x-full',
          'lg:visible lg:static lg:translate-x-0',
        ].join(' ')}
        aria-label="Yan menü"
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-6 py-5">
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-500 to-blue-700 text-white shadow-lg shadow-blue-500/30">
            <Icon name="shield" className="h-5 w-5" />
          </div>
          <div>
            <p className="text-lg font-bold leading-tight text-white">GKS Panel</p>
            <p className="text-[10px] font-medium uppercase tracking-widest text-slate-400">Geçiş Kontrol</p>
          </div>
        </div>

        <button id="close-menu" type="button" onClick={() => setSidebarOpen(false)}
          className="absolute right-2 top-5 h-10 w-10 rounded-lg text-2xl text-white hover:bg-slate-800 lg:hidden" aria-label="Menüyü kapat">×</button>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">

          {visibleNavItems.map((item, index) => {
            const isActive = location.pathname === item.path;
            const group = sectionOf(item.id);
            return (
              <Fragment key={item.id}>
                {group !== sectionOf(visibleNavItems[index - 1]?.id) && <p className="nav-heading">{group}</p>}
                <button
                  id={`nav-${item.id}`}
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    navigate(item.path);
                  }}
                  className={[
                    'group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white',
                  ].join(' ')}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <span className={isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'}>
                    <Icon name={item.icon} className="h-5 w-5" />
                  </span>
                  <span className="flex-1 text-left">{item.label}</span>
                  {item.id === 'alarms' && newAlarmCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1.5 text-[10px] font-bold text-white">
                      {newAlarmCount}
                    </span>
                  )}
                </button>
              </Fragment>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-4">
          <button
            type="button"
            onClick={openProfileModal}
            className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-slate-900 px-3 py-3 text-left ring-1 ring-white/5 transition-colors hover:bg-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-400"
            aria-label="Profilimi aç"
          >
            <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-500 to-blue-700 text-xs font-bold text-white">
              {user?.name
                ?.split(' ')
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0]?.toLocaleUpperCase('tr-TR'))
                .join('') || 'KU'}
            </div>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
              <p className="truncate text-[10px] text-slate-400">{user?.email}</p>
            </div>
          </button>
        </div>
      </aside>

      <div inert={sidebarOpen} className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="sticky top-0 z-[100] isolate flex flex-shrink-0 items-center gap-2 sm:gap-4 border-b border-slate-200 bg-white px-3 py-3.5 shadow-sm sm:px-6 dark:border-slate-800 dark:bg-slate-900">
          <button
            id="sidebar-toggle" aria-expanded={sidebarOpen} aria-controls="navigation"
            type="button"
            onClick={() => setSidebarOpen((current) => !current)}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Menüyü aç/kapat"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-bold tracking-tight text-slate-800 sm:text-[22px] dark:text-slate-100">{activeLabel}</h1>
            <p className="hidden text-xs text-slate-400 sm:block">{PAGE_DESCRIPTIONS[location.pathname]}</p>
          </div>

          <div className="ml-auto flex items-center gap-2">
            {canViewAlarms && (
              <NotificationDropdown
                notifications={notifications}
                isOpen={activeMenu === 'notifications'}
                onToggle={() => setActiveMenu((current) => (current === 'notifications' ? null : 'notifications'))}
                onClose={() => setActiveMenu(null)}
                onMarkAllAsRead={markNotificationsAsRead}
              />
            )}
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
              aria-label={isDark ? 'Açık tema' : 'Koyu tema'}
              title={isDark ? 'Açık tema' : 'Koyu tema'}
            >
              {isDark ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2" />
                  <path d="M12 20v2" />
                  <path d="m4.93 4.93 1.41 1.41" />
                  <path d="m17.66 17.66 1.41 1.41" />
                  <path d="M2 12h2" />
                  <path d="M20 12h2" />
                  <path d="m6.34 17.66-1.41 1.41" />
                  <path d="m19.07 4.93-1.41 1.41" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5">
                  <path d="M21 12.8A8.5 8.5 0 1 1 11.2 3 6.5 6.5 0 0 0 21 12.8z" />
                </svg>
              )}
            </button>
            <span className="mx-1 h-6 w-px bg-slate-200 dark:bg-slate-800" aria-hidden="true" />
            <UserMenu user={user} onProfileClick={openProfileModal} />
          </div>
        </header>

        <main key={location.pathname} className="flex-1 overflow-y-auto bg-slate-100 dark:bg-slate-950">
          <Outlet />
        </main>
        {shortcuts.length > 0 && (
          <nav className="mobile-shortcuts" aria-label="Hızlı erişim">
            {shortcuts.map(item => (
              <NavLink key={item.id} to={item.path} onClick={() => setActiveMenu(null)}>
                <Icon name={item.icon} className="h-5 w-5" />
                {mobileLabels[item.id]}
              </NavLink>
            ))}
          </nav>
        )}
      </div>
      <ProfileModal user={user} isOpen={isProfileModalOpen} onClose={closeProfileModal} onLogout={handleLogout} />
    </div>
  );
};

export default DashboardLayout;
