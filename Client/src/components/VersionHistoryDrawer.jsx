import { useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ChevronDown, ChevronRight, History, X } from 'lucide-react';

function formatTimestamp(dateString) {
  if (!dateString) return 'Unknown date';
  return new Date(dateString).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function VersionHistoryDrawer({
  isOpen,
  onClose,
  currentVersion,
  previousVersions = [],
}) {
  const [expandedVersion, setExpandedVersion] = useState(null);

  const sortedVersions = [...previousVersions].sort(
    (a, b) => b.version - a.version
  );

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (isOpen && sortedVersions.length > 0) {
      setExpandedVersion(sortedVersions[0].version);
    } else if (!isOpen) {
      setExpandedVersion(null);
    }
  }, [isOpen, previousVersions.length]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="history-drawer-title"
    >
      <div className="flex h-full w-full max-w-lg flex-col border-l border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <History className="h-5 w-5 text-slate-700" />
            <div>
              <h2
                id="history-drawer-title"
                className="text-base font-semibold text-slate-900"
              >
                Version History
              </h2>
              <p className="text-xs text-slate-500">
                Current version: <span className="font-mono font-medium">v{currentVersion}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
          <div className="rounded-lg border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-sm text-indigo-900">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold">
                v{currentVersion}
              </span>
              <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700">
                Active
              </span>
            </div>
            <p className="mt-1 text-xs text-indigo-700">
              Currently displayed on the runbook detail page.
            </p>
          </div>

          {sortedVersions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
              <p className="text-sm font-medium text-slate-700">
                No previous versions yet
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Editing the Markdown content will automatically archive the
                prior version here.
              </p>
            </div>
          ) : (
            sortedVersions.map((entry) => {
              const isExpanded = expandedVersion === entry.version;
              return (
                <div
                  key={entry.version}
                  className="overflow-hidden rounded-xl border border-slate-200 bg-white"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedVersion(isExpanded ? null : entry.version)
                    }
                    className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                          v{entry.version}
                        </span>
                        <span className="text-sm font-medium text-slate-800">
                          {entry.updatedBy?.name || 'Unknown editor'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500">
                        Snapshot saved {formatTimestamp(entry.updatedAt)}
                      </p>
                    </div>
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 shrink-0 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="border-t border-slate-100 bg-slate-50 px-4 py-3.5">
                      <div className="markdown-body text-sm">
                        <ReactMarkdown>{entry.content}</ReactMarkdown>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
