import { Link } from 'react-router-dom';
import { useId, useState } from 'react';

const baseButton =
  'inline-flex items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-blue-400 disabled:cursor-not-allowed disabled:opacity-60';

export const Icon = ({ name, className = 'w-4 h-4' }) => {
  const icons = {
    search: (
      <>
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </>
    ),
    plus: (
      <>
        <line x1="12" y1="5" x2="12" y2="19" />
        <line x1="5" y1="12" x2="19" y2="12" />
      </>
    ),
    edit: (
      <>
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </>
    ),
    trash: (
      <>
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
        <path d="M10 11v6" />
        <path d="M14 11v6" />
        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
      </>
    ),
    eye: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),
    'eye-off': (
      <>
        <path d="M3 3l18 18" />
        <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
        <path d="M9.9 4.2A10.5 10.5 0 0 1 12 4c6.5 0 10 8 10 8a17.5 17.5 0 0 1-2.1 3.2" />
        <path d="M6.6 6.6C3.6 8.5 2 12 2 12s3.5 8 10 8a9.7 9.7 0 0 0 4.2-.9" />
      </>
    ),
    mail: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="m3 7 9 6 9-6" />
      </>
    ),
    'arrow-right': (
      <>
        <path d="M5 12h14" />
        <path d="m13 6 6 6-6 6" />
      </>
    ),
    'alert-triangle': (
      <>
        <path d="M10.3 3.7 2.2 18a2 2 0 0 0 1.8 3h16a2 2 0 0 0 1.8-3L13.7 3.7a2 2 0 0 0-3.4 0z" />
        <path d="M12 9v4" />
        <path d="M12 17h.01" />
      </>
    ),
    lock: (
      <>
        <rect x="3" y="11" width="18" height="10" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </>
    ),
    wrench: (
      <>
        <path d="M14.7 6.3a4 4 0 0 0-5 5L3 18l3 3 6.7-6.7a4 4 0 0 0 5-5l-2.4 2.4-3-3 2.4-2.4z" />
      </>
    ),
    check: <polyline points="20 6 9 17 4 12" />,
    x: (
      <>
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </>
    ),
    history: (
      <>
        <path d="M3 11a9 9 0 1 1 2.6 7M3 5v6h6" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    filter: <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />,
    shield: <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />,
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
      </>
    ),
    users: (
      <>
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06A1.65 1.65 0 0 0 15 19.4a1.65 1.65 0 0 0-1 .6 1.65 1.65 0 0 0-.33 1.82V22a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 8.6 20a1.65 1.65 0 0 0-1.82-.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-.6-1 1.65 1.65 0 0 0-1.82-.33H2a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4 8.6a1.65 1.65 0 0 0-.33-1.82l-.06-.06A2 2 0 1 1 6.44 3.9l.06.06A1.65 1.65 0 0 0 8.6 4.6a1.65 1.65 0 0 0 1-.6 1.65 1.65 0 0 0 .33-1.82V2a2 2 0 1 1 4 0v.09A1.65 1.65 0 0 0 15 4.6a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 8.6c.14.31.36.58.6.8.24.22.55.35.91.35H21a2 2 0 1 1 0 4h-.09A1.65 1.65 0 0 0 19.4 15z" />
      </>
    ),
    'scan-face': (
      <>
        <path d="M4 8V5a1 1 0 0 1 1-1h3" />
        <path d="M16 4h3a1 1 0 0 1 1 1v3" />
        <path d="M20 16v3a1 1 0 0 1-1 1h-3" />
        <path d="M8 20H5a1 1 0 0 1-1-1v-3" />
        <circle cx="12" cy="10" r="3" />
        <path d="M7.5 17c.8-2.1 2.3-3 4.5-3s3.7.9 4.5 3" />
      </>
    ),
    camera: (
      <>
        <path d="M14.5 4l1.5 2H20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l1.5-2h5z" />
        <circle cx="12" cy="13" r="4" />
      </>
    ),
    card: (
      <>
        <rect x="2" y="5" width="20" height="14" rx="2" />
        <circle cx="8" cy="12" r="2" />
        <path d="M5 17c.7-1.7 1.7-2.5 3-2.5s2.3.8 3 2.5" />
        <line x1="14" y1="10" x2="19" y2="10" />
        <line x1="14" y1="14" x2="19" y2="14" />
      </>
    ),
    stop: <rect x="5" y="5" width="14" height="14" rx="1" />,
    refresh: (
      <>
        <polyline points="23 4 23 10 17 10" />
        <polyline points="1 20 1 14 7 14" />
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
        <path d="M20.49 15a9 9 0 0 1-14.85 3.36L1 14" />
      </>
    ),
    logout: (
      <>
        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
        <polyline points="16 17 21 12 16 7" />
        <line x1="21" y1="12" x2="9" y2="12" />
      </>
    ),
  };

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {icons[name] ?? icons.shield}
    </svg>
  );
};

export const PageHeader = ({ title, description, actions }) => (
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      {title && <h2 className="text-xl font-bold tracking-tight text-slate-800 dark:text-slate-100">{title}</h2>}
      {description && (
        <p className="mt-1 max-w-3xl text-sm text-slate-600 dark:text-slate-300">
          {description}
        </p>
      )}
    </div>
    {actions && <div className="flex flex-wrap gap-2 sm:ml-auto sm:flex-shrink-0">{actions}</div>}
  </div>
);

export const StatCard = ({ id, title, value, tone = 'blue', icon, helper, to }) => (
  <article id={id} className="metric" data-tone={tone}>
    <div>
      <p>{to ? <Link to={to}>{title} <span aria-hidden="true">↗</span></Link> : title}</p>
      <strong>{value}</strong>
      {helper && <small>{helper}</small>}
    </div>
    <span aria-hidden="true">{icon}</span>
  </article>
);

const normalizeKey = (value) =>
  String(value || '')
    .toLocaleLowerCase('tr-TR')
    .replaceAll('ı', 'i')
    .replaceAll('ş', 's')
    .replaceAll('ö', 'o')
    .replaceAll('ü', 'u')
    .replaceAll('ğ', 'g')
    .replaceAll('ç', 'c');

export const StatusBadge = ({ value, type = 'status' }) => {
  const green = 'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/20';
  const amber = 'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/20';
  const sky = 'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/20';
  const orange = 'bg-orange-100 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/20';
  const slate = 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  const rose = 'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/20';
  const blue = 'bg-blue-100 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/20';
  const styles = {
    active: green,
    aktif: green,
    successful: green,
    basarili: green,
    solved: green,
    cozuldu: green,
    locked: amber,
    kilitli: amber,
    review: sky,
    inceleniyor: sky,
    maintenance: orange,
    bakimda: orange,
    passive: slate,
    pasif: slate,
    denied: rose,
    reddedildi: rose,
    failed: rose,
    basarisiz: rose,
    unauthorized: rose,
    yetkisiz: rose,
    new: blue,
    yeni: blue,
    low: slate,
    dusuk: slate,
    medium: amber,
    orta: amber,
    high: orange,
    yuksek: orange,
    critical: rose,
    kritik: rose,
  };

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles[normalizeKey(value)] ?? styles[type] ?? slate}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
      {value}
    </span>
  );
};

export const ActionButton = ({ children, icon, variant = 'secondary', className = '', ...props }) => {
  const variants = {
    primary: 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md shadow-blue-400/20 hover:from-blue-700 hover:to-blue-800',
    secondary: 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white',
    danger: 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300 dark:hover:bg-rose-500/20',
    success: 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:hover:bg-emerald-500/20',
    warning: 'border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300 dark:hover:bg-amber-500/20',
  };

  return (
    <button type="button" className={`${baseButton} ${variants[variant]} ${className}`} {...props}>
      {icon}
      {children}
    </button>
  );
};

export const SearchInput = ({ value, onChange, placeholder = 'Ara...', id = 'search' }) => (
  <div className="relative w-full">
    <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-slate-400">
      <Icon name="search" />
    </span>
    <input
      id={id}
      type="search"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      aria-label={placeholder}
      placeholder={placeholder}
      className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-9 text-sm text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-transparent focus:ring-2 focus:ring-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        className="absolute inset-y-0 right-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        aria-label="Aramayı temizle"
      >
        <Icon name="x" className="h-3.5 w-3.5" />
      </button>
    )}
  </div>
);

export const FilterPanel = ({ values, search, results, onReset, children }) => {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const count = values.filter(value => value && value !== 'all').length;
  return (
    <section aria-label="Arama ve filtreler" className="filter-panel" data-open={expanded}>
      <button type="button" aria-controls={id} aria-expanded={expanded}
        onClick={() => setExpanded(current => !current)} className="filter-toggle">
        <Icon name="filter" /> {expanded ? 'Filtreleri gizle' : 'Filtreleri göster'}
        {count > 0 && <span>({count})</span>}
      </button>
      <div id={id}>{children}</div>
      {(count > 0 || search.trim()) && (
        <div className="filter-summary">
          <span role="status">{results != null ? results + ' sonuç' : 'Filtreler etkin'}</span>
          <button type="button" onClick={() => {
            onReset();
            document.getElementById(id)?.querySelector('input[type="search"]')?.focus();
          }}>
            <Icon name="x" /> Tümünü temizle
          </button>
        </div>
      )}
    </section>
  );
};

export const FilterSelect = ({ label, value, onChange, options, id }) => (
  <label className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-none">
    <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 dark:text-slate-500">{label}</span>
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="min-w-0 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 shadow-sm outline-none transition focus:border-transparent focus:ring-2 focus:ring-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </label>
);

export const EmptyState = ({ title = 'Kayıt yok', description }) => (
  <div className="flex flex-col items-center justify-center px-5 py-14 text-center text-slate-400 dark:text-slate-500">
    <Icon name="search" className="h-10 w-10 opacity-40" />
    <p className="mt-3 text-sm font-semibold text-slate-500 dark:text-slate-300">{title}</p>
    {description && <p className="mt-1 text-xs">{description}</p>}
  </div>
);

export const ApiFeedback = ({ loading = false, error = '', onRetry }) => {
  if (loading) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm font-medium text-sky-700 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300" role="status">
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-sky-200 border-t-sky-600" aria-hidden="true" />
        Veriler yükleniyor...
      </div>
    );
  }

  if (!error) return null;

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 sm:flex-row sm:items-center sm:justify-between dark:border-rose-500/20 dark:bg-rose-500/10 dark:text-rose-300" role="alert">
      <span>{error}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="font-semibold underline underline-offset-2">
          Tekrar dene
        </button>
      )}
    </div>
  );
};

export const DataTable = ({ columns, rows, emptyMessage = 'Kayıt bulunamadı.' }) => (
  <div className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <div className="overflow-x-auto">
      <table className="records w-full">
        <thead>
          <tr className="border-b border-slate-100 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-800/80">
            {columns.map((column) => (
              <th
                key={column.key}
                scope="col"
                className="px-5 py-3.5 text-left text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500"
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length}>
                <EmptyState title={emptyMessage} description="Arama veya filtre kriterlerini değiştirerek tekrar deneyin." />
              </td>
            </tr>
          ) : (
            rows.map((row) => (
              <tr key={row.id} className="transition-colors hover:bg-blue-50/40 dark:hover:bg-blue-500/10">
                {columns.map((column) => (
                  <td data-label={column.header} key={column.key} className="px-5 py-3.5 align-middle text-sm text-slate-600 dark:text-slate-300">
                    {column.render ? column.render(row) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  </div>
);

export const ConfirmModal = ({ title, description, error, confirmLabel = 'Onayla', onConfirm, onCancel, variant = 'danger' }) => (
  <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
    <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
      <div className={`mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full ${variant === 'danger' ? 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300' : 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300'}`}>
        <Icon name={variant === 'danger' ? 'trash' : 'shield'} />
      </div>
      <h2 className="text-center text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
      <p className="mt-2 text-center text-sm text-slate-500 dark:text-slate-400">{description}</p>
      <ApiFeedback error={error} />
      <div className="mt-6 flex gap-3">
        <ActionButton className="flex-1" onClick={onCancel}>Vazgeç</ActionButton>
        <ActionButton className="flex-1" variant={variant === 'danger' ? 'danger' : 'primary'} onClick={onConfirm}>
          {confirmLabel}
        </ActionButton>
      </div>
    </div>
  </div>
);

export const FormModal = ({ title, description, children, onClose, footer }) => (
  <div className="fixed inset-0 z-[130] flex items-center justify-center overflow-y-auto bg-black/50 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
    <div className="max-h-[94dvh] overflow-y-auto w-full max-w-2xl rounded-2xl bg-white shadow-2xl dark:bg-slate-900 dark:ring-1 dark:ring-slate-800">
      <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">{title}</h2>
          {description && <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">{description}</p>}
        </div>
        <button
          type="button"
          data-testid="modal-close"
          onClick={onClose}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800 dark:hover:text-white"
          aria-label="Kapat"
        >
          <Icon name="x" className="h-4 w-4" />
        </button>
      </div>
      <div className="max-h-[70vh] overflow-y-auto px-6 py-5">{children}</div>
      {footer && <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/70 px-6 py-4 sm:flex-row sm:justify-end dark:border-slate-800 dark:bg-slate-950/60">{footer}</div>}
    </div>
  </div>
);

export const Field = ({ label, children, error }) => (
  <label className="flex flex-col gap-1.5">
    <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>
    {children}
    {error && <span className="text-xs font-medium text-rose-500 dark:text-rose-300">{error}</span>}
  </label>
);

export const inputClass =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-transparent focus:ring-2 focus:ring-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500';
