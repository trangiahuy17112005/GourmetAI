import { Link } from 'react-router-dom';
import { Check, CheckCircle2, Loader2, ShoppingBasket } from 'lucide-react';
import { SectionHeader } from './DashboardUi';
import { FOCUS_RING, PANEL } from './dashboardUtils';

const PREVIEW_LIMIT = 4;

const ShoppingPreview = ({
    items,
    total,
    checked,
    pending,
    progress,
    togglingIds,
    onToggle
}) => (
    <section
        className={`${PANEL} order-5 xl:order-none`}
        aria-labelledby="shopping-preview-heading"
    >
        <SectionHeader
            headingId="shopping-preview-heading"
            icon={ShoppingBasket}
            accent="sky"
            title="Shopping list"
            subtitle={
                total > 0
                    ? `${pending} item${pending === 1 ? '' : 's'} left to buy`
                    : 'Plan meals to build your list'
            }
            to="/shopping-list"
            linkLabel="Open list"
        />

        {total > 0 ? (
            <>
                <div className="rounded-2xl border border-orange-50 bg-[#FFFBF5]/70 p-3">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                        <span>
                            {checked} of {total} purchased
                        </span>
                        <span className="text-sky-700">{progress}%</span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white ring-1 ring-orange-100">
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-sky-500 transition-all duration-500"
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>

                <ul className="mt-2.5 space-y-1">
                    {items.slice(0, PREVIEW_LIMIT).map((item) => {
                        const busy = togglingIds.includes(item.id);
                        const quantityText =
                            item.quantity != null && item.quantity !== ''
                                ? `${item.quantity}${item.unit ? ` ${item.unit}` : ''}`
                                : '';

                        return (
                            <li key={item.id}>
                                <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={Boolean(item.is_checked)}
                                    disabled={busy}
                                    onClick={() => onToggle(item)}
                                    className={`flex w-full items-center gap-2.5 rounded-xl px-2 py-2 text-left transition hover:bg-orange-50/60 disabled:cursor-wait disabled:opacity-60 sm:gap-3 sm:px-2.5 ${FOCUS_RING}`}
                                >
                                    <span
                                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                                            item.is_checked
                                                ? 'border-emerald-500 bg-emerald-500 text-white'
                                                : 'border-orange-200 bg-white text-transparent'
                                        }`}
                                    >
                                        {busy ? (
                                            <Loader2
                                                className="h-3 w-3 animate-spin text-orange-500"
                                                aria-hidden="true"
                                            />
                                        ) : (
                                            <Check className="h-3 w-3" aria-hidden="true" />
                                        )}
                                    </span>
                                    <span
                                        className={`min-w-0 flex-1 truncate text-sm ${
                                            item.is_checked
                                                ? 'text-slate-400 line-through'
                                                : 'font-medium text-slate-700'
                                        }`}
                                    >
                                        {item.ingredient_name}
                                    </span>
                                    {quantityText && (
                                        <span className="shrink-0 text-xs text-slate-400">
                                            {quantityText}
                                        </span>
                                    )}
                                </button>
                            </li>
                        );
                    })}
                </ul>

                {pending === 0 ? (
                    <p className="mt-3 flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                        All items purchased — nice work!
                    </p>
                ) : total > PREVIEW_LIMIT ? (
                    <Link
                        to="/shopping-list"
                        className={`mt-2 flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-orange-700 transition hover:bg-orange-50 ${FOCUS_RING}`}
                    >
                        View all {total} items
                    </Link>
                ) : null}
            </>
        ) : (
            <div className="rounded-2xl border border-dashed border-orange-200 bg-[#FFFBF5]/70 p-4 text-center">
                <p className="text-xs leading-relaxed text-slate-500">
                    Nothing on your shopping list yet. Generate one from your meal plan or add items
                    manually.
                </p>
                <Link
                    to="/shopping-list"
                    className={`mt-3 inline-flex items-center gap-1.5 rounded text-xs font-semibold text-orange-700 transition hover:text-orange-800 ${FOCUS_RING}`}
                >
                    Open shopping list
                </Link>
            </div>
        )}
    </section>
);

export default ShoppingPreview;
