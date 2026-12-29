import { Link } from 'react-router-dom';
import { ACCENTS, FOCUS_RING } from './dashboardUtils';

export const SectionHeader = ({
    headingId,
    icon,
    accent = 'orange',
    title,
    subtitle,
    to,
    linkLabel = 'View all',
    children
}) => {
    const Icon = icon;

    return (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ring-1 ${ACCENTS[accent]}`}
                >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                    <h2 id={headingId} className="text-base font-bold text-slate-900 sm:text-lg">
                        {title}
                    </h2>
                    {subtitle && <p className="text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
                </div>
            </div>
            {children}
            {to && (
                <Link
                    to={to}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-orange-700 transition hover:bg-orange-50 hover:text-orange-800 sm:text-sm ${FOCUS_RING}`}
                >
                    {linkLabel}
                </Link>
            )}
        </div>
    );
};

export const EmptyState = ({ icon, title, description, to, actionLabel }) => {
    const Icon = icon;

    return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-orange-200 bg-[#FFFBF5]/70 px-4 py-8 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
                <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <p className="mt-3 text-sm font-bold text-slate-900">{title}</p>
            <p className="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">{description}</p>
            {to && (
                <Link
                    to={to}
                    className={`mt-4 inline-flex items-center gap-1.5 rounded-xl bg-orange-700 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-orange-700/20 transition hover:bg-orange-800 active:scale-[0.98] ${FOCUS_RING}`}
                >
                    {actionLabel}
                </Link>
            )}
        </div>
    );
};
