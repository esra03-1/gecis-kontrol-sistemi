import { useState, useRef, useEffect, useCallback } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/common';
import { useAuth } from '../../hooks/useAuth.js';
import { extractFaceDescriptor, loadFaceApi, loadFaceDescriptorModels } from '../../services/faceDescriptor.js';

/* ── Constants ────────────────────────────────────────────────────── */
const MODELS_URL = '/models';


const EMOTION_MAP = {
  happy:     { label: 'Mutlu',     emoji: '😊', color: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' },
  sad:       { label: 'Üzgün',     emoji: '😢', color: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
  neutral:   { label: 'Nötr',      emoji: '😐', color: 'bg-slate-500/20 text-slate-300 border-slate-500/30' },
  angry:     { label: 'Sinirli',   emoji: '😠', color: 'bg-rose-500/20 text-rose-400 border-rose-500/30' },
  surprised: { label: 'Şaşkın',   emoji: '😲', color: 'bg-amber-500/20 text-amber-400 border-amber-500/30' },
  fearful:   { label: 'Korkmuş',  emoji: '😨', color: 'bg-purple-500/20 text-purple-400 border-purple-500/30' },
  disgusted: { label: 'İğrenmiş', emoji: '🤢', color: 'bg-green-500/20 text-green-400 border-green-500/30' },
};

const scanLineStyle = {
  position: 'absolute', left: 0, right: 0, height: '2px',
  background: 'linear-gradient(90deg, transparent, #3b82f6, #60a5fa, #3b82f6, transparent)',
  boxShadow: '0 0 12px 3px rgba(59,130,246,0.55)',
  animation: 'scanMove 2.4s ease-in-out infinite',
};

/* ── Component ────────────────────────────────────────────────────── */
const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { faceLogin, login, user } = useAuth();

  /* password tab */
  const [tab, setTab] = useState('password');
  const [formData, setFormData] = useState({ email: '', password: '', rememberMe: false });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  /* camera tab */
  const cameraId = useRef(0);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(null);
  const [camStatus, setCamStatus] = useState('idle'); // idle | loading-models | requesting | active | scanning | denied | success
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [emotion, setEmotion] = useState(null);     // { label, emoji, color, score }
  const [faceBox, setFaceBox] = useState(null);     // { x, y, w, h } normalized
  const [scanProgress, setScanProgress] = useState(0);
  const [scanResult, setScanResult] = useState(null); // null | { matched, message, user }

  /* ── Password form handlers ─────────────────────────────────── */
  const handleChange = ({ target }) => {
    const { name, value, type, checked } = target;
    setFormData((c) => ({ ...c, [name]: type === 'checkbox' ? checked : value }));
    if (error) setError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!formData.email.trim() || !formData.password) {
      setError('Lütfen e-posta adresinizi ve şifrenizi girin.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      await login({ email: formData.email.trim(), password: formData.password, remember: formData.rememberMe });
      navigate(location.state?.from || '/dashboard', { replace: true });
    } catch (apiError) {
      setError(apiError.message || 'Giriş yapılamadı. Bilgilerinizi kontrol edip tekrar deneyin.');
    } finally {
      setIsLoading(false);
    }
  };

  /* ── Camera helpers ─────────────────────────────────────────── */
  const stopCamera = useCallback(() => {
    cameraId.current++;
    if (rafRef.current) { cancelAnimationFrame(rafRef.current); rafRef.current = null; }
    if (streamRef.current) { streamRef.current.getTracks().forEach((t) => t.stop()); streamRef.current = null; }
    if (videoRef.current) videoRef.current.srcObject = null;
    setEmotion(null);
    setFaceBox(null);
  }, []);

  /* ── Load face-api.js models ────────────────────────────────── */
  const loadModels = useCallback(async (id) => {
    if (modelsLoaded) return true;
    setCamStatus('loading-models');
    try {
      await Promise.all([
        loadFaceDescriptorModels(),
        loadFaceApi().then(api => api.nets.faceExpressionNet.loadFromUri(MODELS_URL)),
      ]);
      setModelsLoaded(true);
      return true;
    } catch (err) {
      if (cameraId.current !== id) return false;
      console.error('[FaceAPI] Model yükleme hatası:', err);
      setError('Yüz analizi modelleri yüklenemedi. Ağ bağlantınızı kontrol edin.');
      setCamStatus('idle');
      return false;
    }
  }, [modelsLoaded]);

  /* ── Real-time detection loop ───────────────────────────────── */
  const runDetectionLoop = useCallback((faceapi, id) => {
    const options = new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.35 });
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.paused || video.ended) return;

    const detect = async () => {
      if (!videoRef.current || videoRef.current.paused) return;

      const result = await faceapi
        .detectSingleFace(video, options)
        .withFaceLandmarks()
        .withFaceExpressions();

      if (cameraId.current !== id) return;
      if (result) {
        /* Draw overlay canvas */
        const dims = faceapi.matchDimensions(canvas, video, true);
        faceapi.draw.drawDetections(canvas, faceapi.resizeResults(result, dims));

        /* Extract dominant emotion */
        const exprs = result.expressions;
        const topKey = Object.keys(exprs).reduce((a, b) => exprs[a] > exprs[b] ? a : b);
        const score = Math.round(exprs[topKey] * 100);
        const meta = EMOTION_MAP[topKey] || EMOTION_MAP.neutral;
        setEmotion({ ...meta, key: topKey, score });

        /* Store normalized face box */
        const box = result.detection.box;
        setFaceBox({ x: box.x, y: box.y, w: box.width, h: box.height });
      } else {
        /* Clear canvas if no face */
        canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        setEmotion(null);
        setFaceBox(null);
      }

      rafRef.current = requestAnimationFrame(detect);
    };

    rafRef.current = requestAnimationFrame(detect);
  }, []);

  /* ── Start camera ───────────────────────────────────────────── */
  const startCamera = async () => {
    setError('');
    setScanResult(null);

    const id = ++cameraId.current;
    const ok = await loadModels(id);
    if (!ok || cameraId.current !== id) return;

    setCamStatus('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
      });
      if (cameraId.current !== id) return stream.getTracks().forEach(track => track.stop());
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      if (cameraId.current !== id) return;
      setCamStatus('active');
      runDetectionLoop(await loadFaceApi(), id);
    } catch {
      if (cameraId.current !== id) return;
      stopCamera();
      setCamStatus('denied');
      setError('Kamera erişimi reddedildi. Tarayıcı ayarlarından kamera iznini etkinleştirin.');
    }
  };

  /* ── Capture frame & send to backend ─────────────────────────── */
  const handleFaceScan = async () => {
    if (camStatus !== 'active') { startCamera(); return; }
    const id = cameraId.current;
    setCamStatus('scanning');
    setError('');
    setScanResult(null);

    /* Animate progress */
    let prog = 0;
    setScanProgress(0);
    const progInterval = setInterval(() => {
      prog = Math.min(prog + 3, 85); // hold at 85% until API responds
      setScanProgress(prog);
    }, 60);

    try {
      /* Capture current video frame */
      const captureCanvas = document.createElement('canvas');
      captureCanvas.width = videoRef.current.videoWidth;
      captureCanvas.height = videoRef.current.videoHeight;
      captureCanvas.getContext('2d').drawImage(videoRef.current, 0, 0);
      const descriptor = await extractFaceDescriptor(captureCanvas);

      if (id !== cameraId.current) return;
      /* Send to backend */
      const result = await faceLogin(descriptor, formData.rememberMe);

      clearInterval(progInterval);
      setScanProgress(100);
      setScanResult({ matched: true, message: result.message, user: result.user });
      setCamStatus('success');

      stopCamera();


    } catch (apiError) {
      clearInterval(progInterval);
      if (id !== cameraId.current) return;
      setScanProgress(0);
      const msg = apiError.message || 'Erişim Reddedildi: Tanımlanamayan profil.';
      setScanResult({ matched: false, message: msg });
      setError(msg);
      setCamStatus('active');
    } finally {
      clearInterval(progInterval);
    }
  };

  /* ── Tab switch cleanup ─────────────────────────────────────── */
  useEffect(() => {
    if (tab !== 'camera') { stopCamera(); setCamStatus('idle'); }
    return () => { if (tab !== 'camera') stopCamera(); };
  }, [tab, stopCamera]);

  /* ── Unmount cleanup ────────────────────────────────────────── */
  useEffect(() => () => stopCamera(), [stopCamera]);

  if (user) return <Navigate to={location.state?.from || "/dashboard"} replace />;

  /* ─────────────────────── RENDER ──────────────────────────── */
  return (
    <>
      <style>{`
        @keyframes scanMove { 0% { top:10%; } 50% { top:85%; } 100% { top:10%; } }
        @keyframes pulseRing { 0%,100% { opacity:.55; transform:scale(1); } 50% { opacity:1; transform:scale(1.06); } }
        @keyframes fadeSlide { from { opacity:0; transform:translateY(10px); } to { opacity:1; transform:translateY(0); } }
        @keyframes successPulse { 0%,100% { box-shadow: 0 0 0 0 rgba(16,185,129,.4); } 50% { box-shadow: 0 0 0 12px rgba(16,185,129,0); } }
        .login-tab-panel { animation: fadeSlide .28s ease both; }
        .face-canvas { position:absolute; inset:0; pointer-events:none; }
      `}</style>

      <main className="login-shell">
        <div className="login-brand" aria-hidden="true">
          <div className="flex items-center gap-3 text-lg font-bold"><Icon name="shield" className="h-8 w-8" /> GKS Panel</div>
          <svg viewBox="0 0 420 285" fill="none" className="mx-auto my-5 w-full max-w-md">
            <defs><linearGradient id="beam" x2="1" y2="1"><stop stopColor="#5eead4"/><stop offset="1" stopColor="#60a5fa"/></linearGradient></defs>
            {[0,1,2,3,4,5].map(i => <path key={i} transform={`translate(0 ${i*12})`} d="M20 148 210 56 400 148 210 240Z" stroke="#93c5fd" opacity={0.4-i*.06}/>)}
            <path d="m117 148 93-45 93 45-93 46Z" fill="#38bdf8" opacity=".16"/>
            <path d="M210 21 282 46V102Q282 158 210 194Q138 158 138 102V46Z" fill="#112f57" stroke="url(#beam)" strokeWidth="3"/>
            <path d="m180 102 20 20 42-46" stroke="url(#beam)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"/>
            <g fill="#67e8f9"><circle cx="20" cy="148" r="5"/><circle cx="400" cy="148" r="5"/><circle cx="210" cy="240" r="5"/></g>
          </svg>
          <p className="text-4xl font-bold tracking-tight">Geçiş Kontrol Sistemi</p>
          <p className="mt-3 max-w-sm leading-7 text-blue-100">Kapıları, geçiş kayıtlarını ve alarmları tek panelden yönetin.</p>
        </div>
        <section className="w-full max-w-[460px] rounded-3xl border border-white/10 bg-white p-5 shadow-2xl sm:p-8" aria-labelledby="login-title">
          <div className="mb-5 flex items-center gap-2 font-bold text-blue-600 lg:hidden"><Icon name="shield" className="h-6 w-6"/> Geçiş Kontrol Sistemi</div>
          <div className="mb-6">
            <h1 id="login-title" className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Panele giriş</h1>
            <p className="mt-2 text-sm text-slate-500">Giriş yönteminizi seçin.</p>
          </div>

          {/* error banner */}
          {error && (
            <div role="alert" className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm leading-5 text-rose-700">
              <Icon name="alert-triangle" className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* TAB SWITCHER */}
          <div className="mb-4 grid shrink-0 grid-cols-2 gap-1 rounded-2xl bg-slate-100 p-1" onKeyDown={event => {
            if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              const password = event.key === 'Home' || (event.key !== 'End' && tab === 'camera');
              const target = document.getElementById(password ? 'tab-password' : 'tab-camera');
              target.focus();
              target.click();
            }
          }} role="tablist"  aria-label="Giriş yöntemi">
            <button role="tab" id="tab-password" tabIndex={tab === 'password' ? 0 : -1} aria-selected={tab === 'password'} aria-controls="panel-password"
              onClick={() => { setTab('password'); setError(''); }}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${tab === 'password' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <Icon name="lock" className="h-[15px] w-[15px]" />
              Şifre
            </button>
            <button role="tab" id="tab-camera" tabIndex={tab === 'camera' ? 0 : -1} aria-selected={tab === 'camera'} aria-controls="panel-camera"
              onClick={() => { setTab('camera'); setError(''); }}
              className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${tab === 'camera' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              <Icon name="scan-face" className="h-[15px] w-[15px]" />
              Yüz tanıma
            </button>
          </div>

          {/* ── PASSWORD PANEL ── */}
          {tab === 'password' && (
            <div id="panel-password" role="tabpanel" aria-labelledby="tab-password" className="login-tab-panel min-h-0 flex-1">
              <form className="space-y-5" onSubmit={handleSubmit}>
                <div>
                  <label htmlFor="login-email" className="mb-1.5 block text-[13px] font-semibold text-slate-700">E-posta adresi</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="mail" className="h-[18px] w-[18px]" /></span>
                    <input id="login-email" name="email" type="email" autoComplete="email" inputMode="email" value={formData.email} onChange={handleChange} placeholder="ornek@sirket.com" className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-11 pr-4 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" required />
                  </div>
                </div>
                <div>
                  <label htmlFor="login-password" className="mb-1.5 block text-[13px] font-semibold text-slate-700">Şifre</label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"><Icon name="lock" className="h-[18px] w-[18px]" /></span>
                    <input id="login-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={formData.password} onChange={handleChange} placeholder="Şifrenizi girin" className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-11 pr-12 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 hover:border-slate-300 focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10" required />
                    <button type="button" onClick={() => setShowPassword((s) => !s)} className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500" aria-label={showPassword ? 'Şifreyi gizle' : 'Şifreyi göster'}>
                      <Icon name={showPassword ? 'eye-off' : 'eye'} className="h-[18px] w-[18px]" />
                    </button>
                  </div>
                </div>
                <label className="flex w-fit cursor-pointer items-center gap-2.5 text-sm text-slate-600" htmlFor="login-remember">
                  <input id="login-remember" name="rememberMe" type="checkbox" checked={formData.rememberMe} onChange={handleChange} className="h-4 w-4 rounded border-slate-300 accent-blue-600" />
                  Bu cihazda beni hatırla
                </label>
                <button id="login-submit" type="submit" disabled={isLoading} className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:cursor-wait disabled:opacity-65">
                  {isLoading ? <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> Giriş yapılıyor</> : <>Giriş Yap <Icon name="arrow-right" className="h-4 w-4" /></>}
                </button>
              </form>
            </div>
          )}

          {/* ── CAMERA PANEL ── */}
          {tab === 'camera' && (
            <div id="panel-camera" role="tabpanel" aria-labelledby="tab-camera" className="login-tab-panel flex min-h-0 flex-1 flex-col gap-3">

              {/* ── viewport ── */}
              <div className="relative aspect-video w-full overflow-hidden rounded-lg border border-slate-800 bg-slate-900 shadow-inner">

                {/* video */}
                <video ref={videoRef} muted playsInline className="absolute inset-0 h-full w-full object-cover"
                  style={{ display: (camStatus === 'active' || camStatus === 'scanning' || camStatus === 'success') ? 'block' : 'none' }} />

                {/* face-api canvas overlay */}
                <canvas ref={canvasRef} className="face-canvas" />

                {/* idle / denied / loading-models placeholder */}
                {(camStatus === 'idle' || camStatus === 'denied' || camStatus === 'loading-models') && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    {camStatus === 'loading-models' ? (
                      <>
                        <span className="h-10 w-10 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
                        <p className="text-[13px] text-slate-400">AI modelleri yükleniyor…</p>
                      </>
                    ) : (
                      <>
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-slate-800 text-slate-500" style={{ animation: 'pulseRing 2.5s ease-in-out infinite' }}>
                          <Icon name="scan-face" className="h-9 w-9" />
                        </div>
                        <p className="text-[13px] font-medium text-slate-500">
                          {camStatus === 'denied' ? 'Kamera erişimi reddedildi' : 'Kamera bağlantısı bekleniyor'}
                        </p>
                      </>
                    )}
                  </div>
                )}

                {/* requesting spinner */}
                {camStatus === 'requesting' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3">
                    <span className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
                    <p className="text-[13px] text-slate-400">Kamera başlatılıyor…</p>
                  </div>
                )}

                {/* scanning sweep line */}
                {camStatus === 'scanning' && <div style={scanLineStyle} />}

                {/* SUCCESS overlay */}
                {camStatus === 'success' && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-emerald-950/60 backdrop-blur-sm">
                    <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500" style={{ animation: 'successPulse 1s ease-in-out 2' }}>
                      <Icon name="check" className="h-8 w-8 text-white" />
                    </div>
                    <p className="text-center text-sm font-semibold text-emerald-300">{scanResult?.message}</p>
                    <p className="text-xs text-emerald-400/70">Dashboard'a yönlendiriliyor…</p>
                  </div>
                )}

                {/* corner scanning brackets */}
                {(camStatus === 'active' || camStatus === 'scanning' || camStatus === 'success') && (
                  <>
                    <span className={`pointer-events-none absolute left-3 top-3 h-7 w-7 border-l-2 border-t-2 rounded-tl-md ${camStatus === 'success' ? 'border-emerald-400' : 'border-blue-400'}`} />
                    <span className={`pointer-events-none absolute right-3 top-3 h-7 w-7 border-r-2 border-t-2 rounded-tr-md ${camStatus === 'success' ? 'border-emerald-400' : 'border-blue-400'}`} />
                    <span className={`pointer-events-none absolute bottom-3 left-3 h-7 w-7 border-b-2 border-l-2 rounded-bl-md ${camStatus === 'success' ? 'border-emerald-400' : 'border-blue-400'}`} />
                    <span className={`pointer-events-none absolute bottom-3 right-3 h-7 w-7 border-b-2 border-r-2 rounded-br-md ${camStatus === 'success' ? 'border-emerald-400' : 'border-blue-400'}`} />
                  </>
                )}

                {/* face guide oval */}
                {(camStatus === 'active' || camStatus === 'scanning') && (
                  <div className={`pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed transition-colors duration-300 ${faceBox ? 'border-blue-400/70' : 'border-slate-600/50'}`}
                    style={{ width: '38%', aspectRatio: '3/4' }} />
                )}

                {/* scan progress bar */}
                {camStatus === 'scanning' && (
                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-800">
                    <div className="h-full bg-gradient-to-r from-blue-500 to-indigo-500 transition-all duration-100" style={{ width: `${scanProgress}%` }} />
                  </div>
                )}

                {/* live status chip */}
                {(camStatus === 'active' || camStatus === 'scanning') && (
                  <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/50 px-2.5 py-1 backdrop-blur-sm">
                    <span className={`h-1.5 w-1.5 rounded-full ${camStatus === 'scanning' ? 'animate-pulse bg-blue-400' : 'bg-emerald-400'}`} />
                    <span className="text-[11px] font-semibold text-white/80">{camStatus === 'scanning' ? 'Taranıyor…' : 'Canlı'}</span>
                  </div>
                )}

                {/* ── EMOTION BADGE ── */}
                {emotion && (camStatus === 'active' || camStatus === 'scanning') && (
                  <div className={`absolute right-3 bottom-3 flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold backdrop-blur-sm transition-all duration-300 ${emotion.color}`}>
                    <span role="img" aria-label={emotion.label}>{emotion.emoji}</span>
                    <span>{emotion.label}</span>
                    <span className="opacity-60">{emotion.score}%</span>
                  </div>
                )}

                {/* no face indicator */}
                {!faceBox && (camStatus === 'active') && (
                  <div className="absolute inset-x-0 bottom-10 flex justify-center">
                    <span className="rounded-full bg-black/50 px-3 py-1 text-[11px] text-slate-400 backdrop-blur-sm">
                      Yüzünüzü kameraya doğrultun
                    </span>
                  </div>
                )}
              </div>

              {/* instruction */}
              <p className="text-center text-[12px] leading-4 text-slate-500">
                {camStatus === 'idle' && 'Yüz kaydı yapılmış aktif panel hesabınızla giriş yapmak için kameraya erişim izni verin.'}
                {camStatus === 'loading-models' && 'AI modelleri yükleniyor, lütfen bekleyin...'}
                {camStatus === 'requesting' && 'Kamera erişim izni bekleniyor…'}
                {camStatus === 'active' && (!faceBox ? 'Yüzünüzü kameraya doğrultun ve taramayı başlatın.' : 'Yüz algılandı. Şimdi tarama yapabilirsiniz.')}
                {camStatus === 'scanning' && 'Lütfen sabit durun, yüz analiz ediliyor…'}
                {camStatus === 'denied' && 'Tarayıcı ayarlarından kamera iznini etkinleştirip tekrar deneyin.'}
                {camStatus === 'success' && (scanResult?.user ? `Hoş geldiniz, ${scanResult.user.name || scanResult.user.firstName}!` : 'Kimlik doğrulandı!')}
              </p>

              {/* CTA button */}
              <button id="camera-scan-btn" type="button"
                disabled={camStatus === 'loading-models' || camStatus === 'requesting' || camStatus === 'scanning' || camStatus === 'success'}
                onClick={handleFaceScan}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-lg shadow-blue-600/20 transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/25 disabled:cursor-wait disabled:opacity-65">
                {(camStatus === 'idle' || camStatus === 'denied') && <><Icon name="camera" className="h-4 w-4" /> Kamerayı aç</>}
                {camStatus === 'loading-models' && <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> Modeller Yükleniyor…</>}
                {camStatus === 'requesting' && <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> Bağlanıyor…</>}
                {camStatus === 'scanning' && <><span className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" /> Yüz Taranıyor…</>}
                {camStatus === 'success' && <><Icon name="check" className="h-4 w-4" /> Giriş Başarılı</>}
                {camStatus === 'active' && (
                  faceBox
                    ? <><Icon name="scan-face" className="h-4 w-4" /> Yüz Taramasını Başlat</>
                    : <><Icon name="scan-face" className="h-4 w-4" /> Yüz Taraması Başlat</>
                )}
              </button>

              {/* stop camera */}
              {(camStatus === 'active' || camStatus === 'scanning') && (
                <button type="button" onClick={() => { stopCamera(); setCamStatus('idle'); setScanResult(null); setError(''); }}
                  className="flex w-full items-center justify-center gap-1.5 text-[12px] text-slate-400 transition hover:text-rose-500">
                  <Icon name="stop" className="h-3.5 w-3.5" /> Kamerayı Durdur
                </button>
              )}
            </div>
          )}

          {/* footer */}
          <p className="mt-4 shrink-0 border-t border-slate-100 pt-3 text-center text-xs leading-5 text-slate-500">
            Yalnızca yetkili kullanıcılar içindir.
          </p>
        </section>
      </main>
    </>
  );
};

export default Login;
