import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, PackageOpen, ShoppingBasket } from 'lucide-react';
import { ACCENTS, FOCUS_RING } from './dashboardUtils';

const StatCard = ({ to, icon, accent, label, value, detail, progress, progressClass }) => {
    const Icon = icon;

    return (
        <Link
            to={to}
            className={`group flex h-full flex-col rounded-3xl border border-orange-100 bg-white p-5 shadow-sm shadow-orange-900/5 transition duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-500/10 ${FOCUS_RING}`}
        >
            <div className="flex items-start justify-between gap-3">
                <span
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ${ACCENTS[accent]}`}
                >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
            </div>
            <p className="mt-4 text-3xl font-extrabold leading-none tracking-tight text-slate-900">
                {value}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-slate-700">{label}</p>
            <div className="mt-2 flex-1 text-xs leading-relaxed text-slate-500">{detail}</div>
            {typeof progress === 'number' && (
                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                        className={`h-full rounded-full transition-all duration-500 ${progressClass || 'bg-orange-500'}`}
                        style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                    />
                </div>
            )}
        </Link>
    );
};

const StatCards = ({ recipeStats, pantryStats, mealStats, shopping }) => {
    const hasRecipes = recipeStats.totalRecipes > 0;
    const hasPantry = pantryStats.totalItems > 0;
    const avgCookTime = Math.round(recipeStats.avgCookTime || 0);

    return (
        <section
            aria-label="Kitchen summary"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
            <StatCard
                to="/recipes"
                icon={BookOpen}
                accent="orange"
                label="Recipes saved"
                value={recipeStats.totalRecipes}
                detail={
                    hasRecipes
                        ? `${recipeStats.cuisineTypes} cuisine${recipeStats.cuisineTypes === 1 ? '' : 's'}${avgCookTime > 0 ? ` · avg ${avgCookTime} min cook` : ''}`
                        : 'Generate your first recipe with AI'
                }
            />

            <StatCard
                to="/pantry"
                icon={PackageOpen}
                accent="emerald"
                label="Pantry items"
                value={pantryStats.totalItems}
                detail={
                    hasPantry ? (
                        <span className="flex flex-wrap items-center gap-1.5">
                            <span>
                                {pantryStats.totalCategories} categor
                                {pantryStats.totalCategories === 1 ? 'y' : 'ies'}
                            </span>
                            {pantryStats.runningLow > 0 && (
                                <span className="rounded-full bg-orange-50 px-2 py-0.5 font-semibold text-orange-700">
                                    {pantryStats.runningLow} low
                                </span>
                            )}
                            {pantryStats.expiringSoon > 0 && (
                                <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-700">
                                    {pantryStats.expiringSoon} expiring
                                </span>
                            )}
                        </span>
                    ) : (
                        'Add ingredients to track stock & expiry'
                    )
                }
            />

            <StatCard
                to="/meal-plan"
                icon={CalendarCheck}
                accent="amber"
                label="Meals this week"
                value={mealStats.thisWeek}
                detail={
                    mealStats.totalPlanned > 0
                        ? `${mealStats.totalPlanned} meal${mealStats.totalPlanned === 1 ? '' : 's'} planned in total`
                        : 'Plan breakfast, lunch & dinner'
                }
            />

            <StatCard
                to="/shopping-list"
                icon={ShoppingBasket}
                accent="sky"
                label="To buy"
                value={shopping.pending}
                detail={
                    shopping.total > 0
                        ? `${shopping.checked} of ${shopping.total} items purchased`
                        : 'Your shopping list is empty'
                }
                progress={shopping.total > 0 ? shopping.progress : undefined}
                progressClass="bg-sky-500"
            />
        </section>
    );
};

export default StatCards;
