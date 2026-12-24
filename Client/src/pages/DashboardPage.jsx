import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookOpen, Loader2, Plus } from 'lucide-react';
import { createRunbook, fetchRunbooks } from '../api/runbook.api';
import TriageFilterBar from '../components/TriageFilterBar';
import RunbookCard from '../components/RunbookCard';
import RunbookFormModal from '../components/RunbookFormModal';

export default function DashboardPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedService = searchParams.get('service') || '';
  const selectedSeverity = searchParams.get('severity') || '';
  const debouncedQuery = (searchParams.get('q') || '').trim();

  const [runbooks, setRunbooks] = useState([]);
  const [services, setServices] = useState([]);
  const [searchInput, setSearchInput] = useState(searchParams.get('q') || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);

  const updateFilterParams = useCallback(
    (updates) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([key, value]) => {
        if (value) next.set(key, value);
        else next.delete(key);
      });
      if (next.toString() !== searchParams.toString()) {
        setSearchParams(next, { replace: true });
      }
    },
    [searchParams, setSearchParams]
  );

  useEffect(() => {
    setSearchInput(debouncedQuery);
  }, [debouncedQuery]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedQuery) return undefined;

    const timer = setTimeout(() => {
      updateFilterParams({ q: trimmed });
    }, 300);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedQuery, updateFilterParams]);

  const setSelectedService = (value) => updateFilterParams({ service: value });
  const setSelectedSeverity = (value) =>
    updateFilterParams({ severity: value });

  const loadRunbooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRunbooks({
        service: selectedService,
        severity: selectedSeverity,
        q: debouncedQuery,
      });
      setRunbooks(data.runbooks || []);
      setServices(data.services || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load runbooks. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  }, [selectedService, selectedSeverity, debouncedQuery]);

  useEffect(() => {
    loadRunbooks();
  }, [loadRunbooks]);

  const handleClearFilters = () => {
    setSearchInput('');
    setSearchParams({}, { replace: true });
  };

  const handleCreateRunbook = async (payload) => {
    await createRunbook(payload);
    await loadRunbooks();
  };

  const hasFilters = Boolean(
    selectedService || selectedSeverity || debouncedQuery
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Quick Triage Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Verified runbooks appear first. Filter by service, severity, or
            error signature.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>New Runbook</span>
        </button>
      </div>

      <TriageFilterBar
        services={services}
        selectedService={selectedService}
        onServiceChange={setSelectedService}
        selectedSeverity={selectedSeverity}
        onSeverityChange={setSelectedSeverity}
        searchQuery={searchInput}
        onSearchChange={setSearchInput}
        onClearFilters={handleClearFilters}
      />

      <div className="mt-6">
        {error && (
          <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex min-h-[16rem] items-center justify-center rounded-xl border border-slate-200 bg-white">
            <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
              <span>Loading runbooks...</span>
            </div>
          </div>
        ) : runbooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <BookOpen className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-slate-900">
              {hasFilters ? 'No matching runbooks' : 'No runbooks yet'}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-slate-500">
              {hasFilters
                ? 'Try adjusting your service, severity, or search filters.'
                : 'Create your first Markdown runbook so on-call engineers can triage incidents fast.'}
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={handleClearFilters}
                className="mt-5 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
              >
                Clear Filters
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>New Runbook</span>
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="mb-3 flex items-center justify-between text-xs font-medium text-slate-500">
              <span>
                Showing {runbooks.length}{' '}
                {runbooks.length === 1 ? 'runbook' : 'runbooks'}
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {runbooks.map((runbook) => (
                <RunbookCard key={runbook._id} runbook={runbook} />
              ))}
            </div>
          </>
        )}
      </div>

      <RunbookFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleCreateRunbook}
      />
    </main>
  );
}
