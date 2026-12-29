import { Link } from 'react-router-dom';
import { CalendarDays, CheckCircle2, PackageOpen } from 'lucide-react';
import { SectionHeader } from './DashboardUi';
import { FOCUS_RING, PANEL, getDaysUntil } from './dashboardUtils';

const EXPIRY_PREVIEW_LIMIT = 4;

const PantryWatch = ({ stats, expiringItems }) => {
    const hasItems = stats.totalItems > 0;
    const extraExpiring = Math.max(0, expiringItems.length - EXPIRY_PREVIEW_LIMIT);

    return (
        <section
            className={`${PANEL} order-3 xl:order-none`}
            aria-labelledby="pantry-watch-heading"
        >
            <SectionHeader
                headingId="pantry-watch-heading"
                icon={PackageOpen}
                accent="emerald"
                title="Pantry watch"
                subtitle="Expiry & stock alerts"
                to="/pantry"
                linkLabel="Open pantry"
            />

            <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <div className="rounded-2xl border border-amber-100 bg-amber-50/70 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                        Expiring soon
                    </p>
                    <p className="mt-1 text-2xl font-extrabold leading-none text-amber-900">
                        {stats.expiringSoon}
                    </p>
                    <p className="mt-1 text-[11px] text-amber-700/80">within 7 days</p>
                </div>
                <div className="rounded-2xl border border-orange-100 bg-orange-50/70 p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-700">
                        Running low
                    </p>
                    <p className="mt-1 text-2xl font-extrabold leading-none text-orange-900">
                        {stats.runningLow}
                    </p>
                    <p className="mt-1 text-[11px] text-orange-700/80">need restocking</p>
                </div>
            </div>

            {expiringItems.length > 0 ? (
                <>
                    <ul className="mt-3.5 space-y-2">
                        {expiringItems.slice(0, EXPIRY_PREVIEW_LIMIT).map((item) => {
                            const daysLeft = getDaysUntil(item.expiry_date);
                            const urgent = daysLeft != null && daysLeft <= 1;
                            const expiryLabel =
                                daysLeft == null
                                    ? 'Soon'
                                    : daysLeft <= 0
                                      ? 'Today'
                                      : daysLeft === 1
                                        ? 'Tomorrow'
                                        : `in ${daysLeft} days`;
                            const quantityText =
                                item.quantity != null
                                    ? `${item.quantity}${item.unit ? ` ${item.unit}` : ''}`
                                    : '';
                            const subtitle =
                                [quantityText, item.category].filter(Boolean).join(' · ') ||
                                'In your pantry';

                            return (
                                <li
                                    key={item.id}
                                    className="flex items-center gap-2.5 rounded-2xl border border-orange-50 bg-[#FFFBF5]/70 p-2.5 sm:gap-3 sm:p-3"
                                >
                                    <span
                                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                                            urgent
                                                ? 'bg-rose-100 text-rose-600'
                                                : 'bg-amber-100 text-amber-700'
                                        }`}
                                    >
                                        <CalendarDays className="h-4 w-4" aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-semibold text-slate-900">
                                            {item.name}
                                        </p>
                                        <p className="truncate text-xs text-slate-500">
                                            {subtitle}
                                        </p>
                                    </div>
                                    <span
                                        className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ring-1 sm:px-2.5 sm:text-[11px] ${
                                            urgent
                                                ? 'bg-rose-50 text-rose-600 ring-rose-100'
                                                : 'bg-amber-50 text-amber-700 ring-amber-100'
                                        }`}
                                    >
                                        {expiryLabel}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>

                    {extraExpiring > 0 && (
                        <Link
                            to="/pantry"
                            className={`mt-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-orange-700 transition hover:text-orange-800 ${FOCUS_RING}`}
                        >
                            +{extraExpiring} more expiring soon
                        </Link>
                    )}
                </>
            ) : hasItems ? (
                <div className="mt-3.5 flex items-start gap-2.5 rounded-2xl border border-emerald-100 bg-emerald-50/70 p-3">
                    <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600"
                        aria-hidden="true"
                    />
                    <p className="text-xs font-medium leading-relaxed text-emerald-800">
                        Nothing is expiring in the next 7 days. Your pantry is in good shape.
                    </p>
                </div>
            ) : (
                <div className="mt-3.5 rounded-2xl border border-dashed border-orange-200 bg-[#FFFBF5]/70 p-4 text-center">
                    <p className="text-xs leading-relaxed text-slate-500">
                        Your pantry is empty. Add ingredients to get expiry reminders and smarter
                        recipe suggestions.
                    </p>
                    <Link
                        to="/pantry"
                        className={`mt-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-orange-700 transition hover:text-orange-800 ${FOCUS_RING}`}
                    >
                        Add ingredients
                    </Link>
                </div>
            )}
        </section>
    );
};

export default PantryWatch;
