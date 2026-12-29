import { useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, ChefHat, Clock, Flame } from 'lucide-react';
import { SectionHeader, EmptyState } from './DashboardUi';
import { DIFFICULTY_STYLES, FOCUS_RING, PANEL, toNumber } from './dashboardUtils';

const RecipeThumb = ({ recipe }) => {
    const [imageFailed, setImageFailed] = useState(false);
    const showImage = Boolean(recipe.image_url) && !imageFailed;

    return (
        <div className="relative flex h-28 items-center justify-center overflow-hidden bg-gradient-to-br from-orange-100 via-amber-50 to-emerald-50 sm:h-32">
            {showImage ? (
                <img
                    src={recipe.image_url}
                    alt={recipe.name || 'Recipe'}
                    loading="lazy"
                    onError={() => setImageFailed(true)}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
            ) : (
                <div className="flex flex-col items-center gap-1.5 text-orange-600/70">
                    <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/85 shadow-sm ring-1 ring-orange-100 sm:h-11 sm:w-11">
                        <ChefHat className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wide">
                        {recipe.cuisine_type || 'GourmetAI'}
                    </span>
                </div>
            )}

            {recipe.difficulty && (
                <span
                    className={`absolute left-3 top-3 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                        DIFFICULTY_STYLES[recipe.difficulty] || 'bg-white/90 text-slate-700'
                    }`}
                >
                    {recipe.difficulty}
                </span>
            )}
        </div>
    );
};

const RecentRecipes = ({ recipes }) => (
    <section
        className={`${PANEL} order-6 xl:order-none`}
        aria-labelledby="recent-recipes-heading"
    >
        <SectionHeader
            headingId="recent-recipes-heading"
            icon={BookOpen}
            accent="orange"
            title="Recent recipes"
            subtitle="Your latest kitchen creations"
            to="/recipes"
            linkLabel="View all recipes"
        />

        {recipes.length > 0 ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 sm:gap-4">
                {recipes.map((recipe) => {
                    const totalTime = toNumber(recipe.prep_time) + toNumber(recipe.cook_time);
                    const kcal =
                        recipe.calories != null && Number.isFinite(Number(recipe.calories))
                            ? Math.round(Number(recipe.calories))
                            : null;
                    const firstTag =
                        Array.isArray(recipe.dietary_tags) && recipe.dietary_tags.length > 0
                            ? recipe.dietary_tags[0]
                            : null;

                    return (
                        <Link
                            key={recipe.id}
                            to={`/recipes/${recipe.id}`}
                            className={`group flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white transition duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-lg hover:shadow-orange-500/10 ${FOCUS_RING}`}
                        >
                            <RecipeThumb recipe={recipe} />

                            <div className="flex flex-1 flex-col p-3.5 sm:p-4">
                                <h3 className="line-clamp-2 text-sm font-bold leading-snug text-slate-900 transition group-hover:text-orange-700">
                                    {recipe.name}
                                </h3>

                                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-medium">
                                    {recipe.cuisine_type && (
                                        <span className="rounded-full bg-orange-50 px-2 py-0.5 text-orange-800 ring-1 ring-orange-100">
                                            {recipe.cuisine_type}
                                        </span>
                                    )}
                                    {firstTag && (
                                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-100">
                                            {firstTag}
                                        </span>
                                    )}
                                </div>

                                <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-3 text-xs text-slate-500">
                                    {totalTime > 0 && (
                                        <span className="inline-flex items-center gap-1">
                                            <Clock
                                                className="h-3.5 w-3.5 text-orange-500"
                                                aria-hidden="true"
                                            />
                                            {totalTime} min
                                        </span>
                                    )}
                                    {kcal != null && (
                                        <span className="inline-flex items-center gap-1">
                                            <Flame
                                                className="h-3.5 w-3.5 text-orange-500"
                                                aria-hidden="true"
                                            />
                                            {kcal} kcal
                                        </span>
                                    )}
                                </div>
                            </div>
                        </Link>
                    );
                })}
            </div>
        ) : (
            <EmptyState
                icon={ChefHat}
                title="No recipes yet"
                description="Generate your first recipe with AI — it only takes a few seconds."
                to="/generate"
                actionLabel="Generate a recipe"
            />
        )}
    </section>
);

export default RecentRecipes;
