import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { deleteUser, getUsers } from '../../services/userService.js';
import { useAuth } from '../../hooks/useAuth.js';
import { Icon } from '../../components/common';

/* ── SVG Icons ────────────────────────────────────────────────────── */
const IconSearch = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <circle cx="11" cy="11" r="8" />
    <line x1="21" y1="21" x2="16.65" y2="16.65" />
  </svg>
);

const IconPlus = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

const IconEdit = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

const IconTrash = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <polyline points="3 6 5 6 21 6" />
    <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
    <path d="M10 11v6" />
    <path d="M14 11v6" />
    <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
  </svg>
);

const IconX = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
       strokeLinecap="round" strokeLinejoin="round" className="w-3.5 h-3.5" aria-hidden="true">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

const IconFilter = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
  </svg>
);

/* ── Avatar color palette ─────────────────────────────────────────── */
const AVATAR_COLORS = [
  'from-blue-500 to-blue-700',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-blue-600',
  'from-rose-500 to-pink-600',
  'from-amber-400 to-orange-500',
];
const avatarColor = (id) => {
  const index = String(id || '')
    .split('')
    .reduce((total, character) => total + character.charCodeAt(0), 0) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
};

/* ── Delete Confirm Modal ─────────────────────────────────────────── */
const DeleteModal = ({ resident, onConfirm, onCancel }) => (
  <div
    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="delete-modal-title"
  >
    <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6 animate-[fadeIn_0.15s_ease]">
      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-rose-100 mx-auto mb-4">
        <IconTrash />
      </div>
      <h2 id="delete-modal-title" className="text-base font-semibold text-slate-800 text-center mb-1">
        Sakini Sil
      </h2>
      <p className="text-sm text-slate-500 text-center mb-6">
        <span className="font-medium text-slate-700">{resident.fullName}</span> adlı sakini
        silmek istediğinize emin misiniz? Bu işlem geri alınamaz.
      </p>
      <div className="flex gap-3">
        <button
          id="delete-cancel-btn"
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
        >
          Vazgeç
        </button>
        <button
          id="delete-confirm-btn"
          type="button"
          onClick={onConfirm}
          className="flex-1 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-sm font-medium text-white transition-colors"
        >
          Evet, Sil
        </button>
      </div>
    </div>
  </div>
);

/* ── Status Badge ─────────────────────────────────────────────────── */
const StatusBadge = ({ status }) =>
  status === 'active' ? (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
      Aktif
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
      <span className="w-1.5 h-1.5 rounded-full bg-slate-400" aria-hidden="true" />
      Pasif
    </span>
  );

/* ── Main Component ───────────────────────────────────────────────── */
const SiteSakinleri = () => {
  const navigate = useNavigate();
  const { hasPermission } = useAuth();
  const canAdd = hasPermission('Kullanıcı ekleme');
  const canEdit = hasPermission('Kullanıcı düzenleme');
  const canDelete = hasPermission('Kullanıcı silme');
  const [residents, setResidents] = useState([]);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('all'); // 'all' | 'active' | 'passive'
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadResidents = async () => {
    setLoading(true);
    setError('');
    try {
      setResidents(await getUsers());
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadResidents();
  }, []);

  /* ── Computed list ── */
  const filtered = residents.filter((r) => {
    const term = search.toLowerCase();
    const matchSearch =
      r.fullName.toLowerCase().includes(term) ||
      r.email.toLowerCase().includes(term) ||
      r.phone.includes(search) ||
      r.tcNo.includes(search) ||
      r.cardId.toLowerCase().includes(term) ||
      r.unit.toLowerCase().includes(term);
    const matchStatus =
      filterStatus === 'all' || r.status === filterStatus;
    return matchSearch && matchStatus;
  });

  /* ── Toast helper ── */
  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  /* ── Actions ── */
  const handleDelete = async () => {
    setError('');
    try {
      await deleteUser(deleteTarget.id);
      setResidents((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      showToast(`${deleteTarget.fullName} başarıyla silindi.`, 'success');
      setDeleteTarget(null);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleEdit = (resident) => {
    // Düzenlenecek sakin verisini state olarak taşı → SakinEkle bu veriyi okuyacak
    navigate('/sakin-ekle', { state: { editMode: true, resident } });
  };

  const handleFaceEnrollment = (resident) => {
    navigate('/yuz-tanima', {
      state: {
        enrollmentType: 'resident',
        enrollmentPersonId: resident.id,
      },
    });
  };

  const activeCount = residents.filter((r) => r.status === 'active').length;
  const passiveCount = residents.filter((r) => r.status === 'passive').length;

  return (
    <div className="p-4 sm:p-6">

      {(loading || error) && (
        <div
          className={[
            'mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm',
            error
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-sky-100 bg-sky-50 text-sky-700',
          ].join(' ')}
          role={error ? 'alert' : 'status'}
        >
          <span>{error || 'Sakin bilgileri yükleniyor...'}</span>
          {error && (
            <button type="button" onClick={loadResidents} className="font-semibold underline underline-offset-2">
              Tekrar dene
            </button>
          )}
        </div>
      )}

      {/* ── Toast Notification ── */}
      {toast && (
        <div
          role="alert"
          aria-live="polite"
          className={[
            'fixed top-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg',
            'text-sm font-medium border',
            'animate-[slideIn_0.25s_ease]',
            toast.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-sky-50 text-sky-700 border-sky-200',
          ].join(' ')}
        >
          {toast.type === 'success' ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
                 strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 flex-shrink-0">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
                 strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 flex-shrink-0">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          )}
          {toast.msg}
        </div>
      )}

      {/* ── Page Actions ─────────────────────────────────────────── */}
      {canAdd && <div className="flex justify-end mb-6">
        <button
          id="add-resident-btn"
          type="button"
          onClick={() => navigate('/sakin-ekle')}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-purple-700 text-white text-sm font-semibold shadow-md shadow-blue-400/20 hover:shadow-blue-400/30 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 self-start sm:self-auto"
        >
          <IconPlus />
          Yeni Sakin Ekle
        </button>
      </div>}

      {/* ── Summary Cards ───────────────────────────────────────── */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        {[
          {
            label: 'Toplam Sakin',
            value: residents.length,
            color: 'from-blue-500 to-blue-700',
            bg: 'bg-blue-50',
            border: 'border-blue-100',
            text: 'text-blue-700',
          },
          {
            label: 'Aktif',
            value: activeCount,
            color: 'from-emerald-500 to-teal-500',
            bg: 'bg-emerald-50',
            border: 'border-emerald-100',
            text: 'text-emerald-700',
          },
          {
            label: 'Pasif',
            value: passiveCount,
            color: 'from-slate-400 to-slate-500',
            bg: 'bg-slate-50',
            border: 'border-slate-200',
            text: 'text-slate-600',
          },
        ].map((card) => (
          <div
            key={card.label}
            className={`${card.bg} ${card.border} border rounded-2xl px-4 py-3 flex items-center gap-3`}
          >
            <div className={`flex-shrink-0 w-2.5 h-8 rounded-full bg-gradient-to-b ${card.color}`} aria-hidden="true" />
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{card.label}</p>
              <p className={`text-xl font-bold ${card.text}`}>{card.value}</p>
            </div>
          </div>
        ))}
      </div>

      {/* ── Toolbar: Search + Filter ─────────────────────────────── */}
      <div className="flex flex-col sm:flex-row gap-3 mb-4">
        {/* Search */}
        <div className="relative flex-1">
          <span className="absolute inset-y-0 left-3.5 flex items-center text-slate-400 pointer-events-none">
            <IconSearch />
          </span>
          <input
            id="resident-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ad, TC Kimlik No veya telefon ile ara…"
            className="w-full pl-9 pr-9 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-700 placeholder:text-slate-400 shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition"
            aria-label="Sakin ara"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600"
              aria-label="Aramayı temizle"
            >
              <IconX />
            </button>
          )}
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1 shadow-sm">
          <span className="flex items-center gap-1 px-2 text-xs text-slate-400">
            <IconFilter />
            <span className="hidden sm:inline">Durum:</span>
          </span>
          {[
            { value: 'all', label: 'Tümü' },
            { value: 'active', label: 'Aktif' },
            { value: 'passive', label: 'Pasif' },
          ].map((opt) => (
            <button
              key={opt.value}
              id={`filter-${opt.value}`}
              type="button"
              onClick={() => setFilterStatus(opt.value)}
              className={[
                'px-3 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150',
                filterStatus === opt.value
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-500 hover:bg-slate-100',
              ].join(' ')}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Table Card ──────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">

        {/* Desktop Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]" aria-label="Site sakinleri listesi">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80">
                {['Ad Soyad', 'E-posta', 'Telefon', 'Rol', 'Kart ID', 'Daire', 'Kayıt Durumu', 'İşlemler'].map((col) => (
                  <th
                    key={col}
                    scope="col"
                    className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400"
                  >
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-14 text-center">
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.5}
                           strokeLinecap="round" strokeLinejoin="round" className="w-10 h-10 opacity-40">
                        <circle cx="11" cy="11" r="8" />
                        <line x1="21" y1="21" x2="16.65" y2="16.65" />
                      </svg>
                      <p className="text-sm font-medium">Sonuç bulunamadı</p>
                      <p className="text-xs">Arama kriterlerinizi değiştirmeyi deneyin.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((resident) => (
                  <tr
                    key={resident.id}
                    className="hover:bg-blue-50/40 transition-colors duration-150 group"
                  >
                    {/* Ad Soyad */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex-shrink-0 flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br ${avatarColor(resident.id)} text-white text-xs font-bold shadow-sm`}
                          aria-hidden="true"
                        >
                          {resident.avatar}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-700 group-hover:text-blue-700 transition-colors">
                            {resident.fullName}
                          </p>
                          <p className="text-[11px] text-slate-400">{resident.unit}</p>
                        </div>
                      </div>
                    </td>

                    {/* E-posta */}
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-slate-600">{resident.email}</span>
                    </td>

                    {/* Telefon */}
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-slate-600">{resident.phone}</span>
                    </td>

                    {/* Rol */}
                    <td className="px-5 py-3.5">
                      <span className="text-sm font-medium text-slate-600">{resident.roleLabel}</span>
                    </td>

                    {/* Kart ID */}
                    <td className="px-5 py-3.5">
                      <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2.5 py-1 rounded-lg">
                        {resident.cardId || 'Tanımlı değil'}
                      </span>
                    </td>

                    {/* Daire */}
                    <td className="px-5 py-3.5">
                      <span className="text-sm text-slate-600">{resident.unit || 'Tanımlı değil'}</span>
                    </td>

                    {/* Durum */}
                    <td className="px-5 py-3.5">
                      <StatusBadge status={resident.status} />
                    </td>

                    {/* İşlemler */}
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        {canEdit && resident.status === 'active' && <button
                          id={`face-enrollment-btn-${resident.id}`}
                          type="button"
                          onClick={() => handleFaceEnrollment(resident)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-blue-200 bg-blue-50 text-xs font-medium text-blue-700 hover:bg-blue-100 hover:border-blue-300 transition-all duration-150"
                          aria-label={`${resident.fullName} için yüz kaydı oluştur`}
                        >
                          <Icon name="scan-face" />
                          <span className="hidden sm:inline">Yüz Kaydı</span>
                        </button>}
                        {canEdit && <button
                          id={`edit-btn-${resident.id}`}
                          type="button"
                          onClick={() => handleEdit(resident)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 transition-all duration-150"
                          aria-label={`${resident.fullName} düzenle`}
                        >
                          <IconEdit />
                          <span className="hidden sm:inline">Düzenle</span>
                        </button>}
                        {canDelete && <button
                          id={`delete-btn-${resident.id}`}
                          type="button"
                          onClick={() => setDeleteTarget(resident)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-600 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 transition-all duration-150"
                          aria-label={`${resident.fullName} sil`}
                        >
                          <IconTrash />
                          <span className="hidden sm:inline">Sil</span>
                        </button>}
                        {!canEdit && !canDelete && <span className="text-xs text-slate-400">Görüntüleme</span>}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Table Footer */}
        {filtered.length > 0 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-xs text-slate-400">
              <span className="font-semibold text-slate-600">{filtered.length}</span> kayıt gösteriliyor
              {filterStatus !== 'all' || search
                ? ` (toplam ${residents.length} kayıttan filtrelendi)`
                : ''}
            </p>
            {/* Placeholder pagination */}
            <div className="flex items-center gap-1">
              {[1, 2, 3].map((page) => (
                <button
                  key={page}
                  id={`page-btn-${page}`}
                  type="button"
                  className={[
                    'w-7 h-7 rounded-lg text-xs font-semibold transition-colors',
                    page === 1
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-500 hover:bg-slate-200',
                  ].join(' ')}
                  aria-label={`Sayfa ${page}`}
                  aria-current={page === 1 ? 'page' : undefined}
                >
                  {page}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ── Delete Confirmation Modal ── */}
      {canDelete && deleteTarget && (
        <DeleteModal
          resident={deleteTarget}
          onConfirm={handleDelete}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
};

export default SiteSakinleri;
