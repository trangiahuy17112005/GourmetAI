import { Link } from 'react-router-dom';
import { CalendarDays, ChefHat } from 'lucide-react';
import { FOCUS_RING } from './dashboardUtils';

const DashboardHeader = ({ greeting, firstName, formattedDate, summaryText }) => (
    <header className="relative overflow-hidden rounded-3xl border border-orange-100 bg-white p-5 shadow-sm shadow-orange-900/5 sm:p-7 lg:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            <div className="absolute -right-16 -top-24 h-64 w-64 rounded-full bg-orange-200/50 blur-3xl" />
            <div className="absolute -bottom-28 left-1/3 h-56 w-56 rounded-full bg-amber-100/80 blur-3xl" />
            <div
                className="absolute inset-0 opacity-40"
                style={{
                    backgroundImage: 'radial-gradient(rgb(251 146 60 / 0.28) 1px, transparent 1px)',
                    backgroundSize: '22px 22px',
                    maskImage: 'linear-gradient(to right, black, transparent 70%)',
                    WebkitMaskImage: 'linear-gradient(to right, black, transparent 70%)'
                }}
            />
        </div>

        <div className="relative flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
            <div className="min-w-0 max-w-2xl">
                <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/85 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wide text-orange-700 shadow-sm sm:px-3.5 sm:text-xs">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {formattedDate}
                </p>
                <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight text-slate-900 sm:text-3xl lg:text-4xl">
                    {greeting},{' '}
                    <span className="bg-gradient-to-r from-orange-700 via-orange-600 to-amber-600 bg-clip-text text-transparent">
                        {firstName}
                    </span>
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 sm:text-base">
                    {summaryText}
                </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-3">
                <Link
                    to="/generate"
                    className={`inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-orange-700/20 transition hover:bg-orange-800 active:scale-[0.98] sm:flex-none sm:px-5 ${FOCUS_RING}`}
                >
                    <ChefHat className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Generate recipe
                </Link>
            </div>
        </div>
    </header>
);

export default DashboardHeader;
