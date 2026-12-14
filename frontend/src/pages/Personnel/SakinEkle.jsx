import { useState } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { createUser, updateUser } from '../../services/userService.js';
import { useAuth } from '../../hooks/useAuth.js';

const FIELD_LIMITS = {
  fullName: 100,
  tcNo: 11,
  phone: 11,
  email: 254,
  cardId: 64,
  unit: 50,
};

const getDigits = (value = '') => String(value).replace(/\D/g, '');

/* ── SVG Icons ─────────────────────────────────────────────────── */
const IconUser = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const IconId = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <line x1="2" y1="10" x2="22" y2="10" />
  </svg>
);

const IconPhone = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.77 1.26h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 8.91a16 16 0 0 0 5.61 5.61l.91-1.91a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7a2 2 0 0 1 1.72 2.02z" />
  </svg>
);

const IconMail = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <rect x="2" y="4" width="20" height="16" rx="2" />
    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
  </svg>
);

const IconBuilding = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <rect x="4" y="2" width="16" height="20" rx="2" />
    <path d="M9 22v-4h6v4" />
    <path d="M8 6h.01" />
    <path d="M16 6h.01" />
    <path d="M12 6h.01" />
    <path d="M12 10h.01" />
    <path d="M12 14h.01" />
    <path d="M16 10h.01" />
    <path d="M16 14h.01" />
    <path d="M8 10h.01" />
    <path d="M8 14h.01" />
  </svg>
);

const IconToggle = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <rect x="1" y="5" width="22" height="14" rx="7" />
    <circle cx="16" cy="12" r="3" />
  </svg>
);

const IconArrowLeft = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </svg>
);

const IconSave = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
    <polyline points="17 21 17 13 7 13 7 21" />
    <polyline points="7 3 7 8 15 8" />
  </svg>
);

const IconCheck = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}
       strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4" aria-hidden="true">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

/* ── Input wrapper bileşeni ─────────────────────────────────────── */
const FormField = ({ id, label, required, icon, error, children }) => (
  <div className="flex flex-col gap-1.5">
    <label htmlFor={id} className="flex items-center gap-1 text-xs font-semibold text-slate-600 uppercase tracking-wide">
      {label}
      {required && <span className="text-rose-500 ml-0.5">*</span>}
    </label>
    <div className="relative">
      {icon && (
        <span className="absolute inset-y-0 left-3 flex items-center text-slate-400 pointer-events-none">
          {icon}
        </span>
      )}
      {children}
    </div>
    {error && (
      <p id={`${id}-err`} className="text-xs text-rose-500 font-medium flex items-center gap-1">
        <span className="inline-block w-1 h-1 rounded-full bg-rose-500 flex-shrink-0" />
        {error}
      </p>
    )}
  </div>
);

/* ── SakinEkle Bileşeni ─────────────────────────────────────────── */
const SakinEkle = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { hasPermission } = useAuth();

  /* ── Düzenleme modu tespiti ── */
  const editMode   = location.state?.editMode ?? false;
  const editData   = location.state?.resident ?? null;

  /* ── Form state — düzenleme modunda gelen veriyle dolu başlar ── */
  const [form, setForm] = useState({
    fullName: editData?.fullName ?? '',
    tcNo:     getDigits(editData?.tcNo).slice(0, FIELD_LIMITS.tcNo),
    phone:    getDigits(editData?.phone).slice(0, FIELD_LIMITS.phone),
    email:    editData?.email    ?? '',
    role:     editData?.role     ?? 'resident',
    cardId:   editData?.cardId   ?? '',
    unit:     editData?.unit     ?? '',
    status:   editData?.status   ?? 'active',
  });

  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError] = useState('');

  /* ── Input handler ── */
  const handleChange = (e) => {
    const { name, value } = e.target;
    const maxLength = FIELD_LIMITS[name];
    const sanitizedValue =
      name === 'tcNo' || name === 'phone'
        ? getDigits(value).slice(0, maxLength)
        : maxLength
          ? value.slice(0, maxLength)
          : value;

    setForm((prev) => ({ ...prev, [name]: sanitizedValue }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: '' }));
  };

  /* ── Validation ── */
  const validate = () => {
    const errs = {};
    if (!form.fullName.trim())       errs.fullName = 'Ad Soyad zorunludur.';
    if (!form.tcNo)                  errs.tcNo = 'TC / Kimlik No zorunludur.';
    else if (!/^\d{11}$/.test(form.tcNo))
                                     errs.tcNo = 'TC / Kimlik No 11 haneli olmalıdır.';
    if (!form.phone)                 errs.phone = 'Telefon numarası zorunludur.';
    else if (!/^\d{11}$/.test(form.phone))
                                     errs.phone = 'Telefon numarası 11 haneli olmalıdır.';
    if (!form.email.trim())          errs.email = 'E-posta adresi zorunludur.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
                                     errs.email = 'Geçerli bir e-posta adresi girin.';
    if (!form.role.trim())           errs.role = 'Rol seçimi zorunludur.';
    if (!form.cardId.trim())         errs.cardId = 'Kart ID zorunludur.';
    if (!form.unit.trim())           errs.unit = 'Blok/Daire No zorunludur.';
    return errs;
  };

  /* ── Submit ── */
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || submitted) return;
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    setIsSubmitting(true);
    setApiError('');
    try {
      if (editMode) {
        await updateUser(editData.id, form);
      } else {
        await createUser(form);
      }
      setSubmitted(true);
      navigate('/site-sakinleri', { replace: true });
    } catch (requestError) {
      setApiError(requestError.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputBase =
    'w-full pl-9 pr-4 py-2.5 rounded-xl border bg-white text-sm text-slate-700 placeholder:text-slate-300 focus:outline-none focus:ring-2 transition-all duration-150';
  const inputNormal = `${inputBase} border-slate-200 focus:ring-blue-400 focus:border-transparent`;
  const inputError  = `${inputBase} border-rose-300 focus:ring-rose-400 focus:border-transparent bg-rose-50/30`;

  const canSubmit = editMode
    ? hasPermission('Kullanıcı düzenleme')
    : hasPermission('Kullanıcı ekleme');
  if (!canSubmit) return <Navigate to="/site-sakinleri" replace />;

  return (
    <div className="p-4 sm:p-6 max-w-3xl mx-auto">



      {/* ── Edit Mode Avatar Info ─── */}
      {editMode && editData && (
        <div className="flex items-center gap-3 mb-6 px-4 py-3 rounded-xl bg-blue-50 border border-blue-100">
          <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-blue-700 text-white text-xs font-bold flex-shrink-0">
            {editData.avatar}
          </div>
          <div>
            <p className="text-xs font-semibold text-blue-700">{editData.fullName} düzenleniyor</p>
            <p className="text-[11px] text-blue-400">{editData.unit}</p>
          </div>
        </div>
      )}

      {/* ── Başarı Mesajı ─── */}
      {submitted && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 px-4 py-3 mb-5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-medium"
        >
          <span className="flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500 text-white flex-shrink-0">
            <IconCheck />
          </span>
          {editMode
            ? 'Sakin bilgileri güncellendi! Listeye yönlendiriliyorsunuz…'
            : 'Sakin başarıyla kaydedildi! Listeye yönlendiriliyorsunuz…'}
        </div>
      )}

      {apiError && (
        <div role="alert" className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
          {apiError}
        </div>
      )}

      {/* ══════════════════════════════════════════════════
          FORM KARTI
      ══════════════════════════════════════════════════ */}
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label="Yeni sakin ekleme formu"
        className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden"
      >
        {/* Kart başlığı */}
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-2.5">
            <div className={[
              'flex items-center justify-center w-8 h-8 rounded-lg text-white shadow-sm',
              editMode
                ? 'bg-gradient-to-br from-amber-400 to-orange-500'
                : 'bg-gradient-to-br from-blue-500 to-blue-700',
            ].join(' ')}>
              <IconUser />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-700">
                {editMode ? 'Bilgileri Düzenle' : 'Kişisel Bilgiler'}
              </p>
              <p className="text-[11px] text-slate-400">Sakin kimlik ve iletişim bilgileri</p>
            </div>
          </div>
        </div>

        {/* Form alanları */}
        <div className="px-6 py-6 grid grid-cols-1 sm:grid-cols-2 gap-5">

          {/* Ad Soyad */}
          <FormField id="fullName" label="Ad Soyad" required icon={<IconUser />} error={errors.fullName}>
            <input
              id="fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              placeholder="Örn: Ahmet Yılmaz"
              value={form.fullName}
              onChange={handleChange}
              maxLength={FIELD_LIMITS.fullName}
              required
              className={errors.fullName ? inputError : inputNormal}
              aria-required="true"
              aria-invalid={!!errors.fullName}
              aria-describedby={errors.fullName ? 'fullName-err' : undefined}
            />
          </FormField>

          {/* TC / Kimlik No */}
          <FormField id="tcNo" label="TC / Kimlik No" required icon={<IconId />} error={errors.tcNo}>
            <input
              id="tcNo"
              name="tcNo"
              type="text"
              inputMode="numeric"
              maxLength={FIELD_LIMITS.tcNo}
              placeholder="12345678901"
              value={form.tcNo}
              onChange={handleChange}
              pattern="\d{11}"
              required
              className={`${errors.tcNo ? inputError : inputNormal} font-mono tracking-widest`}
              aria-required="true"
              aria-invalid={!!errors.tcNo}
              aria-describedby={errors.tcNo ? 'tcNo-err' : undefined}
            />
          </FormField>

          {/* Telefon */}
          <FormField id="phone" label="Telefon Numarası" required icon={<IconPhone />} error={errors.phone}>
            <input
              id="phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="numeric"
              maxLength={FIELD_LIMITS.phone}
              pattern="\d{11}"
              placeholder="05321234567"
              value={form.phone}
              onChange={handleChange}
              required
              className={errors.phone ? inputError : inputNormal}
              aria-required="true"
              aria-invalid={!!errors.phone}
              aria-describedby={errors.phone ? 'phone-err' : undefined}
            />
          </FormField>

          {/* E-posta */}
          <FormField id="email" label="E-posta Adresi" required icon={<IconMail />} error={errors.email}>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="ornek@email.com"
              value={form.email}
              onChange={handleChange}
              maxLength={FIELD_LIMITS.email}
              required
              className={errors.email ? inputError : inputNormal}
              aria-required="true"
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-err' : undefined}
            />
          </FormField>

          {/* Rol */}
          <FormField id="role" label="Rol" required icon={<IconToggle />} error={errors.role}>
            <select
              id="role"
              name="role"
              value={form.role}
              onChange={handleChange}
              className={`${errors.role ? inputError : inputNormal} appearance-none cursor-pointer`}
              aria-required="true"
              aria-invalid={!!errors.role}
            >
              <option value="resident">Sakin</option>
              <option value="manager">Yönetici</option>
              <option value="admin">Admin</option>
            </select>
            <span className="absolute inset-y-0 right-3 flex items-center text-slate-400 pointer-events-none">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
                   strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </FormField>

          {/* Kart ID */}
          <FormField id="cardId" label="Kart ID" required icon={<IconId />} error={errors.cardId}>
            <input
              id="cardId"
              name="cardId"
              type="text"
              placeholder="CARD002"
              value={form.cardId}
              onChange={handleChange}
              maxLength={FIELD_LIMITS.cardId}
              required
              className={errors.cardId ? inputError : inputNormal}
              aria-required="true"
              aria-invalid={!!errors.cardId}
              aria-describedby={errors.cardId ? 'cardId-err' : undefined}
            />
          </FormField>

          {/* Blok / Daire No */}
          <FormField id="unit" label="Blok / Daire No" required icon={<IconBuilding />} error={errors.unit}>
            <input
              id="unit"
              name="unit"
              type="text"
              placeholder="Örn: A Blok / D:5"
              value={form.unit}
              onChange={handleChange}
              maxLength={FIELD_LIMITS.unit}
              required
              className={errors.unit ? inputError : inputNormal}
              aria-required="true"
              aria-invalid={!!errors.unit}
              aria-describedby={errors.unit ? 'unit-err' : undefined}
            />
          </FormField>

          {/* Kayıt Durumu */}
          <FormField id="status" label="Kayıt Durumu" required icon={<IconToggle />}>
            <select
              id="status"
              name="status"
              value={form.status}
              onChange={handleChange}
              className={`${inputNormal} appearance-none cursor-pointer`}
              aria-required="true"
            >
              <option value="active">✅  Aktif</option>
              <option value="passive">⚫  Pasif</option>
            </select>
            {/* Custom chevron */}
            <span className="absolute inset-y-0 right-3 flex items-center text-slate-400 pointer-events-none">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
                   strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </span>
          </FormField>

        </div>

        {/* ── Bilgi notu ─── */}
        <div className="mx-6 mb-5 px-4 py-3 rounded-xl bg-sky-50 border border-sky-100 flex items-start gap-2.5">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}
               strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 text-sky-500 flex-shrink-0 mt-0.5">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <p className="text-xs text-sky-700">
            Sakin eklendiğinde sisteme erişim kartı tanımlaması için{' '}
            <strong className="font-semibold">Kapı Yönetimi</strong> bölümünden yetkilendirme yapılması gerekmektedir.
          </p>
        </div>

        {/* ── Alt buton çubuğu ─── */}
        <div className="px-6 py-4 bg-slate-50/60 border-t border-slate-100 flex flex-col-reverse sm:flex-row items-center justify-end gap-3">

          {/* İptal */}
          <button
            id="cancel-btn"
            type="button"
            onClick={() => navigate('/site-sakinleri')}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-medium text-slate-600 hover:bg-slate-100 hover:border-slate-300 transition-all duration-150"
          >
            <IconArrowLeft />
            İptal
          </button>

          {/* Kaydet / Güncelle */}
          <button
            id="save-btn"
            type="submit"
            disabled={isSubmitting || submitted}
            className={[
              'w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl',
              'text-sm font-semibold text-white transition-all duration-150',
              isSubmitting || submitted
                ? 'bg-slate-300 cursor-not-allowed'
                : editMode
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 shadow-md shadow-amber-400/30 hover:shadow-amber-400/50 hover:-translate-y-0.5 active:translate-y-0'
                  : 'bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-purple-700 shadow-md shadow-blue-400/20 hover:shadow-blue-400/30 hover:-translate-y-0.5 active:translate-y-0',
            ].join(' ')}
          >
            {isSubmitting ? (
              <>
                <svg className="w-4 h-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                </svg>
                {editMode ? 'Güncelleniyor…' : 'Kaydediliyor…'}
              </>
            ) : submitted ? (
              <>
                <IconCheck />
                {editMode ? 'Güncellendi!' : 'Kaydedildi!'}
              </>
            ) : (
              <>
                <IconSave />
                {editMode ? 'Güncelle' : 'Kaydet'}
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default SakinEkle;
