import { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { fetchRunbooks } from '../api/runbook.api';

function getTodayDateString() {
  return new Date().toISOString().slice(0, 10);
}

const EMPTY_FORM = {
  title: '',
  incidentDate: getTodayDateString(),
  rootCause: '',
  resolutionSummary: '',
  actionItemsText: '',
  runbookId: '',
};

export default function PostmortemFormModal({ isOpen, onClose, onSubmit, initial = null }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [runbooks, setRunbooks] = useState([]);
  const [loadingRunbooks, setLoadingRunbooks] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    setForm(
      initial
        ? {
            title: initial.title,
            incidentDate: (initial.incidentDate || '').slice(0, 10),
            rootCause: initial.rootCause,
            resolutionSummary: initial.resolutionSummary,
            actionItemsText: (initial.actionItems || []).join('\n'),
            runbookId: initial.runbookId?._id || '',
          }
        : { ...EMPTY_FORM, incidentDate: getTodayDateString() }
    );
    setErrorMessage('');
    setFieldErrors({});

    let active = true;
    setLoadingRunbooks(true);
    fetchRunbooks()
      .then((data) => {
        if (active) setRunbooks(data.runbooks || []);
      })
      .catch(() => {
        if (active) setRunbooks([]);
      })
      .finally(() => {
        if (active) setLoadingRunbooks(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen, initial]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');
    setFieldErrors({});

    const actionItems = form.actionItemsText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    try {
      await onSubmit({
        title: form.title,
        incidentDate: form.incidentDate,
        rootCause: form.rootCause,
        resolutionSummary: form.resolutionSummary,
        actionItems,
        runbookId: form.runbookId || null,
      });
      onClose();
    } catch (err) {
      const apiData = err.response?.data;
      setErrorMessage(apiData?.message || 'Could not save postmortem.');
      if (Array.isArray(apiData?.errors)) {
        const map = {};
        apiData.errors.forEach((item) => {
          map[item.field] = item.message;
        });
        setFieldErrors(map);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="postmortem-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="postmortem-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {initial ? 'Edit Postmortem' : 'Log Postmortem'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Capture root cause, resolution, and follow-up actions for an
              incident.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-y-auto px-6 py-5 space-y-4"
        >
          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="pm-title"
              className="block text-sm font-medium text-slate-700"
            >
              Title
            </label>
            <input
              id="pm-title"
              name="title"
              type="text"
              required
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Checkout Latency Spike During Peak Traffic"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pm-incidentDate"
                className="block text-sm font-medium text-slate-700"
              >
                Incident Date
              </label>
              <input
                id="pm-incidentDate"
                name="incidentDate"
                type="date"
                required
                value={form.incidentDate}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
              {fieldErrors.incidentDate && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.incidentDate}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="pm-runbookId"
                className="block text-sm font-medium text-slate-700"
              >
                Linked Runbook{' '}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <select
                id="pm-runbookId"
                name="runbookId"
                value={form.runbookId}
                onChange={handleChange}
                disabled={loadingRunbooks}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100 disabled:opacity-60"
              >
                <option value="">
                  {loadingRunbooks ? 'Loading runbooks...' : 'None (unlinked)'}
                </option>
                {runbooks.map((rb) => (
                  <option key={rb._id} value={rb._id}>
                    [{rb.severity}] {rb.service} — {rb.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="pm-rootCause"
              className="block text-sm font-medium text-slate-700"
            >
              Root Cause
            </label>
            <textarea
              id="pm-rootCause"
              name="rootCause"
              required
              rows={3}
              value={form.rootCause}
              onChange={handleChange}
              placeholder="Explain what triggered the incident and why existing safeguards didn't catch it."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
            {fieldErrors.rootCause && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.rootCause}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="pm-resolutionSummary"
              className="block text-sm font-medium text-slate-700"
            >
              Resolution Summary
            </label>
            <textarea
              id="pm-resolutionSummary"
              name="resolutionSummary"
              required
              rows={3}
              value={form.resolutionSummary}
              onChange={handleChange}
              placeholder="Describe how service was restored and what fixed the underlying problem."
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
            {fieldErrors.resolutionSummary && (
              <p className="mt-1 text-xs text-red-600">
                {fieldErrors.resolutionSummary}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="pm-actionItems"
              className="block text-sm font-medium text-slate-700"
            >
              Action Items{' '}
              <span className="font-normal text-slate-400">
                (one per line)
              </span>
            </label>
            <textarea
              id="pm-actionItems"
              name="actionItemsText"
              rows={3}
              value={form.actionItemsText}
              onChange={handleChange}
              placeholder={
                'Add alert for pool utilization > 75%\nSchedule failover test in staging'
              }
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{initial ? 'Save Changes' : 'Log Postmortem'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
