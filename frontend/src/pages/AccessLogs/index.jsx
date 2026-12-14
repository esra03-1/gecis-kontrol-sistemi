import { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  ApiFeedback,
  DataTable,
  Field,
  FilterPanel,
  FilterSelect,
  FormModal,
  Icon,
  SearchInput,
  StatCard,
  StatusBadge,
  inputClass,
} from '../../components/common';
import { getAccessLogs } from '../../services/accessLogService.js';
import { getDoors } from '../../services/doorService.js';
import LogTypeTabs from './LogTypeTabs.jsx';
import SystemActivityLogs from './SystemActivityLogs.jsx';

const statusOptions = [
  { value: 'all', label: 'Tüm durumlar' },
  { value: 'Başarılı', label: 'Başarılı' },
  { value: 'Reddedildi', label: 'Reddedildi' },
  { value: 'Yetkisiz', label: 'Yetkisiz' },
];

const methodOptions = [
  { value: 'all', label: 'Tüm yöntemler' },
  { value: 'Kart', label: 'Kart' },
  { value: 'Şifre', label: 'Şifre' },
  { value: 'Yüz tanıma', label: 'Yüz tanıma' },
  { value: 'Manuel', label: 'Manuel' },
];

const formatDate = (value) =>
  new Intl.DateTimeFormat('tr-TR', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(value));

const formatTime = (value) =>
  new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));

const AccessLogs = () => {
  const [activeTab, setActiveTab] = useState('access');
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    doorName: 'all',
    status: 'all',
    method: 'all',
    startDate: '',
    endDate: '',
  });
  const [detail, setDetail] = useState(null);
  const [doors, setDoors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (filters.startDate && filters.endDate && filters.startDate > filters.endDate) {
      setLoading(false);
      setLogs([]);
      setError('Başlangıç tarihi bitiş tarihinden sonra olamaz.');
      return undefined;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const data = await getAccessLogs(filters);
        if (active) setLogs(data);
      } catch (requestError) {
        if (active) setError(requestError.message);
      } finally {
        if (active) setLoading(false);
      }
    }, filters.search ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [filters]);

  useEffect(() => {
    getDoors().then(setDoors).catch(() => setDoors([]));
  }, []);

  const stats = useMemo(() => {
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
    const todayLogs = logs.filter((log) => new Date(log.dateTime).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }) === today);
    return {
      today: todayLogs.length,
      successful: todayLogs.filter((log) => log.status === 'Başarılı').length,
      denied: todayLogs.filter((log) => log.status === 'Reddedildi').length,
      unauthorized: todayLogs.filter((log) => log.status === 'Yetkisiz').length,
    };
  }, [logs]);

  const updateFilter = (key, value) => setFilters((prev) => ({ ...prev, [key]: value }));

  const clearFilters = () => {
    setFilters({ search: '', doorName: 'all', status: 'all', method: 'all', startDate: '', endDate: '' });
  };

  const columns = [
    {
      key: 'userName',
      header: 'Kullanıcı',
      render: (log) => (
        <div>
          <p className="font-semibold text-slate-700">{log.userName}</p>
          <p className="font-mono text-xs text-slate-400">{log.identity}</p>
        </div>
      ),
    },
    { key: 'doorName', header: 'Kapı' },
    {
      key: 'dateTime',
      header: 'Tarih / Saat',
      render: (log) => (
        <div>
          <p>{formatDate(log.dateTime)}</p>
          <p className="text-xs text-slate-400">{formatTime(log.dateTime)}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Durum', render: (log) => <StatusBadge value={log.status} /> },
    { key: 'method', header: 'Yöntem' },
    { key: 'securityLevel', header: 'Seviye', render: (log) => <StatusBadge value={log.securityLevel} /> },
    {
      key: 'description',
      header: 'Açıklama',
      render: (log) => (
        <p className="max-w-56 text-sm text-slate-500">
          {log.description}
        </p>
      ),
    },
    {
      key: 'actions',
      header: 'Detay',
      render: (log) => (
        <button
          type="button"
          onClick={() => setDetail(log)}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-blue-50 hover:text-blue-700"
        >
          <Icon name="eye" />
          Gör
        </button>
      ),
    },
  ];

  const doorOptions = [
    { value: 'all', label: 'Tüm kapılar' },
    ...doors.map((door) => ({ value: door.name, label: door.name })),
  ];

  if (activeTab === 'activity') {
    return <SystemActivityLogs onTabChange={setActiveTab} />;
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <LogTypeTabs activeTab="access" onChange={setActiveTab} />

      <ApiFeedback loading={loading} error={error} />

      <div className="metrics">
        <StatCard title="Bugünkü Geçiş" value={stats.today} tone="blue" icon={<Icon name="shield" />} />
        <StatCard title="Başarılı" value={stats.successful} tone="emerald" icon={<Icon name="check" />} />
        <StatCard title="Reddedilen" value={stats.denied} tone="amber" icon={<Icon name="x" />} />
        <StatCard title="Yetkisiz Deneme" value={stats.unauthorized} tone="rose" icon={<Icon name="bell" />} />
      </div>

      <FilterPanel values={[filters.doorName, filters.status, filters.method, filters.startDate, filters.endDate]}>
        <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12 xl:items-end sm:grid-cols-2">
            <div className="xl:col-span-4">
              <SearchInput
                value={filters.search}
                onChange={(value) => updateFilter('search', value)}
                placeholder="İsim, kart ID veya kullanıcı ID ara..."
              />
            </div>
            <div className="xl:col-span-2">
              <FilterSelect label="Kapı" value={filters.doorName} onChange={(value) => updateFilter('doorName', value)} options={doorOptions} />
            </div>
            <div className="xl:col-span-2">
              <FilterSelect label="Durum" value={filters.status} onChange={(value) => updateFilter('status', value)} options={statusOptions} />
            </div>
            <div className="xl:col-span-2">
              <FilterSelect label="Yöntem" value={filters.method} onChange={(value) => updateFilter('method', value)} options={methodOptions} />
            </div>
            <div className="xl:col-span-2">
              <ActionButton className="w-full" onClick={clearFilters} icon={<Icon name="x" />}>
                Temizle
              </ActionButton>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:max-w-xl">
            <Field label="Başlangıç tarihi">
              <input className={inputClass} type="date" value={filters.startDate} onChange={(event) => updateFilter('startDate', event.target.value)} />
            </Field>
            <Field label="Bitiş tarihi">
              <input className={inputClass} type="date" value={filters.endDate} onChange={(event) => updateFilter('endDate', event.target.value)} />
            </Field>
          </div>
        </div>
      </FilterPanel>

      <DataTable columns={columns} rows={logs} emptyMessage="Geçiş kaydı bulunamadı." />

      {detail && (
        <FormModal
          title="Log Detayı"
          description={`${detail.userName} - ${detail.doorName}`}
          onClose={() => setDetail(null)}
          footer={<ActionButton variant="primary" onClick={() => setDetail(null)}>Kapat</ActionButton>}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ['Kullanıcı', detail.userName],
              ['Kart / Kullanıcı ID', detail.identity],
              ['Kapı', detail.doorName],
              ['Tarih', formatDate(detail.dateTime)],
              ['Saat', formatTime(detail.dateTime)],
              ['Yöntem', detail.method],
              ['Güvenlik seviyesi', detail.securityLevel],
              ['Durum', detail.status],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1 text-sm font-semibold text-slate-700">{value}</p>
              </div>
            ))}
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Açıklama</p>
              <p className="mt-1 text-sm text-slate-600">{detail.description}</p>
            </div>
          </div>
        </FormModal>
      )}
    </div>
  );
};

export default AccessLogs;
