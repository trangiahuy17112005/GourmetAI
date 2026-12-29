import { Link } from 'react-router-dom';
import { format, isToday, isTomorrow } from 'date-fns';
import { CalendarCheck, ChevronRight, Clock, Flame } from 'lucide-react';
import { SectionHeader, EmptyState } from './DashboardUi';
import {
    FOCUS_RING,
    PANEL,
    getMealMeta,
    parseDateOnly,
    toNumber
} from './dashboardUtils';

const UpcomingMeals = ({ meals }) => (
    <section
        className={`${PANEL} order-4 xl:order-none`}
        aria-labelledby="upcoming-meals-heading"
    >
        <SectionHeader
            headingId="upcoming-meals-heading"
            icon={CalendarCheck}
            accent="amber"
            title="Upcoming meals"
            subtitle="The next meals on your plan"
            to="/meal-plan"
            linkLabel="Open meal planner"
        />

        {meals.length > 0 ? (
            <ul className="space-y-2.5">
                {meals.map((meal) => {
                    const date = parseDateOnly(meal.meal_date);
                    const meta = getMealMeta(meal.meal_type);
                    const TypeIcon = meta.icon;
                    const today = date ? isToday(date) : false;
                    const tomorrow = date ? isTomorrow(date) : false;
                    const totalTime = toNumber(meal.prep_time) + toNumber(meal.cook_time);
                    const kcal =
                        meal.calories != null && Number.isFinite(Number(meal.calories))
                            ? Math.round(Number(meal.calories))
                            : null;

                    return (
                        <li
                            key={meal.id}
                            className="flex items-center gap-3 rounded-2xl border border-orange-50 bg-[#FFFBF5]/70 p-2.5 transition hover:border-orange-200 hover:bg-orange-50/50 sm:p-3"
                        >
                            <div
                                className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl ring-1 sm:h-14 sm:w-14 ${
                                    today
                                        ? 'bg-orange-600 text-white ring-orange-600'
                                        : 'bg-white text-slate-900 ring-orange-100'
                                }`}
                            >
                                <span
                                    className={`text-[10px] font-bold uppercase tracking-wide ${
                                        today ? 'text-orange-100' : 'text-orange-600'
                                    }`}
                                >
                                    {date ? format(date, 'MMM') : '—'}
                                </span>
                                <span className="text-base font-extrabold leading-none sm:text-lg">
                                    {date ? format(date, 'd') : '•'}
                                </span>
                            </div>

                            <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                    <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ${meta.className}`}
                                    >
                                        <TypeIcon className="h-3 w-3" aria-hidden="true" />
                                        {meta.label}
                                    </span>
                                    {today && (
                                        <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-orange-700">
                                            Today
                                        </span>
                                    )}
                                    {tomorrow && (
                                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-amber-700">
                                            Tomorrow
                                        </span>
                                    )}
                                </div>

                                <Link
                                    to={`/recipes/${meal.recipe_id}`}
                                    className={`mt-1 block truncate rounded text-sm font-semibold text-slate-900 transition hover:text-orange-700 ${FOCUS_RING}`}
                                >
                                    {meal.recipe_name}
                                </Link>

                                <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
                                    {totalTime > 0 && (
                                        <span className="inline-flex items-center gap-1">
                                            <Clock className="h-3 w-3" aria-hidden="true" />
                                            {totalTime} min
                                        </span>
                                    )}
                                    {kcal != null && (
                                        <span className="inline-flex items-center gap-1">
                                            <Flame className="h-3 w-3" aria-hidden="true" />
                                            {kcal} kcal
                                        </span>
                                    )}
                                    {meal.cuisine_type && <span>{meal.cuisine_type}</span>}
                                </p>
                            </div>

                            <Link
                                to={`/recipes/${meal.recipe_id}`}
                                aria-label={`View ${meal.recipe_name}`}
                                className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-orange-50 hover:text-orange-700 sm:flex ${FOCUS_RING}`}
                            >
                                <ChevronRight className="h-4 w-4" aria-hidden="true" />
                            </Link>
                        </li>
                    );
                })}
            </ul>
        ) : (
            <EmptyState
                icon={CalendarCheck}
                title="No meals planned yet"
                description="Plan a few meals for the week and they will show up here, ready when you are."
                to="/meal-plan"
                actionLabel="Plan this week"
            />
        )}
    </section>
);

export default UpcomingMeals;
