import { Link } from 'react-router-dom';
import { Clock, ShieldCheck } from 'lucide-react';

const SEVERITY_BADGE_STYLES = {
  P1: 'bg-red-50 text-red-700 ring-red-200',
  P2: 'bg-orange-50 text-orange-700 ring-orange-200',
  P3: 'bg-amber-50 text-amber-700 ring-amber-200',
  P4: 'bg-blue-50 text-blue-700 ring-blue-200',
};

const SEVERITY_DOT_STYLES = {
  P1: 'bg-red-500',
  P2: 'bg-orange-500',
  P3: 'bg-amber-500',
  P4: 'bg-blue-500',
};

function formatRelativeDate(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);

  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function RunbookCard({ runbook }) {
  const badgeStyle =
    SEVERITY_BADGE_STYLES[runbook.severity] ||
    'bg-slate-100 text-slate-700 ring-slate-200';
  const dotStyle = SEVERITY_DOT_STYLES[runbook.severity] || 'bg-slate-500';

  return (
    <Link
      to={`/runbooks/${runbook._id}`}
      className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-slate-300 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-indigo-500"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${badgeStyle}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${dotStyle}`} />
              {runbook.severity}
            </span>
            <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-600">
              v{runbook.version}
            </span>
          </div>

          {runbook.isVerified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200">
              <ShieldCheck className="h-3.5 w-3.5" />
              Verified
            </span>
          )}
        </div>

        <h3 className="mt-3.5 text-base font-semibold leading-snug text-slate-900 group-hover:text-indigo-700 transition-colors">
          {runbook.title}
        </h3>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-xs font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100">
            {runbook.service}
          </span>
          <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs text-slate-600">
            {runbook.errorType}
          </span>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
        <span>{runbook.createdBy?.name || 'Team'}</span>
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3.5 w-3.5" />
          {formatRelativeDate(runbook.updatedAt)}
        </span>
      </div>
    </Link>
  );
}
