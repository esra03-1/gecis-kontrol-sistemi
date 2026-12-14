import { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  ApiFeedback,
  EmptyState,
  FilterPanel,
  FilterSelect,
  FormModal,
  Icon,
  SearchInput,
  StatCard,
  StatusBadge,
} from '../../components/common';
import { useAuth } from '../../hooks/useAuth.js';
import { getAlarms, updateAlarmStatus } from '../../services/alarmService.js';

const priorityOptions = [
  { value: 'all', label: 'Tüm öncelikler' },
  { value: 'Düşük', label: 'Düşük' },
  { value: 'Orta', label: 'Orta' },
  { value: 'Yüksek', label: 'Yüksek' },
  { value: 'Kritik', label: 'Kritik' },
];

const statusOptions = [
  { value: 'all', label: 'Tüm durumlar' },
  { value: 'Yeni', label: 'Yeni' },
  { value: 'İnceleniyor', label: 'İnceleniyor' },
  { value: 'Çözüldü', label: 'Çözüldü' },
];

const formatDateTime = (value) =>
  new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));

const Alarms = () => {
  const { hasPermission } = useAuth();
  const canResolveAlarms = hasPermission('Alarm çözme');
  const [alarms, setAlarms] = useState([]);
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [doorFilter, setDoorFilter] = useState('all');
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingAlarmId, setUpdatingAlarmId] = useState(null);
  const [error, setError] = useState('');

  const loadAlarms = async () => {
    setLoading(true);
    setError('');
    try {
      setAlarms(await getAlarms());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlarms();
  }, []);

  const filteredAlarms = useMemo(() => {
    const term = search.toLocaleLowerCase('tr-TR');

    return alarms.filter((alarm) => {
      const matchesSearch =
        !term ||
        alarm.title.toLocaleLowerCase('tr-TR').includes(term) ||
        alarm.type.toLocaleLowerCase('tr-TR').includes(term) ||
        alarm.doorName.toLocaleLowerCase('tr-TR').includes(term) ||
        alarm.description.toLocaleLowerCase('tr-TR').includes(term);
      const matchesPriority = priorityFilter === 'all' || alarm.priority === priorityFilter;
      const matchesStatus = statusFilter === 'all' || alarm.status === statusFilter;
      const matchesDoor = doorFilter === 'all' || alarm.doorName === doorFilter;

      return matchesSearch && matchesPriority && matchesStatus && matchesDoor;
    });
  }, [alarms, doorFilter, priorityFilter, search, statusFilter]);

  const stats = useMemo(
    () => ({
      total: alarms.length,
      new: alarms.filter((alarm) => alarm.status === 'Yeni').length,
      critical: alarms.filter((alarm) => alarm.priority === 'Kritik').length,
      solved: alarms.filter((alarm) => alarm.status === 'Çözüldü').length,
    }),
    [alarms],
  );

  const doorOptions = useMemo(
    () => [
      { value: 'all', label: 'Tüm kapılar' },
      ...[...new Set(alarms.map((alarm) => alarm.doorName))]
        .sort((first, second) => first.localeCompare(second, 'tr-TR'))
        .map((doorName) => ({ value: doorName, label: doorName })),
    ],
    [alarms],
  );

  const handleStatus = async (alarm, status) => {
    setUpdatingAlarmId(alarm.id);
    setError('');
    try {
      const updated = await updateAlarmStatus(alarm.id, status);
      window.dispatchEvent(new Event('gks:alarms-changed'));
      setAlarms((current) => current.map((item) => (item.id === alarm.id ? updated : item)));
      setDetail((current) => (current?.id === alarm.id ? updated : current));
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setUpdatingAlarmId(null);
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <ApiFeedback loading={loading} error={error} onRetry={loadAlarms} />

      <div className="metrics">
        <StatCard title="Toplam Alarm" value={stats.total} tone="blue" icon={<Icon name="bell" />} />
        <StatCard title="Yeni Alarm" value={stats.new} tone="sky" icon={<Icon name="shield" />} />
        <StatCard title="Kritik Alarm" value={stats.critical} tone="rose" icon={<Icon name="lock" />} />
        <StatCard title="Çözülen" value={stats.solved} tone="emerald" icon={<Icon name="check" />} />
      </div>

      <FilterPanel
        search={search} results={filteredAlarms.length}
        onReset={() => {
          setSearch('');
          setPriorityFilter('all');
          setStatusFilter('all');
          setDoorFilter('all');
        }}
        values={[priorityFilter, statusFilter, doorFilter]}>
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm lg:flex-row lg:items-end">
          <div className="flex-1">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Alarm veya kapı ara…"
            />
          </div>
          <FilterSelect
            label="Öncelik"
            value={priorityFilter}
            onChange={setPriorityFilter}
            options={priorityOptions}
          />
          <FilterSelect
            label="Durum"
            value={statusFilter}
            onChange={setStatusFilter}
            options={statusOptions}
          />
          <FilterSelect label="Kapı" value={doorFilter} onChange={setDoorFilter} options={doorOptions} />
        </div>
      </FilterPanel>

      <div className="space-y-3">
        {filteredAlarms.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white shadow-sm">
            <EmptyState title="Alarm bulunamadı." description="Filtreleri değiştirerek tekrar deneyin." />
          </div>
        ) : (
          filteredAlarms.map((alarm) => {
            const isCritical = alarm.priority === 'Kritik';
            const isNew = alarm.status === 'Yeni';
            const isUpdating = updatingAlarmId === alarm.id;

            return (
              <article
                key={alarm.id}
                data-priority={alarm.priority}
                className={[
                  'rounded-2xl border bg-white p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md',
                  isCritical ? 'border-rose-200 bg-rose-50/50' : isNew ? 'border-violet-200' : 'border-slate-100',
                ].join(' ')}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-bold text-slate-800">{alarm.title}</h2>
                    </div>
                    {alarm.description !== alarm.title && <p className="mt-1 text-sm text-slate-500">{alarm.description}</p>}
                    <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                      <span>{alarm.doorName}</span>
                      <span aria-hidden="true">•</span>
                      <span>{formatDateTime(alarm.dateTime)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge value={alarm.type} />
                    <StatusBadge value={alarm.priority} />
                    <StatusBadge value={alarm.status} />
                    <div className="flex flex-wrap gap-2">
                      <ActionButton onClick={() => setDetail(alarm)} icon={<Icon name="eye" />}>
                        Detay
                      </ActionButton>
                      {canResolveAlarms && (
                        <>
                          <ActionButton
                            variant="secondary"
                            disabled={isUpdating || alarm.status === 'İnceleniyor'}
                            onClick={() => handleStatus(alarm, 'İnceleniyor')}
                          >
                            İnceleniyor
                          </ActionButton>
                          <ActionButton
                            variant="success"
                            disabled={isUpdating || alarm.status === 'Çözüldü'}
                            onClick={() => handleStatus(alarm, 'Çözüldü')}
                          >
                            Çözüldü
                          </ActionButton>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>

      {detail && (
        <FormModal
          title={detail.title}
          description={`${detail.type} - ${detail.doorName}`}
          onClose={() => setDetail(null)}
          footer={
            canResolveAlarms ? (
              <>
                <ActionButton
                  disabled={updatingAlarmId === detail.id || detail.status === 'İnceleniyor'}
                  onClick={() => handleStatus(detail, 'İnceleniyor')}
                >
                  İnceleniyor olarak işaretle
                </ActionButton>
                <ActionButton
                  variant="success"
                  disabled={updatingAlarmId === detail.id || detail.status === 'Çözüldü'}
                  onClick={() => handleStatus(detail, 'Çözüldü')}
                >
                  Çözüldü olarak işaretle
                </ActionButton>
              </>
            ) : null
          }
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              ['Kapı', detail.doorName],
              ['Tarih / Saat', formatDateTime(detail.dateTime)],
              ['Alarm tipi', detail.type],
              ['Öncelik', detail.priority],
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

export default Alarms;
