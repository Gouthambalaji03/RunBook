import { Search, X } from 'lucide-react';

const SEVERITIES = [
  {
    value: '',
    label: 'All',
    activeClass: 'bg-slate-900 text-white border-slate-900',
    idleClass: 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50',
  },
  {
    value: 'P1',
    label: 'P1',
    activeClass: 'bg-red-600 text-white border-red-600',
    idleClass:
      'bg-white text-red-700 border-red-200 hover:bg-red-50',
  },
  {
    value: 'P2',
    label: 'P2',
    activeClass: 'bg-orange-500 text-white border-orange-500',
    idleClass:
      'bg-white text-orange-700 border-orange-200 hover:bg-orange-50',
  },
  {
    value: 'P3',
    label: 'P3',
    activeClass: 'bg-amber-500 text-white border-amber-500',
    idleClass:
      'bg-white text-amber-700 border-amber-200 hover:bg-amber-50',
  },
  {
    value: 'P4',
    label: 'P4',
    activeClass: 'bg-blue-600 text-white border-blue-600',
    idleClass:
      'bg-white text-blue-700 border-blue-200 hover:bg-blue-50',
  },
];

export default function TriageFilterBar({
  services,
  selectedService,
  onServiceChange,
  selectedSeverity,
  onSeverityChange,
  searchQuery,
  onSearchChange,
  onClearFilters,
}) {
  const hasActiveFilters = Boolean(
    selectedService || selectedSeverity || searchQuery.trim()
  );

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative">
            <label htmlFor="service-filter" className="sr-only">
              Filter by service
            </label>
            <select
              id="service-filter"
              value={selectedService}
              onChange={(e) => onServiceChange(e.target.value)}
              className="h-9 w-full sm:w-48 rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-800 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            >
              <option value="">All Services</option>
              {services.map((service) => (
                <option key={service} value={service}>
                  {service}
                </option>
              ))}
            </select>
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by severity"
          >
            {SEVERITIES.map((sev) => {
              const isActive = selectedSeverity === sev.value;
              return (
                <button
                  key={sev.label}
                  type="button"
                  onClick={() => onSeverityChange(sev.value)}
                  className={`h-9 rounded-lg border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                    isActive ? sev.activeClass : sev.idleClass
                  }`}
                >
                  {sev.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search title, error type, service..."
              aria-label="Search runbooks"
              className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
              <span>Clear Filters</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
