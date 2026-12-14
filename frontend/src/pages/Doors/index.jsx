import { useEffect, useMemo, useState } from 'react';
import {
  ActionButton,
  ApiFeedback,
  ConfirmModal,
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
import { createDoor, deleteDoor, getDoors, updateDoor, updateDoorStatus } from '../../services/doorService.js';
import { useAuth } from '../../hooks/useAuth.js';

const emptyForm = {
  name: '',
  location: '',
  type: 'Kapı',
  status: 'Aktif',
  deviceCode: '',
  allowedRoles: ['resident', 'manager', 'admin'],
};

const typeOptions = [
  { value: 'all', label: 'Tüm tipler' },
  { value: 'Kapı', label: 'Kapı' },
  { value: 'Turnike', label: 'Turnike' },
  { value: 'Otopark bariyeri', label: 'Otopark bariyeri' },
];

const statusOptions = [
  { value: 'all', label: 'Tüm durumlar' },
  { value: 'Aktif', label: 'Aktif' },
  { value: 'Kilitli', label: 'Kilitli' },
  { value: 'Bakımda', label: 'Bakımda' },
  { value: 'Pasif', label: 'Pasif' },
];

const formatDateTime = (value) =>
  new Intl.DateTimeFormat('tr-TR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));

const Doors = () => {
  const { hasPermission, user } = useAuth();
  const canAdd = hasPermission('Kapı ekleme');
  const canEdit = hasPermission('Kapı düzenleme');
  const canDelete = hasPermission('Kapı silme');
  const [doors, setDoors] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDoors = async () => {
    setLoading(true);
    setError('');
    try {
      setDoors(await getDoors());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDoors();
  }, []);

  const filteredDoors = useMemo(() => {
    const term = search.toLocaleLowerCase('tr-TR');
    return doors.filter((door) => {
      const matchesSearch =
        !term ||
        door.name.toLocaleLowerCase('tr-TR').includes(term) ||
        door.location.toLocaleLowerCase('tr-TR').includes(term) ||
        door.deviceCode.toLocaleLowerCase('tr-TR').includes(term) ||
        door.authorizedGroup.toLocaleLowerCase('tr-TR').includes(term);
      const matchesStatus = statusFilter === 'all' || door.status === statusFilter;
      const matchesType = typeFilter === 'all' || door.type === typeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  }, [doors, search, statusFilter, typeFilter]);

  const stats = useMemo(
    () => ({
      total: doors.length,
      active: doors.filter((door) => door.status === 'Aktif').length,
      locked: doors.filter((door) => door.status === 'Kilitli').length,
      maintenance: doors.filter((door) => door.status === 'Bakımda').length,
    }),
    [doors],
  );

  const openCreateModal = () => {
    setError('');
    const defaults = { locked: 'Kilitli', passive: 'Pasif', active: 'Aktif' };
    setForm({ ...emptyForm, status: defaults[user?.defaultLockMode] || 'Aktif' });
    setErrors({});
    setModalMode('create');
  };

  const openEditModal = (door) => {
    setError('');
    setForm(door);
    setErrors({});
    setModalMode('edit');
  };

  const validate = () => {
    const nextErrors = {};
    if (!form.name.trim()) nextErrors.name = 'Kapı adı zorunludur.';
    if (!form.location.trim()) nextErrors.location = 'Konum zorunludur.';
    if (!form.deviceCode.trim()) nextErrors.deviceCode = 'Cihaz IP veya kodu zorunludur.';
    if (!form.allowedRoles?.length) nextErrors.allowedRoles = 'En az bir rol seçin.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setError('');
    try {
      if (modalMode === 'edit') {
        const updated = await updateDoor(form.id, form);
        setDoors((prev) => prev.map((door) => (door.id === form.id ? updated : door)));
      } else {
        const created = await createDoor(form);
        setDoors((prev) => [created, ...prev]);
      }
      setModalMode(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleStatus = async (door, status) => {
    setError('');
    try {
      const updated = await updateDoorStatus(door.id, status);
      setDoors((prev) => prev.map((item) => (item.id === door.id ? updated : item)));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleDelete = async () => {
    setError('');
    try {
      await deleteDoor(deleteTarget.id);
      setDoors((prev) => prev.filter((door) => door.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Kapı / Turnike',
      render: (door) => (
        <div>
          <p className="font-semibold text-slate-700">{door.name}</p>
          <p className="text-xs text-slate-400">{door.location}</p>
        </div>
      ),
    },
    { key: 'type', header: 'Tip' },
    { key: 'status', header: 'Durum', render: (door) => <StatusBadge value={door.status} /> },
    { key: 'lastMovement', header: 'Son Hareket', render: (door) => formatDateTime(door.lastMovement) },
    { key: 'deviceCode', header: 'Cihaz' },
    { key: 'authorizedGroup', header: 'Yetkili Roller' },
    {
      key: 'actions',
      header: 'İşlemler',
      render: (door) => (
        <div className="door-actions flex flex-wrap gap-2">
          {canEdit && door.status !== 'Kilitli' && <ActionButton variant="warning" icon={<Icon name="lock" />} onClick={() => handleStatus(door, 'Kilitli')}>
            Acil Kilitle
          </ActionButton>}
          {canEdit && door.status !== 'Bakımda' && <ActionButton variant="secondary" icon={<Icon name="wrench" />} onClick={() => handleStatus(door, 'Bakımda')}>
            Bakım
          </ActionButton>}
          {canEdit && door.status !== 'Aktif' && <ActionButton variant="success" icon={<Icon name="check" />} onClick={() => handleStatus(door, 'Aktif')}>
            Aktif Et
          </ActionButton>}
          {canEdit && <button
            type="button"
            onClick={() => openEditModal(door)}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-blue-50 hover:text-blue-700"
            aria-label={`${door.name} düzenle`}
          >
            <Icon name="edit" />
          </button>}
          {canDelete && <button
            type="button"
            onClick={() => setDeleteTarget(door)}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
            aria-label={`${door.name} sil`}
          >
            <Icon name="trash" />
          </button>}
          {!canEdit && !canDelete && <span className="text-xs text-slate-400">Görüntüleme</span>}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {canAdd && (
        <div className="page-actions"><h2>Geçiş noktaları</h2>
          <ActionButton variant="primary" icon={<Icon name="plus" />} onClick={openCreateModal}>
            Yeni Kapı / Turnike
          </ActionButton>
        </div>
      )}

      <ApiFeedback loading={loading} error={modalMode || deleteTarget ? null : error} onRetry={loadDoors} />

      <div className="metrics">
        <StatCard title="Toplam Kapı" value={stats.total} tone="blue" icon={<Icon name="shield" />} />
        <StatCard title="Aktif Kapı" value={stats.active} tone="emerald" icon={<Icon name="check" />} />
        <StatCard title="Kilitli Kapı" value={stats.locked} tone="amber" icon={<Icon name="lock" />} />
        <StatCard title="Bakımda" value={stats.maintenance} tone="rose" icon={<Icon name="wrench" />} />
      </div>

      <FilterPanel
        search={search} results={filteredDoors.length}
        onReset={() => {
          setSearch('');
          setStatusFilter('all');
          setTypeFilter('all');
        }}
        values={[statusFilter, typeFilter]}>
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm lg:flex-row lg:items-end">
          <div className="flex-1">
            <SearchInput value={search} onChange={setSearch} placeholder="Kapı, konum veya cihaz ara…" />
          </div>
          <FilterSelect label="Durum" value={statusFilter} onChange={setStatusFilter} options={statusOptions} />
          <FilterSelect label="Tip" value={typeFilter} onChange={setTypeFilter} options={typeOptions} />
        </div>
      </FilterPanel>

      <DataTable columns={columns} rows={filteredDoors} emptyMessage="Kapı veya turnike bulunamadı." />

      {modalMode && ((modalMode === 'create' && canAdd) || (modalMode === 'edit' && canEdit)) && (
        <FormModal
          title={modalMode === 'edit' ? 'Kapı / Turnike Düzenle' : 'Yeni Kapı / Turnike Ekle'}
          description="Bu geçiş noktasını kullanabilecek rolleri seçin."
          onClose={() => setModalMode(null)}
          footer={
            <>
              <ActionButton onClick={() => setModalMode(null)}>Vazgeç</ActionButton>
              <ActionButton variant="primary" onClick={handleSubmit}>
                Kaydet
              </ActionButton>
            </>
          }
        >
          <ApiFeedback error={error} />
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="Kapı adı" error={errors.name}>
              <input className={inputClass} value={form.name} onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))} />
            </Field>
            <Field label="Konum" error={errors.location}>
              <input className={inputClass} value={form.location} onChange={(event) => setForm((prev) => ({ ...prev, location: event.target.value }))} />
            </Field>
            <Field label="Tip">
              <select className={inputClass} value={form.type} onChange={(event) => setForm((prev) => ({ ...prev, type: event.target.value }))}>
                {typeOptions.filter((option) => option.value !== 'all').map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Durum">
              <select className={inputClass} value={form.status} onChange={(event) => setForm((prev) => ({ ...prev, status: event.target.value }))}>
                {statusOptions.filter((option) => option.value !== 'all').map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </Field>
            <Field label="Cihaz IP / Kod" error={errors.deviceCode}>
              <input className={inputClass} value={form.deviceCode} onChange={(event) => setForm((prev) => ({ ...prev, deviceCode: event.target.value }))} />
            </Field>
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Geçiş izni olan roller</legend>
              <div className="flex flex-wrap gap-3">
                {Object.entries({ resident: 'Sakin', manager: 'Yönetici', admin: 'Admin' }).map(([role, label]) => (
                  <label key={role} className="flex items-center gap-1 text-sm">
                    <input type="checkbox" checked={form.allowedRoles.includes(role)}
                      onChange={({ target: { checked } }) => setForm(prev => ({
                        ...prev, allowedRoles: checked ? [...prev.allowedRoles, role] : prev.allowedRoles.filter(value => value !== role),
                      }))} />
                    {label}
                  </label>
                ))}
              </div>
              {errors.allowedRoles && <p role="alert" className="text-sm text-rose-600">{errors.allowedRoles}</p>}
            </fieldset>
          </form>
        </FormModal>
      )}

      {canDelete && deleteTarget && (
        <ConfirmModal
          error={error}
          title="Kapı / Turnike Sil"
          description={`${deleteTarget.name} kaydını silmek istediğinize emin misiniz?`}
          confirmLabel="Evet, Sil"
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export default Doors;
