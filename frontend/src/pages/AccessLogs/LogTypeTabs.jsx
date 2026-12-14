const LogTypeTabs = ({ activeTab, onChange }) => (
  <div className="inline-flex max-w-full overflow-x-auto rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
    {[
      ['access', 'Geçiş Kayıtları'],
      ['activity', 'Sistem İşlem Kayıtları'],
    ].map(([value, label]) => (
      <button
        key={value}
        type="button"
        onClick={() => onChange(value)}
        className={`whitespace-nowrap rounded-md px-3 py-2 text-sm font-semibold transition-colors ${
          activeTab === value
            ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-300'
            : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
        }`}
      >
        {label}
      </button>
    ))}
  </div>
);

export default LogTypeTabs;
