import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getDashboardSummary } from '../../services/dashboardService.js';
import { useAuth } from '../../hooks/useAuth.js';
import { Icon } from '../../components/common';

const STAT_CARDS = [
  {
    id: 'total-residents',
    title: 'Toplam Sakin',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
           strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    gradient: 'from-blue-500 to-blue-700',
  },
  {
    id: 'active-doors',
    title: 'Aktif Kapılar',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
           strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
        <circle cx="8.5" cy="12" r="1.5" />
        <path d="M15 12h.01" />
      </svg>
    ),
    gradient: 'from-emerald-500 to-teal-600',
  },
  {
    id: 'today-access',
    title: 'Bugünkü Geçiş',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
           strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    gradient: 'from-sky-500 to-blue-600',
  },
  {
    id: 'alerts',
    title: 'Açık Alarmlar',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
           strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
        <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
        <line x1="12" y1="9" x2="12" y2="13" />
        <line x1="12" y1="17" x2="12.01" y2="17" />
      </svg>
    ),
    gradient: 'from-rose-500 to-red-600',
  },
];

/* ── Dashboard İçeriği (Layout DashboardLayout tarafından sarılıyor) ── */
const Dashboard = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canViewLogs = hasPermission('Logları görüntüleme');
  const canViewDoors = hasPermission('Kapıları görüntüleme');
  const [summary, setSummary] = useState({ stats: {}, recentAccess: [], doors: [] });
  const [updated, setUpdated] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadSummary = async () => {
    setLoading(true);
    setError('');
    try {
      setSummary(await getDashboardSummary());
      setUpdated(new Date());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSummary();
  }, []);

  const statCards = useMemo(
    () =>
      STAT_CARDS.map((card) => {
        if (card.id === 'total-residents') {
          return { ...card, value: summary.stats.totalResidents || 0, change: 'Kayıtlı site sakini' };
        }
        if (card.id === 'active-doors') {
          return { ...card, value: summary.stats.activeDoors || 0, change: `${summary.stats.maintenanceDoors || 0} bakımda` };
        }
        if (card.id === 'today-access') {
          return { ...card, value: summary.stats.todayAccess || 0, change: 'Bugünkü toplam hareket' };
        }
        return { ...card, value: summary.stats.openAlerts || 0, change: `${summary.stats.criticalAlerts || 0} kritik` };
      }),
    [summary.stats],
  );

  const alerts = summary.stats.openAlerts;
  if ((loading || error) && !updated) return (
    <div className="m-6 rounded-2xl bg-white p-6 text-center" role={error ? 'alert' : 'status'}>
      <p>{error || 'Ana panel yükleniyor…'}</p>
      {error && <button className="mt-4 rounded-xl bg-blue-600 px-5 py-3 text-white" onClick={loadSummary}>Tekrar dene</button>}
    </div>
  );

  return (
    <div className="mx-auto max-w-[1500px] space-y-5 px-4 py-5 sm:px-6">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-slate-950 via-blue-950 to-blue-800 p-5 text-white sm:p-7" aria-label="Sistem özeti">
        <div aria-live="polite">
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-blue-200">Günlük özet · {updated.toLocaleDateString('tr-TR',{day:'numeric',month:'long'})}</p>
          <h2 className="text-xl font-bold sm:text-2xl">{alerts ? alerts + ' açık alarm var' : 'Açık alarm yok'}</h2>
          <p className="mt-1 text-sm text-blue-100">Son güncelleme {updated.toLocaleTimeString('tr-TR')}</p>
          {error && <p role="alert" className="mt-2 text-amber-200">Veriler yenilenemedi. Son alınan kayıtlar gösteriliyor.</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          {alerts > 0 && hasPermission('Alarmları görüntüleme') && <button className="rounded-xl bg-amber-300 px-4 py-3 text-sm font-semibold text-slate-950 hover:bg-amber-200" onClick={() => navigate('/alarmlar')}>Alarmları incele</button>}
          <button className="rounded-xl border border-white/40 px-4 py-3 text-sm font-semibold hover:bg-white/15" onClick={loadSummary} disabled={loading}>{loading ? 'Yenileniyor…' : 'Yenile'}</button>
        </div>
      </section>

      {/* ── Stat Cards ─────────────────────────────────── */}
      <section aria-label="Özet istatistikler">
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
          {statCards.map((card) => (
            <article
              key={card.id}
              id={card.id}
              className="bg-white rounded-2xl p-3 sm:p-5 shadow-sm border border-slate-100"
            >
              <div className="flex items-start justify-between mb-4">
                <div>
                  <p className="text-xs font-medium text-slate-500 mb-1">{card.title}</p>
                  <p className="text-2xl font-bold text-slate-800 tracking-tight">{card.value}</p>
                </div>
                <div className={`hidden sm:flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br ${card.gradient} text-white shadow-md`}>
                  {card.icon}
                </div>
              </div>

              <p className="text-xs text-slate-500">{card.change}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ── Bottom Grid ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Recent Access Log */}
        <section
          className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"
          aria-label="Son geçiş kayıtları"
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <div>
              <h2 className="text-sm font-semibold text-slate-800">Son Geçiş Kayıtları</h2>
              <p className="text-xs text-slate-400 mt-0.5">En son 6 hareket</p>
            </div>
            {canViewLogs && <button
              id="view-all-access-btn"
              type="button"
              onClick={() => navigate('/gecis-kayitlari')}
              className="text-xs font-medium text-blue-600 hover:text-blue-800 transition-colors"
            >
              Tümünü Gör →
            </button>}
          </div>

          <div className="divide-y divide-slate-50">
            {!summary.recentAccess.length && <p className="p-5 text-sm text-slate-500">{canViewLogs ? 'Henüz geçiş kaydı yok.' : 'Geçiş kayıtları için görüntüleme izni gerekli.'}</p>}
            {summary.recentAccess.map((entry) => (
              <div key={entry.id} className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50/70 transition-colors">
                {/* Status circle */}
                <div className={[
                  'flex items-center justify-center w-8 h-8 rounded-full text-white flex-shrink-0',
                  entry.status === 'Başarılı' ? 'bg-emerald-500' : 'bg-rose-500',
                ].join(' ')}>
                  {entry.status === 'Başarılı'
                    ? <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
                               strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    : <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
                               strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                  }
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{entry.userName}</p>
                  <p className="text-xs text-slate-400 truncate">{entry.doorName}</p>
                </div>
                <div className="text-right flex-shrink-0">
                  <span className={[
                    'inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold',
                    entry.status === 'Başarılı'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700',
                  ].join(' ')}>
                    {entry.status === 'Başarılı' ? 'İzinli' : entry.status}
                  </span>
                  <p className="text-[10px] text-slate-400 mt-0.5">{new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(entry.dateTime))}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Door Status */}
        <section
          className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"
          aria-label="Kapı durumları"
        >
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-800">Kapı Durumları</h2>
            <p className="text-xs text-slate-400 mt-0.5">İlk 6 kapı</p>
          </div>

          <div className="px-5 py-3 space-y-2.5">
            {!summary.doors.length && <p className="text-sm text-slate-500">{canViewDoors ? 'Henüz kapı eklenmedi.' : 'Kapıları görüntüleme izni gerekli.'}</p>}
            {summary.doors.map((door) => (
              <div key={door.id} className="flex items-center justify-between py-1">
                <div className="flex items-center gap-2.5">
                  <span className={[
                    'w-2 h-2 rounded-full flex-shrink-0',
                    door.status === 'Aktif'
                      ? 'bg-emerald-500 shadow-sm shadow-emerald-400/60'
                      : door.status === 'Kilitli'
                      ? 'bg-amber-400'
                      : 'bg-rose-400',
                  ].join(' ')} aria-hidden="true" />
                  <span className="text-xs text-slate-700 font-medium">{door.name}</span>
                </div>
                <span className={[
                  'text-[10px] font-semibold px-2 py-0.5 rounded-full',
                  door.status === 'Aktif'
                    ? 'bg-emerald-100 text-emerald-700'
                    : door.status === 'Kilitli'
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-rose-100 text-rose-600',
                ].join(' ')}>
                  {door.status}
                </span>
              </div>
            ))}
          </div>

          {(canViewDoors || canViewLogs) && <div className="space-y-2 px-5 pb-5 pt-2">
            {canViewLogs && (
              <button
                id="start-face-recognition-btn"
                type="button"
                onClick={() => navigate('/yuz-tanima')}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-400"
              >
                <Icon name="scan-face" />
                Yüz Tanıma Testi
              </button>
            )}
            {canViewDoors && (
            <button
              id="manage-all-doors-btn"
              type="button"
              onClick={() => navigate('/kapilar')}
              className="w-full rounded-lg border border-slate-200 py-2 text-xs font-semibold text-slate-600 transition-all duration-200 hover:border-blue-200 hover:bg-blue-50 hover:text-blue-700"
            >
              Tüm Kapıları Yönet
            </button>
            )}
          </div>}
        </section>
      </div>

    </div>
  );
};

export default Dashboard;
