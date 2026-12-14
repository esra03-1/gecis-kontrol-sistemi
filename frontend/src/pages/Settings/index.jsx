import { useCallback, useEffect, useState } from 'react';
import {
  ActionButton,
  ApiFeedback,
  ConfirmModal,
  DataTable,
  Field,
  FormModal,
  Icon,
  StatCard,
  StatusBadge,
  inputClass,
} from '../../components/common';
import { permissions } from '../../data/mockData.js';
import {
  createRole,
  deleteRole,
  getPanelUsers,
  getRoles,
  getSystemSettings,
  updatePanelUser,
  updatePanelUserRole,
  updateRole,
  updateSystemSettings,
} from '../../services/roleService.js';
import { useAuth } from '../../hooks/useAuth.js';

const emptyRole = {
  name: '',
  description: '',
  permissions: [],
};

const Settings = () => {
  const { hasPermission, refreshUser, user: currentUser } = useAuth();
  const canManageRoles = hasPermission('Rolleri yönetme');
  const canManageSystem = hasPermission('Sistem ayarlarını değiştirme');
  const [activeTab, setActiveTab] = useState(canManageRoles ? 'roles' : 'system');
  const [roles, setRoles] = useState([]);
  const [panelUsers, setPanelUsers] = useState([]);
  const [modalMode, setModalMode] = useState(null);
  const [roleForm, setRoleForm] = useState(emptyRole);
  const [errors, setErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [passwordTarget, setPasswordTarget] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [systemSettings, setSystemSettings] = useState({
    sessionTimeout: 30,
    alarmNotifications: true,
    defaultLockMode: 'Aktif',
    logRetentionDays: 180,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [settingsSaved, setSettingsSaved] = useState(false);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [roleData, userData, settingData] = await Promise.all([
        canManageRoles ? getRoles() : Promise.resolve([]),
        canManageRoles ? getPanelUsers() : Promise.resolve([]),
        canManageSystem ? getSystemSettings() : Promise.resolve(null),
      ]);
      setRoles(roleData);
      setPanelUsers(userData);
      if (settingData) setSystemSettings(settingData);
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [canManageRoles, canManageSystem]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const openCreateModal = () => {
    setError('');
    setRoleForm(emptyRole);
    setErrors({});
    setModalMode('create');
  };

  const openEditModal = (role) => {
    setError('');
    setRoleForm(role);
    setErrors({});
    setModalMode('edit');
  };

  const togglePermission = (permission) => {
    setRoleForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(permission)
        ? prev.permissions.filter((item) => item !== permission)
        : [...prev.permissions, permission],
    }));
  };

  const validate = () => {
    const nextErrors = {};
    if (!roleForm.name.trim()) nextErrors.name = 'Rol adı zorunludur.';
    if (!roleForm.description.trim()) nextErrors.description = 'Açıklama zorunludur.';
    if (roleForm.permissions.length === 0) nextErrors.permissions = 'En az bir yetki seçin.';
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRoleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setError('');
    try {
      if (modalMode === 'edit') {
        const updated = await updateRole(roleForm.id, roleForm);
        if (currentUser.role?.id === updated.id) await refreshUser();
        setRoles((prev) => prev.map((role) => (role.id === updated.id ? updated : role)));
      } else {
        const created = await createRole(roleForm);
        setRoles((prev) => [created, ...prev]);
      }
      setModalMode(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleDeleteRole = async () => {
    setError('');
    try {
      await deleteRole(deleteTarget.id);
      const [roleData, userData] = await Promise.all([getRoles(), getPanelUsers()]);
      setRoles(roleData);
      setPanelUsers(userData);
      setDeleteTarget(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleAssignRole = async (userId, roleId) => {
    setError('');
    try {
      const updated = await updatePanelUserRole(userId, roleId);
      setPanelUsers((prev) => prev.map((user) => (user.id === userId ? updated : user)));
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const openPasswordModal = (user) => {
    setError('');
    setPasswordTarget(user);
    setNewPassword('');
    setPasswordError('');
  };

  const handlePasswordReset = async (event) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      setPasswordError('Şifre en az 8 karakter olmalıdır.');
      return;
    }

    setError('');
    try {
      const updated = await updatePanelUser(passwordTarget.id, { password: newPassword });
      setPanelUsers((prev) => prev.map((user) => (user.id === passwordTarget.id ? updated : user)));
      setPasswordTarget(null);
      setNewPassword('');
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleSaveSystemSettings = async () => {
    setError('');
    setSettingsSaved(false);
    try {
      if (!Number.isInteger(systemSettings.sessionTimeout) || systemSettings.sessionTimeout < 5 || systemSettings.sessionTimeout > 43200) {
        throw new Error('Oturum süresi 5 ile 43200 dakika arasında bir tam sayı olmalıdır.');
      }
      if (!Number.isInteger(systemSettings.logRetentionDays) || systemSettings.logRetentionDays < 30 || systemSettings.logRetentionDays > 36500) {
        throw new Error('Görüntüleme süresi 30 ile 36500 gün arasında bir tam sayı olmalıdır.');
      }
      setSystemSettings(await updateSystemSettings(systemSettings));
      await refreshUser();
      setSettingsSaved(true);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const roleColumns = [
    {
      key: 'name',
      header: 'Rol',
      render: (role) => (
        <div>
          <p className="font-semibold text-slate-700">{role.name}</p>
          <p className="text-xs text-slate-400">{role.description}</p>
        </div>
      ),
    },
    { key: 'permissions', header: 'Yetki Sayısı', render: (role) => `${role.permissions.length} yetki` },
    {
      key: 'actions',
      header: 'İşlemler',
      render: (role) => (
        <div className="flex gap-2">
          <ActionButton icon={<Icon name="edit" />} onClick={() => openEditModal(role)}>Düzenle</ActionButton>
          {!role.isSystem && (
            <ActionButton variant="danger" icon={<Icon name="trash" />} onClick={() => { setError(''); setDeleteTarget(role); }}>Sil</ActionButton>
          )}
        </div>
      ),
    },
  ];

  const userColumns = [
    {
      key: 'name',
      header: 'Panel Kullanıcısı',
      render: (user) => (
        <div>
          <p className="font-semibold text-slate-700">{user.name}</p>
          <p className="text-xs text-slate-400">{user.email}</p>
        </div>
      ),
    },
    { key: 'status', header: 'Durum', render: (user) => <StatusBadge value={user.status} /> },
    {
      key: 'roleId',
      header: 'Rol',
      render: (user) => (
        <select
          aria-label={user.name + ' rolü'}
          disabled={user.id === currentUser.id}
          value={user.roleId}
          onChange={(event) => handleAssignRole(user.id, event.target.value)}
          className="max-w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 outline-none focus:ring-2 focus:ring-blue-400"
        >
          {roles.map((role) => (
            <option key={role.id} value={role.id}>
              {role.name}
            </option>
          ))}
        </select>
      ),
    },
    {
      key: 'actions',
      header: 'İşlemler',
      render: (user) => (
        <ActionButton icon={<Icon name="lock" />} onClick={() => openPasswordModal(user)}>
          Şifreyi Yenile
        </ActionButton>
      ),
    },
  ];

  const tabs = [
    ...(canManageRoles
      ? [
          { id: 'roles', label: 'Roller' },
          { id: 'users', label: 'Panel Kullanıcıları' },
        ]
      : []),
    ...(canManageSystem ? [{ id: 'system', label: 'Sistem Ayarları' }] : []),
  ];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {canManageRoles && activeTab === 'roles' && (
        <div className="page-actions"><h2>Rol yönetimi</h2>
          <ActionButton variant="primary" icon={<Icon name="plus" />} onClick={openCreateModal}>
            Yeni Rol
          </ActionButton>
        </div>
      )}

      <ApiFeedback loading={loading} error={modalMode || deleteTarget || passwordTarget ? null : error} onRetry={loadSettings} />

      <div className="metrics">
        <StatCard title="Rol Sayısı" value={roles.length} tone="blue" icon={<Icon name="shield" />} />
        <StatCard title="Panel Kullanıcısı" value={panelUsers.length} tone="sky" icon={<Icon name="users" />} />
        <StatCard title="Aktif Kullanıcı" value={panelUsers.filter((user) => user.status === 'Aktif').length} tone="emerald" icon={<Icon name="check" />} />
        <StatCard title="Tanımlı Yetki" value={permissions.length} tone="slate" icon={<Icon name="settings" />} />
      </div>

      <div className="settings-tabs flex flex-wrap gap-2 rounded-2xl border border-slate-100 bg-white p-2 shadow-sm">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={[
              'rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
              activeTab === tab.id ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:bg-slate-100',
            ].join(' ')}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {canManageRoles && activeTab === 'roles' && (
        <div className="space-y-4">
          <DataTable columns={roleColumns} rows={roles} emptyMessage="Rol bulunamadı." />
          <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
            <h2 className="text-base font-bold text-slate-800">Yetki Matrisi</h2>
            <div className="mt-4 overflow-x-auto" role="region" tabIndex={0} aria-label="Rol izinlerini yatay kaydırarak karşılaştırın">
              <table className="permission-grid w-full min-w-[760px]">
                <thead>
                  <tr className="border-b border-slate-100">
                    <th className="px-3 py-3 text-left text-xs font-semibold text-slate-400">Yetki</th>
                    {roles.map((role) => (
                      <th key={role.id} className="px-3 py-3 text-left text-xs font-semibold text-slate-400">{role.name}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {permissions.map((permission) => (
                    <tr key={permission}>
                      <td className="px-3 py-3 text-sm font-medium text-slate-600">{permission}</td>
                      {roles.map((role) => (
                        <td key={role.id} className="px-3 py-3">
                          <span className={role.permissions.includes(permission) ? 'allowed' : 'unassigned'}>
                            <span className="sr-only">{role.permissions.includes(permission) ? 'Yetkili' : 'Yetkisiz'}</span>
                            {role.permissions.includes(permission) ? '✓' : '—'}
                          </span>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {canManageRoles && activeTab === 'users' && <DataTable columns={userColumns} rows={panelUsers} emptyMessage="Panel kullanıcısı bulunamadı." />}

      {canManageSystem && activeTab === 'system' && (
        <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
          <p className="mb-4 text-sm text-slate-500">Oturum süresi yeni girişlere, kilit modu yeni kapılara uygulanır. Görüntüleme süresi eski kayıtları silmez.</p>
          <div onChange={() => setSettingsSaved(false)} className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <Field label="Oturum zaman aşımı (dakika)">
              <input
                type="number"
                min="5"
                className={inputClass}
                value={systemSettings.sessionTimeout}
                onChange={(event) => setSystemSettings((prev) => ({ ...prev, sessionTimeout: Number(event.target.value) }))}
              />
            </Field>
            <Field label="Varsayılan kapı kilit modu">
              <select
                className={inputClass}
                value={systemSettings.defaultLockMode}
                onChange={(event) => setSystemSettings((prev) => ({ ...prev, defaultLockMode: event.target.value }))}
              >
                <option>Aktif</option>
                <option>Kilitli</option>
                <option>Pasif</option>
              </select>
            </Field>
            <Field label="Kayıtları gösterme süresi (gün)">
              <input
                type="number"
                min="30"
                className={inputClass}
                value={systemSettings.logRetentionDays}
                onChange={(event) => setSystemSettings((prev) => ({ ...prev, logRetentionDays: Number(event.target.value) }))}
              />
            </Field>
            <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-slate-700">Alarm bildirimi</p>
                  <p className="text-xs text-slate-400">Panelde alarm bildirimlerini göster.</p>
                </div>
                <button
                  type="button"
                  onClick={() => { setSettingsSaved(false); setSystemSettings((prev) => ({ ...prev, alarmNotifications: !prev.alarmNotifications })); }}
                  className={[
                    'relative h-7 w-12 shrink-0 rounded-full transition-colors',
                    systemSettings.alarmNotifications ? 'bg-blue-600' : 'bg-slate-300',
                  ].join(' ')}
                  aria-label="Alarm bildirimi" aria-pressed={systemSettings.alarmNotifications}
                >
                  <span
                    className={[
                      'absolute left-0 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform',
                      systemSettings.alarmNotifications ? 'translate-x-6' : 'translate-x-1',
                    ].join(' ')}
                  />
                </button>
              </div>
            </div>
          </div>
          <div className="mt-5 flex justify-end">
            <div className="flex items-center gap-3">
              {settingsSaved && <span className="text-sm font-medium text-emerald-600">Ayarlar kaydedildi.</span>}
              <ActionButton variant="primary" icon={<Icon name="check" />} onClick={handleSaveSystemSettings}>Ayarları Kaydet</ActionButton>
            </div>
          </div>
        </div>
      )}

      {modalMode && (
        <FormModal
          title={modalMode === 'edit' ? 'Rol Düzenle' : 'Yeni Rol Ekle'}
          description="Rol adını, açıklamasını ve erişebileceği yetkileri belirleyin."
          onClose={() => setModalMode(null)}
          footer={
            <>
              <ActionButton onClick={() => setModalMode(null)}>Vazgeç</ActionButton>
              <ActionButton variant="primary" onClick={handleRoleSubmit}>Kaydet</ActionButton>
            </>
          }
        >
          <ApiFeedback error={error} />
          <form onSubmit={handleRoleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Rol adı" error={errors.name}>
                <input className={inputClass} disabled={roleForm.isSystem} value={roleForm.name} onChange={(event) => setRoleForm((prev) => ({ ...prev, name: event.target.value }))} />
              </Field>
              <Field label="Açıklama" error={errors.description}>
                <input className={inputClass} value={roleForm.description} onChange={(event) => setRoleForm((prev) => ({ ...prev, description: event.target.value }))} />
              </Field>
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Yetkiler</p>
              {errors.permissions && <p className="mt-1 text-xs font-medium text-rose-500">{errors.permissions}</p>}
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {permissions.map((permission) => (
                  <label key={permission} className="flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm font-medium text-slate-600">
                    <input
                      type="checkbox"
                      checked={roleForm.permissions.includes(permission)}
                      onChange={() => togglePermission(permission)}
                      className="h-4 w-4 accent-blue-600"
                    />
                    {permission}
                  </label>
                ))}
              </div>
            </div>
          </form>
        </FormModal>
      )}

      {passwordTarget && (
        <FormModal
          title="Panel Kullanıcısı Şifresini Yenile"
          description={`${passwordTarget.name} için yeni bir giriş şifresi belirleyin.`}
          onClose={() => setPasswordTarget(null)}
          footer={
            <>
              <ActionButton onClick={() => setPasswordTarget(null)}>Vazgeç</ActionButton>
              <ActionButton variant="primary" icon={<Icon name="check" />} onClick={handlePasswordReset}>
                Şifreyi Kaydet
              </ActionButton>
            </>
          }
        >
          <ApiFeedback error={error} />
          <form onSubmit={handlePasswordReset}>
            <Field label="Yeni şifre" error={passwordError}>
              <input
                type="password"
                autoComplete="new-password"
                className={inputClass}
                value={newPassword}
                onChange={(event) => {
                  setNewPassword(event.target.value);
                  if (passwordError) setPasswordError('');
                }}
              />
            </Field>
          </form>
        </FormModal>
      )}

      {deleteTarget && (
        <ConfirmModal
          error={error}
          title="Rol Sil"
          description={`${deleteTarget.name} rolünü silmek istediğinize emin misiniz? Silmeden önce bağlı hesaplara başka bir rol atayın.`}
          confirmLabel="Evet, Sil"
          onConfirm={handleDeleteRole}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export default Settings;
