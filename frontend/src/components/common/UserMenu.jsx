import { useEffect } from 'react';
import { Icon } from './AdminComponents.jsx';

const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase('tr-TR'))
    .join('') || 'KU';

export const ProfileModal = ({ isOpen, onClose, onLogout, user }) => {
  useEffect(() => {
    if (!isOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-700 text-sm font-bold text-white">
              {getInitials(user?.name)}
            </div>
            <div>
              <h2 id="profile-modal-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
                Profilim
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Panel kullanıcısı bilgileri</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="profile-modal-x"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Profil modalını kapat"
          >
            <Icon name="x" className="h-5 w-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 p-6 sm:grid-cols-2">
          {[
            ['Ad Soyad', user?.name || '-'],
            ['Rol', user?.role?.name || '-'],
            ['E-posta', user?.email || '-'],
            ['Son giriş', user?.lastLogin ? new Date(user.lastLogin).toLocaleString('tr-TR') : '-'],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/70">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
              <p className="mt-1 text-sm font-semibold text-slate-800 dark:text-slate-100">{value}</p>
            </div>
          ))}
        </div>
        <div className="flex justify-end border-t border-slate-100 px-6 py-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 rounded-xl border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 transition-colors hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-300 dark:border-rose-500/30 dark:hover:bg-rose-500/10"
          >
            <Icon name="logout" className="h-4 w-4" />
            Çıkış Yap
          </button>
        </div>
      </div>
    </div>
  );
};

const UserMenu = ({ onProfileClick, user }) => {
  return (
    <button
      type="button"
      data-testid="navbar-profile-button"
      onClick={onProfileClick}
      className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:hover:bg-slate-800"
      aria-label="Profil modalını aç"
    >
      <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-blue-700 text-xs font-bold text-white">
        {getInitials(user?.name)}
      </div>
      <div className="hidden text-left sm:block">
        <p className="text-xs font-semibold leading-tight text-slate-700 dark:text-slate-100">{user?.name}</p>
        <p className="text-[10px] text-slate-400">{user?.role?.name}</p>
      </div>
    </button>
  );
};

export default UserMenu;
