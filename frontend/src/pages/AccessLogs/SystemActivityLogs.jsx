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
import { getActivityLogs } from '../../services/activityLogService.js';
import LogTypeTabs from './LogTypeTabs.jsx';

const categoryLabels = {
  authentication: 'Oturum',
  user: 'Kullanıcı',
  door: 'Kapı',
  alarm: 'Alarm',
  role: 'Rol',
  panel_user: 'Panel kullanıcısı',
  settings: 'Sistem ayarı',
};

const actionLabels = { login: 'Giriş', create: 'Oluşturma', update: 'Güncelleme', delete: 'Silme' };
const statusLabels = { successful: 'Başarılı', failed: 'Başarısız' };

const categoryOptions = [
  { value: 'all', label: 'Tüm işlem türleri' },
  ...Object.entries(categoryLabels).map(([value, label]) => ({ value, label })),
];

const statusOptions = [
  { value: 'all', label: 'Tüm sonuçlar' },
  { value: 'successful', label: 'Başarılı' },
  { value: 'failed', label: 'Başarısız' },
];

const formatDateTime = (value) =>
  new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(new Date(value));

const SystemActivityLogs = ({ onTabChange }) => {
  const [logs, setLogs] = useState([]);
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    status: 'all',
    startDate: '',
    endDate: '',
  });
  const [detail, setDetail] = useState(null);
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
        const data = await getActivityLogs(filters);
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

  const stats = useMemo(() => {
    const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' });
    const todayLogs = logs.filter(
      (log) => new Date(log.occurredAt).toLocaleDateString('sv-SE', { timeZone: 'Europe/Istanbul' }) === today,
    );
    return {
      today: todayLogs.length,
      successful: todayLogs.filter((log) => log.status === 'successful').length,
      failed: todayLogs.filter((log) => log.status === 'failed').length,
      login: todayLogs.filter((log) => log.action === 'login').length,
    };
  }, [logs]);

  const updateFilter = (key, value) => setFilters((previous) => ({ ...previous, [key]: value }));
  const clearFilters = () =>
    setFilters({ search: '', category: 'all', status: 'all', startDate: '', endDate: '' });

  const columns = [
    {
      key: 'actor',
      header: 'İşlemi Yapan',
      render: (log) => (
        <div>
          <p className="font-semibold text-slate-700 dark:text-slate-200">
            {log.actorName || log.attemptedEmail || 'Tanımsız kullanıcı'}
          </p>
          <p className="text-xs text-slate-400">{log.actorEmail || log.actorRole || '-'}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'İşlem',
      render: (log) => <span className="font-medium">{actionLabels[log.action] || log.action}</span>,
    },
    { key: 'category', header: 'Tür', render: (log) => categoryLabels[log.category] || log.category },
    { key: 'occurredAt', header: 'Tarih / Saat', render: (log) => formatDateTime(log.occurredAt) },
    {
      key: 'status',
      header: 'Sonuç',
      render: (log) => <StatusBadge value={statusLabels[log.status] || log.status} />,
    },
    {
      key: 'description',
      header: 'Açıklama',
      render: (log) => <p className="max-w-56 text-sm text-slate-500">{log.description}</p>,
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

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <LogTypeTabs activeTab="activity" onChange={onTabChange} />
      <ApiFeedback loading={loading} error={error} />

      <div className="metrics">
        <StatCard title="Bugünkü İşlem" value={stats.today} tone="sky" icon={<Icon name="settings" />} />
        <StatCard title="Başarılı" value={stats.successful} tone="emerald" icon={<Icon name="check" />} />
        <StatCard title="Başarısız" value={stats.failed} tone="rose" icon={<Icon name="x" />} />
        <StatCard title="Giriş Denemesi" value={stats.login} tone="blue" icon={<Icon name="lock" />} />
      </div>

      <FilterPanel values={[filters.category, filters.status, filters.startDate, filters.endDate]}>
        <div className="rounded-lg border border-slate-100 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-12 xl:items-end sm:grid-cols-2">
            <div className="xl:col-span-4">
              <SearchInput
                id="activity-search"
                value={filters.search}
                onChange={(value) => updateFilter('search', value)}
                placeholder="Kullanıcı veya işlem ara…"
              />
            </div>
            <div className="xl:col-span-3">
              <FilterSelect
                label="İşlem türü"
                value={filters.category}
                onChange={(value) => updateFilter('category', value)}
                options={categoryOptions}
              />
            </div>
            <div className="xl:col-span-2">
              <FilterSelect
                label="Sonuç"
                value={filters.status}
                onChange={(value) => updateFilter('status', value)}
                options={statusOptions}
              />
            </div>
            <div className="xl:col-span-3">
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

      <DataTable columns={columns} rows={logs} emptyMessage="Sistem işlem kaydı bulunamadı." />

      {detail && (
        <FormModal
          title="İşlem Kaydı Detayı"
          description={detail.description}
          onClose={() => setDetail(null)}
          footer={<ActionButton variant="primary" onClick={() => setDetail(null)}>Kapat</ActionButton>}
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ['Kullanıcı', detail.actorName || detail.attemptedEmail || 'Tanımsız kullanıcı'],
              ['E-posta', detail.actorEmail || detail.attemptedEmail || '-'],
              ['Rol', detail.actorRole || '-'],
              ['İşlem', actionLabels[detail.action] || detail.action],
              ['Tür', categoryLabels[detail.category] || detail.category],
              ['Sonuç', statusLabels[detail.status] || detail.status],
              ['Tarih / Saat', formatDateTime(detail.occurredAt)],
              ['HTTP', `${detail.method} ${detail.statusCode}`],
              ['Hedef', detail.endpoint],
              ['Hedef ID', detail.targetId || '-'],
              ['IP adresi', detail.ipAddress || '-'],
              ['Değişen alanlar', detail.changedFields?.join(', ') || '-'],
            ].map(([label, value]) => (
              <div key={label} className="rounded-lg border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/60">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1 break-words text-sm font-semibold text-slate-700 dark:text-slate-200">{value}</p>
              </div>
            ))}
          </div>
        </FormModal>
      )}
    </div>
  );
};

export default SystemActivityLogs;
