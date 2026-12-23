import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  FileWarning,
  Link2,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  createPostmortem,
  deletePostmortem,
  fetchPostmortems,
  updatePostmortem,
} from '../api/postmortem.api';
import { useAuth } from '../context/AuthContext';
import PostmortemFormModal from '../components/PostmortemFormModal';

const SEVERITY_DOT_STYLES = {
  P1: 'bg-red-500',
  P2: 'bg-orange-500',
  P3: 'bg-amber-500',
  P4: 'bg-blue-500',
};

function formatDate(dateString) {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function PostmortemsPage() {
  const [postmortems, setPostmortems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const { user, isAdmin } = useAuth();

  const loadPostmortems = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchPostmortems();
      setPostmortems(data || []);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          'Failed to load postmortems. Please retry.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPostmortems();
  }, [loadPostmortems]);

  const openCreate = () => {
    setEditing(null);
    setIsModalOpen(true);
  };

  const openEdit = (pm) => {
    setEditing(pm);
    setIsModalOpen(true);
  };

  const handleSubmit = async (payload) => {
    if (editing) await updatePostmortem(editing._id, payload);
    else await createPostmortem(payload);
    await loadPostmortems();
  };

  const handleDelete = async (pm) => {
    setDeletingId(pm._id);
    setError('');
    try {
      await deletePostmortem(pm._id);
      setPostmortems((prev) => prev.filter((p) => p._id !== pm._id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete postmortem.');
    } finally {
      setDeletingId(null);
      setConfirmingDeleteId(null);
    }
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Postmortems
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Blameless incident reviews linked directly to the runbooks that
            resolved them.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-xs transition-colors hover:bg-slate-800 cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          <span>Log Postmortem</span>
        </button>
      </div>

      {error && (
        <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => setError('')}
            aria-label="Dismiss error"
            className="rounded-md p-1 text-red-500 transition-colors hover:bg-red-100 hover:text-red-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[16rem] items-center justify-center rounded-xl border border-slate-200 bg-white">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-slate-700" />
            <span>Loading postmortems...</span>
          </div>
        </div>
      ) : postmortems.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
            <FileWarning className="h-6 w-6" />
          </div>
          <h2 className="mt-4 text-base font-semibold text-slate-900">
            No postmortems logged yet
          </h2>
          <p className="mt-1 max-w-sm text-sm text-slate-500">
            Record incident root causes and follow-up actions so the team learns
            from every outage.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Log Postmortem</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {postmortems.map((pm) => {
            const linked = pm.runbookId;
            const canModify = isAdmin || pm.createdBy?._id === user?.id;
            return (
              <article
                key={pm._id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-lg font-semibold text-slate-900">
                      {pm.title}
                    </h2>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {formatDate(pm.incidentDate)}
                      </span>
                      <span>Logged by {pm.createdBy?.name || 'Team'}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                  {canModify && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEdit(pm)}
                        aria-label="Edit postmortem"
                        className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {confirmingDeleteId !== pm._id ? (
                        <button
                          type="button"
                          onClick={() => setConfirmingDeleteId(pm._id)}
                          aria-label="Delete postmortem"
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1">
                          <span className="text-xs font-medium text-red-700">
                            Confirm?
                          </span>
                          <button
                            type="button"
                            disabled={deletingId === pm._id}
                            onClick={() => handleDelete(pm)}
                            className="rounded-md bg-red-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                          >
                            {deletingId === pm._id ? 'Deleting...' : 'Yes'}
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === pm._id}
                            onClick={() => setConfirmingDeleteId(null)}
                            className="rounded-md px-2 py-0.5 text-xs font-medium text-slate-600 hover:bg-white cursor-pointer"
                          >
                            No
                          </button>
                        </div>
                      )}
                    </>
                  )}
                  {linked && (
                    <Link
                      to={`/runbooks/${linked._id}`}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100"
                    >
                      <Link2 className="h-3.5 w-3.5" />
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          SEVERITY_DOT_STYLES[linked.severity] || 'bg-slate-400'
                        }`}
                      />
                      <span className="font-mono">{linked.service}</span>
                      <span className="hidden sm:inline max-w-[14rem] truncate">
                        · {linked.title}
                      </span>
                    </Link>
                  )}
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Root Cause
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {pm.rootCause}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Resolution Summary
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {pm.resolutionSummary}
                    </p>
                  </div>
                </div>

                {pm.actionItems?.length > 0 && (
                  <div className="mt-5 rounded-xl bg-slate-50 p-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Action Items
                    </h3>
                    <ul className="mt-2 space-y-1.5">
                      {pm.actionItems.map((item, idx) => (
                        <li
                          key={`${pm._id}-action-${idx}`}
                          className="flex items-start gap-2 text-sm text-slate-700"
                        >
                          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      <PostmortemFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={handleSubmit}
        initial={editing}
      />
    </main>
  );
}
