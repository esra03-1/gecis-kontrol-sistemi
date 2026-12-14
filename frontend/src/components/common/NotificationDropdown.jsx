import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from './AdminComponents.jsx';

const statusClass = {
  Kritik: 'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
  Yüksek: 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300',
  Orta: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  Düşük: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  Uyarı: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  Bilgi: 'bg-sky-100 text-sky-700 dark:bg-sky-500/15 dark:text-sky-300',
  Tamamlandı: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
};

const NotificationDropdown = ({ notifications = [], isOpen, onToggle, onClose, onMarkAllAsRead }) => {
  const wrapperRef = useRef(null);
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const [actionError, setActionError] = useState('');
  const unreadCount = useMemo(() => notifications.filter((item) => item.unread).length, [notifications]);

  useEffect(() => {
    if (!isOpen) return undefined;

    const handlePointerDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        onClose();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  const markAllAsRead = async () => {
    setIsMarkingRead(true);
    setActionError('');
    try {
      await onMarkAllAsRead?.();
    } catch (error) {
      setActionError(error.message || 'Bildirimler güncellenemedi.');
    } finally {
      setIsMarkingRead(false);
    }
  };

  return (
    <div className="relative z-[105]" ref={wrapperRef}>
      <button
        id="notifications-btn"
        type="button"
        onClick={onToggle}
        className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-400 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        aria-label="Bildirimler"
        aria-expanded={isOpen}
      >
        <Icon name="bell" className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white ring-2 ring-white dark:ring-slate-900">
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed right-4 top-16 sm:absolute sm:right-0 sm:top-full z-[110] isolate mt-2 w-[min(360px,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-100 bg-white opacity-100 !shadow-2xl shadow-slate-900/25 ring-1 ring-slate-900/5 dark:border-slate-700 dark:bg-slate-900 dark:shadow-black/50 dark:ring-white/5">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
            <div>
              <p className="text-sm font-bold text-slate-800 dark:text-slate-100">Bildirimler</p>
              <p className="text-xs text-slate-400">{unreadCount > 0 ? `${unreadCount} okunmamış bildirim` : 'Tüm bildirimler okundu'}</p>
            </div>
            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0 || isMarkingRead}
              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-blue-600 transition-colors hover:bg-blue-50 disabled:text-slate-300 dark:text-blue-300 dark:hover:bg-blue-500/10 dark:disabled:text-slate-600"
            >
              {isMarkingRead ? 'Güncelleniyor...' : 'Tümünü okundu yap'}
            </button>
          </div>

          {actionError && (
            <p className="border-b border-rose-100 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
              {actionError}
            </p>
          )}

          {notifications.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">Bildirim yok</p>
              <p className="mt-1 text-xs text-slate-400">Yeni sistem olayları burada görünür.</p>
            </div>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={[
                    'border-b border-slate-100 px-4 py-3 last:border-b-0 dark:border-slate-800',
                    notification.unread ? 'bg-blue-50 dark:bg-slate-800' : 'bg-white dark:bg-slate-900',
                  ].join(' ')}
                >
                  <div className="flex items-start gap-3">
                    <span className={['mt-1 h-2 w-2 rounded-full', notification.unread ? 'bg-blue-500' : 'bg-slate-300 dark:bg-slate-600'].join(' ')} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">{notification.title}</p>
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusClass[notification.status]}`}>
                          {notification.status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs leading-5 text-slate-500 dark:text-slate-400">{notification.description}</p>
                      <p className="mt-1 text-[11px] font-medium text-slate-400">{notification.time}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
