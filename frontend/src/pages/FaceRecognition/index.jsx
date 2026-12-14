import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ActionButton, ApiFeedback, Field, Icon, inputClass } from '../../components/common';
import { useAuth } from '../../hooks/useAuth.js';
import {
  deleteFaceEnrollment,
  deletePanelFaceEnrollment,
  enrollFaceSample,
  enrollPanelFaceSample,
  getFaceEnrollments,
  getPanelFaceEnrollments,
} from '../../services/accessControlService.js';
import { extractFaceDescriptor } from '../../services/faceDescriptor.js';
import { getPanelUsers } from '../../services/roleService.js';
import { getUsers } from '../../services/userService.js';

const FACE_SAMPLE_LIMIT = 3;

const getCameraErrorMessage = (error) => {
  const messages = {
    NotAllowedError: 'Kamera izni verilmedi. Tarayıcı adres çubuğundaki kamera iznini etkinleştirin.',
    NotFoundError: 'Bu cihazda kullanılabilir bir kamera bulunamadı.',
    NotReadableError: 'Kamera başka bir uygulama tarafından kullanılıyor olabilir.',
    OverconstrainedError: 'Kamera istenen görüntü ayarlarını desteklemiyor.',
    SecurityError: 'Kamera yalnızca localhost veya HTTPS bağlantısında kullanılabilir.',
  };
  return messages[error?.name] || 'Kamera başlatılamadı. Kamera bağlantısını ve tarayıcı izinlerini kontrol edin.';
};

const FaceRecognition = () => {
  const location = useLocation();
  const { hasPermission } = useAuth();
  const canManageResidentFaces = hasPermission('Kullanıcı düzenleme');
  const canManagePanelFaces = hasPermission('Rolleri yönetme');
  const canManageFaceData = canManageResidentFaces || canManagePanelFaces;
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const cameraRequestRef = useRef(0);
  const requestedPersonIdRef = useRef(location.state?.enrollmentPersonId || '');
  const requestedEnrollmentType = location.state?.enrollmentType;
  const [users, setUsers] = useState([]);
  const [panelUsers, setPanelUsers] = useState([]);
  const [enrollmentType, setEnrollmentType] = useState(
    requestedEnrollmentType === 'resident' && canManageResidentFaces
      ? 'resident'
      : requestedEnrollmentType === 'panel' && canManagePanelFaces
        ? 'panel'
        : canManagePanelFaces
          ? 'panel'
          : 'resident',
  );
  const [enrollments, setEnrollments] = useState({});
  const [form, setForm] = useState({
    enrollmentPersonId: '',
  });
  const [cameraStatus, setCameraStatus] = useState('idle');
  const [cameraError, setCameraError] = useState('');
  const [enrollmentResult, setEnrollmentResult] = useState(null);
  const [confirmDeleteEnrollment, setConfirmDeleteEnrollment] = useState(false);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [optionsError, setOptionsError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const loadOptions = useCallback(async () => {
    setLoadingOptions(true);
    setOptionsError('');

    const [usersResult, enrollmentsResult, panelUsersResult, panelEnrollmentsResult] = await Promise.allSettled([
      getUsers(),
      canManageResidentFaces ? getFaceEnrollments() : Promise.resolve([]),
      canManagePanelFaces ? getPanelUsers() : Promise.resolve([]),
      canManagePanelFaces ? getPanelFaceEnrollments() : Promise.resolve([]),
    ]);
    const loadedUsers = usersResult.status === 'fulfilled' && Array.isArray(usersResult.value) ? usersResult.value : [];
    const loadedEnrollments = enrollmentsResult.status === 'fulfilled' && Array.isArray(enrollmentsResult.value)
      ? enrollmentsResult.value
      : [];
    const loadedPanelUsers = panelUsersResult.status === 'fulfilled' && Array.isArray(panelUsersResult.value)
      ? panelUsersResult.value
      : [];
    const loadedPanelEnrollments = panelEnrollmentsResult.status === 'fulfilled' && Array.isArray(panelEnrollmentsResult.value)
      ? panelEnrollmentsResult.value
      : [];

    setUsers(loadedUsers);
    setPanelUsers(loadedPanelUsers);
    setEnrollments(Object.fromEntries([
      ...loadedEnrollments.map((item) => [`resident:${item.userId}`, item.sampleCount]),
      ...loadedPanelEnrollments.map((item) => [`panel:${item.userId}`, item.sampleCount]),
    ]));
    const activeUsers = enrollmentType === 'panel'
      ? loadedPanelUsers
        .filter((user) => user.status === 'Aktif')
        .map((user) => ({ ...user, fullName: user.name }))
      : loadedUsers.filter((user) => user.status === 'active');
    const preferredUser = activeUsers[0];
    const requestedPersonId = requestedPersonIdRef.current;
    const requestedUserExists = activeUsers.some((user) => user.id === requestedPersonId);

    setForm((current) => {
      return {
        ...current,
        enrollmentPersonId: requestedUserExists
          ? requestedPersonId
          : activeUsers.some((user) => user.id === current.enrollmentPersonId)
            ? current.enrollmentPersonId
            : preferredUser?.id || '',
      };
    });
    requestedPersonIdRef.current = '';
    const errors = [usersResult, enrollmentsResult, panelUsersResult, panelEnrollmentsResult]
      .filter((request) => request.status === 'rejected')
      .map((request) => request.reason?.message)
      .filter(Boolean);
    setOptionsError([...new Set(errors)].join(' '));
    setLoadingOptions(false);
  }, [canManagePanelFaces, canManageResidentFaces, enrollmentType]);

  useEffect(() => {
    loadOptions();
  }, [loadOptions]);

  useEffect(() => {
    const refreshOptions = () => loadOptions();
    window.addEventListener('focus', refreshOptions);
    return () => window.removeEventListener('focus', refreshOptions);
  }, [loadOptions]);

  useEffect(() => () => {
    cameraRequestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
  }, []);

  const activeUsers = useMemo(
    () => enrollmentType === 'panel'
      ? panelUsers
        .filter((user) => user.status === 'Aktif')
        .map((user) => ({
          ...user,
          fullName: user.name,
          roleLabel: user.role?.name || 'Panel kullanıcısı',
        }))
      : users.filter((user) => user.status === 'active'),
    [enrollmentType, panelUsers, users],
  );
  const selectedEnrollmentUser = activeUsers.find((user) => user.id === form.enrollmentPersonId) || null;
  const cameraIsLive = cameraStatus === 'live';
  const enrollmentKey = `${enrollmentType}:${form.enrollmentPersonId}`;
  const enrollmentSampleCount = Math.min(FACE_SAMPLE_LIMIT, enrollments[enrollmentKey] || 0);

  const clearOperation = () => {
    setEnrollmentResult(null);
    setSubmitError('');
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    clearOperation();
    setConfirmDeleteEnrollment(false);
  };

  const updateEnrollmentType = (nextType) => {
    if (nextType === enrollmentType) return;
    const nextUsers = nextType === 'panel'
      ? panelUsers
        .filter((user) => user.status === 'Aktif')
        .map((user) => ({ ...user, fullName: user.name }))
      : users.filter((user) => user.status === 'active');
    setEnrollmentType(nextType);
    setForm({ enrollmentPersonId: nextUsers[0]?.id || '' });
    clearOperation();
    setConfirmDeleteEnrollment(false);
  };

  const stopCamera = () => {
    cameraRequestRef.current += 1;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraStatus('idle');
    setCameraError('');
  };

  const startCamera = async () => {
    setCameraError('');
    clearOperation();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraStatus('error');
      setCameraError('Bu tarayıcı kamera erişimini desteklemiyor. Localhost veya HTTPS üzerinden güncel bir tarayıcı kullanın.');
      return;
    }

    setCameraStatus('requesting');
    const requestId = cameraRequestRef.current + 1;
    cameraRequestRef.current = requestId;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
      });

      if (cameraRequestRef.current !== requestId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = stream;
      if (!videoRef.current) throw new Error('Kamera görüntü alanı hazırlanamadı.');
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      setCameraStatus('live');
    } catch (error) {
      if (cameraRequestRef.current !== requestId) return;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setCameraStatus('error');
      setCameraError(getCameraErrorMessage(error));
    }
  };

  const canManageSelectedType = enrollmentType === 'panel' ? canManagePanelFaces : canManageResidentFaces;
  const canSubmit =
    canManageSelectedType &&
    !submitting &&
    !loadingOptions &&
    cameraIsLive &&
    Boolean(form.enrollmentPersonId) &&
    enrollmentSampleCount < FACE_SAMPLE_LIMIT;

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    clearOperation();

    try {
      const descriptor = await extractFaceDescriptor(videoRef.current);
      const enrollment = enrollmentType === 'panel'
        ? await enrollPanelFaceSample(form.enrollmentPersonId, descriptor)
        : await enrollFaceSample(form.enrollmentPersonId, descriptor);
      setEnrollments((current) => ({
        ...current,
        [enrollmentKey]: enrollment.data?.sampleCount || 0,
      }));
      setEnrollmentResult(enrollment);
    } catch (requestError) {
      setSubmitError(requestError.message || "Backend API'ye bağlanılamadı.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteEnrollment = async () => {
    if (!form.enrollmentPersonId || submitting) return;
    setSubmitting(true);
    setSubmitError('');
    try {
      const response = enrollmentType === 'panel'
        ? await deletePanelFaceEnrollment(form.enrollmentPersonId)
        : await deleteFaceEnrollment(form.enrollmentPersonId);
      setEnrollments((current) => {
        const next = { ...current };
        delete next[enrollmentKey];
        return next;
      });
      setEnrollmentResult({ ...response, data: { sampleCount: 0, requiredSampleCount: FACE_SAMPLE_LIMIT } });
      setConfirmDeleteEnrollment(false);
    } catch (requestError) {
      setSubmitError(requestError.message || 'Yüz kaydı silinemedi.');
    } finally {
      setSubmitting(false);
    }
  };

  const cameraStatusLabel = {
    idle: 'Kamera kapalı',
    requesting: 'İzin bekleniyor',
    live: 'Canlı yayın',
    error: 'Kamera hatası',
  }[cameraStatus];

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {!canManageFaceData && (
        <div className="border-l-4 border-amber-500 bg-amber-50 p-4 text-sm text-amber-800 dark:bg-amber-500/10 dark:text-amber-200" role="alert">
          Yüz verisi kaydetmek için kullanıcı düzenleme veya rol yönetimi yetkisi gerekir.
        </div>
      )}

      <div className="flex items-start gap-3 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-200">
        <Icon name="shield" className="mt-0.5 h-4 w-4 flex-shrink-0" />
        <p>
          <span className="font-semibold">Tek kayıt ekranı:</span> Kullanıcıyı ve yüz kaydının nerede kullanılacağını seçin. Panel girişi ve fiziksel kapı yetkileri backend tarafında ayrı ayrı kontrol edilir.
        </p>
      </div>

      <ApiFeedback loading={loadingOptions} error={optionsError} onRetry={loadOptions} />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.2fr)_minmax(360px,0.8fr)]">
        {/* Sol Panel — Kamera */}
        <section className="overflow-hidden rounded-lg border border-slate-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">Kamera Görüntüsü</h2>
              <p className="mt-1 text-xs text-slate-400">
                Kamera yalnızca siz izin verdikten sonra açılır.
              </p>
            </div>
            <span className={`inline-flex min-h-7 flex-shrink-0 items-center gap-2 rounded-full border px-2.5 text-xs font-semibold ${cameraIsLive
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300'
              : cameraStatus === 'error'
                ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300'
                : 'border-slate-200 bg-slate-50 text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
            }`}>
              <span className={`h-2 w-2 rounded-full ${cameraIsLive ? 'animate-pulse bg-emerald-500' : 'bg-current'}`} />
              {cameraStatusLabel}
            </span>
          </div>

          <div className="p-5">
            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-slate-950">
              <video
                ref={videoRef}
                className={`h-full w-full object-cover transition-opacity ${cameraIsLive ? 'opacity-100' : 'opacity-0'}`}
                autoPlay
                muted
                playsInline
                aria-label="Canlı kamera görüntüsü"
              />
              {!cameraIsLive && (
                <div className="absolute inset-0 flex flex-col items-center justify-center px-5 text-center text-slate-300">
                  <div className="flex h-16 w-16 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-blue-300">
                    <Icon name="camera" className="h-8 w-8" />
                  </div>
                  <p className="mt-4 text-sm font-semibold">
                    {cameraStatus === 'requesting' ? 'Kamera izni bekleniyor' : 'Kamera kapalı'}
                  </p>
                  <p className="mt-1 max-w-sm text-xs text-slate-500">
                    Kullanıcının yüzünü farklı açılarda kaydetmek için kamerayı açın.
                  </p>
                </div>
              )}
            </div>

            {cameraError && <p className="mt-3 text-sm font-medium text-rose-600 dark:text-rose-300" role="alert">{cameraError}</p>}
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-950/50">
            <p className="text-xs text-slate-400">Yüz şablonları sunucuda kalıcı olarak saklanır; kamera görüntüsü kaydedilmez.</p>
            <div className="flex flex-wrap gap-2">
              {!cameraIsLive ? (
                <ActionButton
                  variant="primary"
                  onClick={startCamera}
                  disabled={!canManageSelectedType || cameraStatus === 'requesting'}
                  icon={<Icon name="camera" />}
                >
                  {cameraStatus === 'requesting' ? 'Kamera Açılıyor...' : cameraStatus === 'error' ? 'Tekrar Dene' : 'Kamera Aç'}
                </ActionButton>
              ) : (
                <ActionButton variant="danger" onClick={stopCamera} icon={<Icon name="stop" />}>
                  Kamerayı Kapat
                </ActionButton>
              )}
            </div>
          </div>
        </section>

        {/* Sağ Panel — Kayıt Bilgileri */}
        <form onSubmit={handleSubmit} className="overflow-hidden rounded-lg border border-slate-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">Kayıt Bilgileri</h2>
            <p className="mt-1 text-xs text-slate-400">Kullanıcıyı ve yüz kaydının kullanım amacını aynı formdan yönetin.</p>
          </div>

          <div className="grid grid-cols-1 gap-5 p-5">
            <Field label="Yüz kaydının kullanım amacı">
              <select
                id="face-enrollment-purpose"
                className={inputClass}
                value={enrollmentType}
                onChange={(event) => updateEnrollmentType(event.target.value)}
                disabled={submitting || loadingOptions || !canManageFaceData}
              >
                {!canManageFaceData && <option value={enrollmentType}>Yüz kaydı yönetme yetkisi yok</option>}
                {canManageResidentFaces && <option value="resident">Fiziksel kapı geçişi</option>}
                {canManagePanelFaces && <option value="panel">Yönetim paneline yüz ile giriş</option>}
              </select>
            </Field>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="face-enrollment-user"
                  className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
                >
                  Kullanıcı
                </label>
                <button
                  type="button"
                  onClick={loadOptions}
                  disabled={loadingOptions || submitting}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 transition-colors hover:text-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:text-blue-400"
                >
                  <Icon name="refresh" className={`h-3.5 w-3.5 ${loadingOptions ? 'animate-spin' : ''}`} />
                  Listeyi yenile
                </button>
              </div>
              <select
                id="face-enrollment-user"
                className={inputClass}
                value={form.enrollmentPersonId}
                onChange={(event) => updateForm('enrollmentPersonId', event.target.value)}
                disabled={!canManageSelectedType || loadingOptions || activeUsers.length === 0}
              >
                <option value="">Kullanıcı seçin</option>
                {activeUsers.map((user) => (
                  <option key={user.id} value={user.id}>{user.fullName} / {user.roleLabel}</option>
                ))}
              </select>
              {!loadingOptions && activeUsers.length === 0 && (
                <span className="text-xs font-medium text-rose-500 dark:text-rose-300">
                  Aktif kullanıcı bulunamadı.
                </span>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>{enrollmentType === 'panel' ? 'Panel girişi örnekleri' : 'Kapı geçişi örnekleri'}</span>
                <span>{enrollmentSampleCount} / {FACE_SAMPLE_LIMIT}</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full bg-blue-600 transition-all"
                  style={{ width: `${Math.min(100, (enrollmentSampleCount / FACE_SAMPLE_LIMIT) * 100)}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-slate-400">
                Önden, hafif sağdan ve hafif soldan toplam üç örnek alın. Üç örnek tamamlandığında yüz eşleştirmesi kullanıma hazır olur.
              </p>
            </div>

            {enrollmentSampleCount > 0 && (
              <div className="border-t border-slate-100 pt-4 dark:border-slate-800">
                {!confirmDeleteEnrollment ? (
                  <ActionButton className="w-full" variant="danger" onClick={() => setConfirmDeleteEnrollment(true)} icon={<Icon name="trash" />}>
                    Yüz Kaydını Sıfırla
                  </ActionButton>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-rose-600 dark:text-rose-300">
                      Seçili kullanım amacındaki yüz örnekleri kalıcı olarak silinecek.
                    </p>
                    <div className="flex gap-2">
                      <ActionButton className="flex-1" onClick={() => setConfirmDeleteEnrollment(false)}>İptal</ActionButton>
                      <ActionButton className="flex-1" variant="danger" onClick={handleDeleteEnrollment}>Kaydı Sil</ActionButton>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="border-t border-slate-100 bg-slate-50/70 px-5 py-4 dark:border-slate-800 dark:bg-slate-950/50">
            <p className="mb-3 text-xs text-slate-400">
              {selectedEnrollmentUser?.fullName || 'Kullanıcı'} için “{enrollmentType === 'panel' ? 'Yönetim paneline yüz ile giriş' : 'Fiziksel kapı geçişi'}” amacıyla farklı açılardan toplam {FACE_SAMPLE_LIMIT} örnek gereklidir.
            </p>

            {/* Adım rehberi */}
            <ol className="mb-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <li className={`flex items-center gap-2 ${cameraIsLive ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${cameraIsLive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800'}`}>1</span>
                Kamerayı açın
              </li>
              <li className={`flex items-center gap-2 ${form.enrollmentPersonId ? 'text-emerald-600 dark:text-emerald-400' : ''}`}>
                <span className={`flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${form.enrollmentPersonId ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800'}`}>2</span>
                Kullanıcı seçin
              </li>
              <li className="flex items-center gap-2">
                <span className="flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold dark:bg-slate-800">3</span>
                Yüz Verisini Kaydet'e basın
              </li>
            </ol>

            <ActionButton
              id="enroll-face-btn"
              className="w-full"
              type="submit"
              variant="primary"
              disabled={!canSubmit}
              icon={<Icon name="scan-face" />}
            >
              {submitting
                ? 'Yüz Örneği Kaydediliyor...'
                : enrollmentSampleCount >= FACE_SAMPLE_LIMIT
                  ? 'Yüz Kaydı Tamamlandı'
                  : 'Yüz Verisini Kaydet'}
            </ActionButton>
          </div>
        </form>
      </div>

      {/* Sonuç Paneli */}
      <section className="overflow-hidden rounded-lg border border-slate-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900" aria-live="polite">
        <div className="border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">Kayıt Sonucu</h2>
          <p className="mt-1 text-xs text-slate-400">Yüz örneği kaydının sonucu burada gösterilir.</p>
        </div>

        <div className="p-5">
          {submitting && (
            <div className="flex min-h-36 flex-col items-center justify-center text-center text-slate-500 dark:text-slate-300" role="status">
              <span className="h-7 w-7 animate-spin rounded-full border-2 border-blue-200 border-t-blue-600" />
              <p className="mt-3 text-sm font-semibold">Yüz örneği kaydediliyor...</p>
            </div>
          )}

          {!submitting && !enrollmentResult && !submitError && (
            <div className="flex min-h-36 flex-col items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 px-5 text-center dark:border-slate-700 dark:bg-slate-950/50">
              <Icon name="scan-face" className="h-8 w-8 text-blue-500" />
              <p className="mt-3 text-sm font-semibold text-slate-700 dark:text-slate-200">Sonuç bekleniyor</p>
              <p className="mt-1 max-w-lg text-xs text-slate-400">Kamerayı açıp kullanıcı seçtikten sonra kayıt işlemini başlatın.</p>
            </div>
          )}

          {!submitting && submitError && (
            <div className="border-l-4 border-rose-500 bg-rose-50 p-4 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
              <div className="flex items-start gap-3">
                <Icon name="x" className="mt-0.5 h-5 w-5 flex-shrink-0" />
                <div><p className="text-sm font-semibold">İşlem tamamlanamadı</p><p className="mt-1 text-sm">{submitError}</p></div>
              </div>
            </div>
          )}

          {!submitting && enrollmentResult && !submitError && (
            <div className="border-l-4 border-emerald-500 bg-emerald-50 p-4 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-200">
              <div className="flex items-start gap-3">
                <Icon name="check" className="mt-0.5 h-5 w-5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-semibold">{enrollmentResult.message}</p>
                  <p className="mt-1 text-sm">
                    Kayıtlı örnek sayısı: {Math.min(FACE_SAMPLE_LIMIT, enrollmentResult.data?.sampleCount || 0)} / {FACE_SAMPLE_LIMIT}
                  </p>
                  {enrollmentResult.data?.ready && (
                    <p className="mt-1 text-sm font-semibold">
                      {enrollmentType === 'panel'
                        ? 'Yönetim paneline yüz ile giriş kullanıma hazır.'
                        : 'Fiziksel kapı geçişi için yüz eşleştirmesi kullanıma hazır.'}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export default FaceRecognition;
