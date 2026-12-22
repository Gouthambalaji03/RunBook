import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import {
  ArrowLeft,
  Calendar,
  FileWarning,
  History,
  Loader2,
  Pencil,
  ShieldCheck,
  ShieldOff,
  Trash2,
} from 'lucide-react';
import {
  deleteRunbook,
  fetchRunbookById,
  toggleVerifyRunbook,
  updateRunbook,
} from '../api/runbook.api';
import { useAuth } from '../context/AuthContext';
import RunbookFormModal from '../components/RunbookFormModal';
import VersionHistoryDrawer from '../components/VersionHistoryDrawer';

const SEVERITY_BADGE_STYLES = {
  P1: 'bg-red-50 text-red-700 ring-red-200',
  P2: 'bg-orange-50 text-orange-700 ring-orange-200',
  P3: 'bg-amber-50 text-amber-700 ring-amber-200',
  P4: 'bg-blue-50 text-blue-700 ring-blue-200',
};

function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function RunbookDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  const [runbook, setRunbook] = useState(null);
  const [linkedPostmortems, setLinkedPostmortems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchRunbookById(id);
      setRunbook(data.runbook);
      setLinkedPostmortems(data.linkedPostmortems || []);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to load runbook details.'
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetail();
  }, [loadDetail]);

  const handleUpdate = async (payload) => {
    const updated = await updateRunbook(id, payload);
    setRunbook(updated);
    setActionError('');
  };

  const handleToggleVerify = async () => {
    setVerifying(true);
    setActionError('');
    try {
      const updated = await toggleVerifyRunbook(id);
      setRunbook(updated);
    } catch (err) {
      setActionError(
        err.response?.data?.message || 'Could not update verification status.'
      );
    } finally {
      setVerifying(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    setActionError('');
    try {
      await deleteRunbook(id);
      navigate('/', { replace: true });
    } catch (err) {
      setActionError(
        err.response?.data?.message || 'Could not delete runbook.'
      );
      setDeleting(false);
      setConfirmingDelete(false);
    }
  };

  if (loading) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="flex min-h-[16rem] items-center justify-center rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
            <span>Loading runbook...</span>
          </div>
        </div>
      </main>
    );
  }

  if (error || !runbook) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Dashboard
        </Link>
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
          {error || 'Runbook not found.'}
        </div>
      </main>
    );
  }

  const versionCount = runbook.previousVersions?.length || 0;
  const severityStyle =
    SEVERITY_BADGE_STYLES[runbook.severity] ||
    'bg-slate-100 text-slate-700 ring-slate-200';

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition-colors hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Dashboard
      </Link>

      <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${severityStyle}`}
              >
                {runbook.severity}
              </span>
              <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100">
                {runbook.service}
              </span>
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-600">
                {runbook.errorType}
              </span>
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-700">
                v{runbook.version}
              </span>
              {runbook.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Verified
                </span>
              )}
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {runbook.title}
            </h1>

            <p className="text-xs text-slate-500">
              Created by{' '}
              <span className="font-medium text-slate-700">
                {runbook.createdBy?.name || 'Team'}
              </span>{' '}
              · Last updated {formatDate(runbook.updatedAt)}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </button>

            <button
              type="button"
              onClick={() => setIsHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              <History className="h-3.5 w-3.5" />
              History ({versionCount})
            </button>

            {isAdmin && (
              <>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={handleToggleVerify}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-60 cursor-pointer ${
                    runbook.isVerified
                      ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      : 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                  }`}
                >
                  {verifying ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : runbook.isVerified ? (
                    <ShieldOff className="h-3.5 w-3.5" />
                  ) : (
                    <ShieldCheck className="h-3.5 w-3.5" />
                  )}
                  {runbook.isVerified ? 'Unverify' : 'Verify'}
                </button>

                {!confirmingDelete ? (
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1">
                    <span className="text-xs font-medium text-red-700">
                      Confirm?
                    </span>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={handleDelete}
                      className="rounded-md bg-red-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                    >
                      {deleting ? 'Deleting...' : 'Yes'}
                    </button>
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => setConfirmingDelete(false)}
                      className="rounded-md px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-white cursor-pointer"
                    >
                      No
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {actionError && (
          <div className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
            {actionError}
          </div>
        )}

        <article className="markdown-body mt-6">
          <ReactMarkdown>{runbook.content}</ReactMarkdown>
        </article>
      </div>

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileWarning className="h-5 w-5 text-slate-600" />
            <h2 className="text-lg font-semibold text-slate-900">
              Linked Postmortems ({linkedPostmortems.length})
            </h2>
          </div>

          <Link
            to="/postmortems"
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            View all postmortems →
          </Link>
        </div>

        {linkedPostmortems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center text-sm text-slate-500">
            No postmortems are linked to this runbook yet.
          </div>
        ) : (
          <div className="space-y-3">
            {linkedPostmortems.map((pm) => (
              <div
                key={pm._id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {pm.title}
                  </h3>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                    <Calendar className="h-3.5 w-3.5" />
                    {formatDate(pm.incidentDate)}
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  <span className="font-medium text-slate-800">
                    Root Cause:
                  </span>{' '}
                  {pm.rootCause}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Logged by {pm.createdBy?.name || 'Team'}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <RunbookFormModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={handleUpdate}
        initialData={runbook}
      />

      <VersionHistoryDrawer
        isOpen={isHistoryOpen}
        onClose={() => setIsHistoryOpen(false)}
        currentVersion={runbook.version}
        previousVersions={runbook.previousVersions}
      />
    </main>
  );
}
