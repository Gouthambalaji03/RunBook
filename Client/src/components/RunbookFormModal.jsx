import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { Loader2, X, Info } from 'lucide-react';

const EMPTY_FORM = {
  title: '',
  service: '',
  severity: 'P2',
  errorType: '',
  content: '',
};

export default function RunbookFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialData = null,
}) {
  const isEditing = Boolean(initialData);
  const [form, setForm] = useState(EMPTY_FORM);
  const [activeTab, setActiveTab] = useState('write');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;

    if (initialData) {
      setForm({
        title: initialData.title || '',
        service: initialData.service || '',
        severity: initialData.severity || 'P2',
        errorType: initialData.errorType || '',
        content: initialData.content || '',
      });
    } else {
      setForm(EMPTY_FORM);
    }

    setActiveTab('write');
    setErrorMessage('');
    setFieldErrors({});
  }, [isOpen, initialData]);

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

    try {
      await onSubmit({
        ...form,
        service: form.service.trim().toLowerCase(),
      });
      onClose();
    } catch (err) {
      const apiData = err.response?.data;
      setErrorMessage(apiData?.message || 'Could not save runbook.');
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

  const contentChanged =
    isEditing && form.content !== (initialData?.content || '');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="runbook-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2
              id="runbook-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {isEditing ? 'Edit Runbook' : 'New Runbook'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isEditing
                ? initialData.isVerified
                  ? `Currently on v${initialData.version} (Verified). Saving content changes creates a snapshot and clears verification.`
                  : `Currently on v${initialData.version}. Saving content changes creates a snapshot.`
                : 'Document step-by-step incident diagnosis and mitigation in Markdown.'}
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

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-y-auto px-6 py-5 space-y-4">
          {errorMessage && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
              {errorMessage}
            </div>
          )}

          <div>
            <label
              htmlFor="rb-title"
              className="block text-sm font-medium text-slate-700"
            >
              Title
            </label>
            <input
              id="rb-title"
              name="title"
              type="text"
              required
              value={form.title}
              onChange={handleChange}
              placeholder="e.g. Payments API Checkout Timeout & DB Pool Exhaustion"
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
            {fieldErrors.title && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="rb-service"
                className="block text-sm font-medium text-slate-700"
              >
                Service
              </label>
              <input
                id="rb-service"
                name="service"
                type="text"
                required
                value={form.service}
                onChange={handleChange}
                placeholder="payments-api"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
              {fieldErrors.service && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.service}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rb-severity"
                className="block text-sm font-medium text-slate-700"
              >
                Severity
              </label>
              <select
                id="rb-severity"
                name="severity"
                value={form.severity}
                onChange={handleChange}
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              >
                <option value="P1">P1 — Critical</option>
                <option value="P2">P2 — High</option>
                <option value="P3">P3 — Medium</option>
                <option value="P4">P4 — Low</option>
              </select>
              {fieldErrors.severity && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.severity}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="rb-errorType"
                className="block text-sm font-medium text-slate-700"
              >
                Error Type
              </label>
              <input
                id="rb-errorType"
                name="errorType"
                type="text"
                required
                value={form.errorType}
                onChange={handleChange}
                placeholder="DBPoolExhausted"
                className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
              {fieldErrors.errorType && (
                <p className="mt-1 text-xs text-red-600">
                  {fieldErrors.errorType}
                </p>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label
                htmlFor="rb-content"
                className="block text-sm font-medium text-slate-700"
              >
                Content (Markdown)
              </label>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setActiveTab('write')}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    activeTab === 'write'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Write
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('preview')}
                  className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                    activeTab === 'preview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Preview
                </button>
              </div>
            </div>

            {activeTab === 'write' ? (
              <textarea
                id="rb-content"
                name="content"
                required
                rows={10}
                value={form.content}
                onChange={handleChange}
                placeholder={'## Symptoms\n- ...\n\n## Mitigation\n1. ...'}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 font-mono text-sm leading-relaxed text-slate-900 outline-none transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-100"
              />
            ) : (
              <div className="markdown-body mt-1.5 min-h-[15rem] max-h-72 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50 p-4">
                {form.content.trim() ? (
                  <ReactMarkdown>{form.content}</ReactMarkdown>
                ) : (
                  <p className="text-sm text-slate-400">
                    Nothing to preview yet.
                  </p>
                )}
              </div>
            )}

            {fieldErrors.content && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.content}</p>
            )}

            {contentChanged && (
              <p className={`mt-2 inline-flex items-start gap-1.5 text-xs ${initialData.isVerified ? 'text-amber-700' : 'text-indigo-700'}`}>
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  Saving will archive v{initialData.version} in version history
                  and bump this runbook to v{initialData.version + 1}
                  {initialData.isVerified
                    ? '. Because the Markdown content changed, its Verified badge will be cleared until an admin re-verifies it.'
                    : '.'}
                </span>
              </p>
            )}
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
              <span>{isEditing ? 'Save Changes' : 'Create Runbook'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
