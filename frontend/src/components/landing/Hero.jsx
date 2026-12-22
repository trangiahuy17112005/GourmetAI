import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  PlayCircle,
  Users
} from 'lucide-react';
import {
  DEMO_HERO_RECIPE,
  DEMO_PRESETS,
  DIET_TAG_LABELS,
  CUISINE_LABELS,
  DIFFICULTY_LABELS,
  formatIngredientAmount,
  getTotalTime
} from '../../data/demoRecipes';
import { scrollToSection } from '../../utils/scrollToSection';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

const TRUST_POINTS = [
  'No credit card required',
  'Full recipe with nutrition facts',
  'Try the demo without signing in'
];

const Hero = () => {
  const recipe = DEMO_HERO_RECIPE;
  const totalTime = getTotalTime(recipe);
  const chips = DEMO_PRESETS[0].ingredients;

  return (
    <section id="hero" aria-labelledby="hero-heading" className="relative overflow-hidden bg-[#FFFBF5]">
      {/* Decorative background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-orange-200/45 blur-3xl" />
        <div className="absolute -left-24 top-1/2 h-80 w-80 rounded-full bg-amber-100/70 blur-3xl" />
        <div
          className="absolute inset-x-0 top-0 h-full opacity-[0.35]"
          style={{
            backgroundImage: 'radial-gradient(rgb(251 146 60 / 0.28) 1px, transparent 1px)',
            backgroundSize: '22px 22px',
            maskImage: 'linear-gradient(to bottom, black, transparent 75%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black, transparent 75%)'
          }}
        />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-28 sm:px-6 sm:pb-20 sm:pt-32 lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8 lg:pb-24 lg:pt-36">
        {/* Copy */}
        <div className="lg:col-span-6 xl:col-span-6">
          <p className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-white/85 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-wide text-orange-700 shadow-sm">
            <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
            AI Recipe Generator · No login needed to preview
          </p>

          <h1
            id="hero-heading"
            className="mt-5 text-balance text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl"
          >
            What&apos;s in your fridge?{' '}
            <span className="bg-gradient-to-r from-orange-700 via-orange-600 to-amber-600 bg-clip-text text-transparent">
              Let GourmetAI handle dinner.
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
            Enter the ingredients you already have, pick a cuisine, diet and time limit. GourmetAI builds a
            complete recipe with step-by-step instructions, nutrition facts and cooking tips — try the preview
            right now, no account needed.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <a
              href="#demo"
              onClick={(event) => {
                event.preventDefault();
                scrollToSection('demo');
              }}
              className={`inline-flex items-center justify-center gap-2 rounded-xl bg-orange-700 px-6 py-3.5 text-base font-semibold text-white shadow-lg shadow-orange-700/25 transition hover:bg-orange-800 active:scale-[0.98] ${focusRing}`}
            >
              <PlayCircle className="h-5 w-5" aria-hidden="true" />
              Try the recipe demo
            </a>
            <Link
              to="/signup"
              className={`inline-flex items-center justify-center gap-2 rounded-xl border border-orange-200 bg-white px-6 py-3.5 text-base font-semibold text-orange-800 shadow-sm transition hover:bg-orange-50 active:scale-[0.98] ${focusRing}`}
            >
              Create free account
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <ul className="mt-8 flex flex-col gap-2.5 text-sm text-slate-600 sm:flex-row sm:flex-wrap sm:gap-x-6">
            {TRUST_POINTS.map((point) => (
              <li key={point} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                {point}
              </li>
            ))}
          </ul>
        </div>

        {/* Product preview card */}
        <div className="relative mt-12 min-w-0 lg:col-span-6 lg:mt-0">
          <div className="relative mx-auto max-w-lg lg:max-w-none">
            <div className="rounded-3xl border border-orange-100 bg-white p-5 shadow-2xl shadow-orange-500/10 sm:p-6">
              {/* Mock window header */}
              <div className="flex items-center justify-between gap-3 border-b border-orange-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-500 text-white">
                    <ChefHat className="h-4.5 w-4.5" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-slate-900">GourmetAI Recipe Generator</p>
                    <p className="text-xs text-slate-500">From pantry to plate</p>
                  </div>
                </div>
                <div className="hidden gap-1.5 sm:flex" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-orange-200" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                </div>
              </div>

              {/* Ingredients */}
              <div className="pt-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Ingredients in your kitchen
                </p>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {chips.map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-medium text-orange-800"
                    >
                      <span className="h-1.5 w-1.5 rounded-full bg-orange-500" aria-hidden="true" />
                      {chip}
                    </span>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => scrollToSection('demo')}
                  className={`mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-700 via-orange-700 to-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-md shadow-orange-700/20 transition hover:brightness-110 active:scale-[0.98] ${focusRing}`}
                >
                  <ChefHat className="h-4 w-4" aria-hidden="true" />
                  Generate recipe
                </button>
              </div>

              {/* Sample result */}
              <div className="mt-5 rounded-2xl border border-orange-100 bg-[#FFFBF5] p-4 sm:p-5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-orange-700">
                  Sample result
                </p>
                <h2 className="mt-0.5 text-base font-bold leading-snug text-slate-900 sm:text-lg">
                  {recipe.name}
                </h2>

                <dl className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-xl bg-white px-2.5 py-2 text-center ring-1 ring-orange-100">
                    <dt className="sr-only">Total time</dt>
                    <dd className="flex items-center justify-center gap-1 text-xs font-semibold text-slate-800">
                      <Clock className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
                      {totalTime} min
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white px-2.5 py-2 text-center ring-1 ring-orange-100">
                    <dt className="sr-only">Difficulty</dt>
                    <dd className="text-xs font-semibold text-slate-800">
                      {DIFFICULTY_LABELS[recipe.difficulty]}
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white px-2.5 py-2 text-center ring-1 ring-orange-100">
                    <dt className="sr-only">Calories per serving</dt>
                    <dd className="flex items-center justify-center gap-1 text-xs font-semibold text-slate-800">
                      <Flame className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
                      {recipe.nutrition.calories} kcal
                    </dd>
                  </div>
                  <div className="rounded-xl bg-white px-2.5 py-2 text-center ring-1 ring-orange-100">
                    <dt className="sr-only">Servings</dt>
                    <dd className="flex items-center justify-center gap-1 text-xs font-semibold text-slate-800">
                      <Users className="h-3.5 w-3.5 text-orange-500" aria-hidden="true" />
                      Serves {recipe.servings}
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 ring-1 ring-orange-100">
                    {CUISINE_LABELS[recipe.cuisine_type]} cuisine
                  </span>
                  {recipe.dietary_tags.slice(0, 3).map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 ring-1 ring-emerald-100"
                    >
                      {DIET_TAG_LABELS[tag] || tag}
                    </span>
                  ))}
                </div>

                <p className="mt-3 text-xs leading-relaxed text-slate-600">{recipe.description}</p>

                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {recipe.ingredients.slice(0, 4).map((ingredient) => (
                    <div
                      key={ingredient.name}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs ring-1 ring-orange-100"
                    >
                      <span className="truncate font-medium text-slate-700">{ingredient.name}</span>
                      <span className="shrink-0 text-slate-500">{formatIngredientAmount(ingredient)}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-center text-[11px] text-slate-500">
                  + {recipe.ingredients.length - 4} pantry basics · {recipe.instructions.length} easy steps
                </p>
              </div>
            </div>

            {/* Floating badges */}
            <div className="absolute -top-6 right-3 z-10 hidden items-center gap-2.5 rounded-2xl border border-orange-100 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-orange-900/10 backdrop-blur sm:flex lg:-right-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                <Flame className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-slate-500">Nutrition per serving</p>
                <p className="text-xs font-bold text-slate-900">
                  {recipe.nutrition.calories} kcal · {recipe.nutrition.protein}g protein
                </p>
              </div>
            </div>

            <div className="absolute -bottom-5 left-3 z-10 hidden items-center gap-2.5 rounded-2xl border border-orange-100 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-orange-900/10 backdrop-blur sm:flex lg:-left-4">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CalendarCheck className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11px] font-medium text-slate-500">Save &amp; plan ahead</p>
                <p className="text-xs font-bold text-slate-900">Add to meal plan &amp; shopping list</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
