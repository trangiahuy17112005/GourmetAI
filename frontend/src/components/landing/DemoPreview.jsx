import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  Flame,
  Info,
  Lightbulb,
  Plus,
  RotateCcw,
  X,
  Users
} from 'lucide-react';
import {
  CUISINE_LABELS,
  DEMO_DIET_MODES,
  DEMO_PRESETS,
  DEMO_TIME_MODES,
  DIET_TAG_LABELS,
  DIFFICULTY_LABELS,
  TIME_BAND_LABELS,
  formatIngredientAmount,
  getDemoRecipe,
  getTimeBand,
  getTotalTime
} from '../../data/demoRecipes';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

const chipBase = `rounded-full border px-3.5 py-1.5 text-sm font-medium transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${focusRing}`;
const chipActive = 'border-orange-700 bg-orange-700 text-white shadow-sm shadow-orange-700/20';
const chipIdle = 'border-orange-200 bg-white text-slate-700 hover:border-orange-300 hover:bg-orange-50';

const DemoPreview = () => {
  const [ingredients, setIngredients] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [dietMode, setDietMode] = useState('default');
  const [timeMode, setTimeMode] = useState('any');
  const [result, setResult] = useState(null);
  const [noSampleMatch, setNoSampleMatch] = useState(false);

  const controlsHeadingRef = useRef(null);
  const resultHeadingRef = useRef(null);

  useEffect(() => {
    if (result) {
      resultHeadingRef.current?.focus();
    }
  }, [result]);

  const addIngredient = () => {
    const ingredient = inputValue.trim();
    if (!ingredient || ingredients.some((item) => item.toLowerCase() === ingredient.toLowerCase())) return;

    setIngredients((currentIngredients) => [...currentIngredients, ingredient]);
    setInputValue('');
    setNoSampleMatch(false);
  };

  const removeIngredient = (ingredientToRemove) => {
    setIngredients((currentIngredients) =>
      currentIngredients.filter((ingredient) => ingredient !== ingredientToRemove)
    );
    setNoSampleMatch(false);
  };

  const handleGenerate = () => {
    const currentIngredients = [...ingredients];
    const pendingIngredient = inputValue.trim();
    if (
      pendingIngredient &&
      !currentIngredients.some((ingredient) => ingredient.toLowerCase() === pendingIngredient.toLowerCase())
    ) {
      currentIngredients.push(pendingIngredient);
      setIngredients(currentIngredients);
      setInputValue('');
    }

    if (currentIngredients.length === 0) return;

    const matchingPreset = DEMO_PRESETS
      .map((preset) => ({
        id: preset.id,
        matches: preset.ingredients.filter((presetIngredient) =>
          currentIngredients.some((ingredient) => {
            const normalizedIngredient = ingredient.toLowerCase();
            const normalizedPresetIngredient = presetIngredient.toLowerCase();
            return normalizedIngredient.includes(normalizedPresetIngredient) ||
              normalizedPresetIngredient.includes(normalizedIngredient);
          })
        ).length
      }))
      .sort((first, second) => second.matches - first.matches)[0];

    if (!matchingPreset?.matches) {
      setResult(null);
      setNoSampleMatch(true);
      return;
    }

    setNoSampleMatch(false);
    setResult(getDemoRecipe(matchingPreset?.id, dietMode));
  };

  const handleReset = () => {
    setResult(null);
    setNoSampleMatch(false);
    controlsHeadingRef.current?.focus();
  };

  const totalTime = result ? getTotalTime(result) : 0;
  const selectedTimeMode = DEMO_TIME_MODES.find((mode) => mode.id === timeMode);
  const timeFits = result ? timeMode === 'any' || getTimeBand(result) === timeMode : true;

  return (
    <section id="demo" aria-labelledby="demo-heading" className="scroll-mt-20 bg-white py-20 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-700">Interactive demo</p>
          <h2
            id="demo-heading"
            className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
          >
            Try it yourself: build a sample recipe
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Add ingredients as in Generate, then view the closest matching pre-written sample. This public
            preview does not use your pantry or send an AI request.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-12 lg:gap-8">
          {/* Controls */}
          <div className="min-w-0 lg:col-span-5">
            <div className="rounded-3xl border border-orange-100 bg-[#FFFBF5] p-5 shadow-sm shadow-orange-900/5 sm:p-6">
              <h3
                ref={controlsHeadingRef}
                tabIndex={-1}
                className="text-lg font-bold text-slate-900 outline-none"
              >
                Build your sample recipe
              </h3>

              <fieldset className="mt-5">
                <legend className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  1. Ingredients
                </legend>
                <div className="mt-3 flex gap-2">
                  <input
                    type="text"
                    value={inputValue}
                    onChange={(event) => setInputValue(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault();
                        addIngredient();
                      }
                    }}
                    placeholder="Add ingredient (e.g., tomatoes)"
                    aria-label="Add an ingredient"
                    className="min-w-0 flex-1 rounded-xl border border-orange-200 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20"
                  />
                  <button
                    type="button"
                    onClick={addIngredient}
                    aria-label="Add ingredient"
                    className={`inline-flex items-center justify-center rounded-xl bg-orange-700 px-3 text-white transition hover:bg-orange-800 ${focusRing}`}
                  >
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </button>
                </div>
                {ingredients.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {ingredients.map((ingredient) => (
                      <li
                        key={ingredient}
                        className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1.5 text-sm text-slate-700"
                      >
                        {ingredient}
                        <button
                          type="button"
                          onClick={() => removeIngredient(ingredient)}
                          aria-label={`Remove ${ingredient}`}
                          className="text-slate-500 transition hover:text-red-600"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </fieldset>

              <fieldset className="mt-6">
                <legend className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  2. Dietary preference <span className="font-medium normal-case text-slate-400">(optional)</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DEMO_DIET_MODES.map((mode) => {
                    const selected = mode.id === dietMode;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setDietMode(mode.id)}
                        className={`${chipBase} ${selected ? chipActive : chipIdle}`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <fieldset className="mt-6">
                <legend className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  3. Time available <span className="font-medium normal-case text-slate-400">(optional)</span>
                </legend>
                <div className="mt-3 flex flex-wrap gap-2">
                  {DEMO_TIME_MODES.map((mode) => {
                    const selected = mode.id === timeMode;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setTimeMode(mode.id)}
                        className={`${chipBase} ${selected ? chipActive : chipIdle}`}
                      >
                        {mode.label}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              <button
                type="button"
                onClick={handleGenerate}
                disabled={ingredients.length === 0 && !inputValue.trim()}
                className={`mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-orange-700 px-5 py-3.5 text-base font-semibold text-white shadow-lg shadow-orange-700/25 transition hover:bg-orange-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${focusRing}`}
              >
                <ChefHat className="h-5 w-5" aria-hidden="true" />
                {result ? 'Generate again' : 'Generate sample recipe'}
              </button>

              <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-slate-500">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                It selects a matching pre-written sample; your ingredients do not generate or change a recipe.
              </p>
            </div>
          </div>

          {/* Output */}
          <div className="min-w-0 lg:col-span-7">
            <div className="h-full rounded-3xl border border-orange-100 bg-white p-5 shadow-sm shadow-orange-900/5 sm:p-6 lg:p-7">
              <p className="sr-only" role="status" aria-live="polite">
                {result ? `Sample recipe ready: ${result.name}` : ''}
              </p>
              {result ? (
                <article aria-labelledby="demo-result-title">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-100">
                      <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Sample recipe ready
                    </span>
                    <span className="text-xs text-slate-500">Generated from pre-written demo data</span>
                  </div>

                  <div className="mt-4">
                    <h3
                      id="demo-result-title"
                      ref={resultHeadingRef}
                      tabIndex={-1}
                      className="scroll-mt-28 text-balance text-xl font-extrabold leading-tight text-slate-900 outline-none sm:text-2xl"
                    >
                      {result.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{result.description}</p>
                  </div>

                  {/* Meta */}
                  <dl className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5 ring-1 ring-orange-100">
                      <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Total time</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        <Clock className="h-4 w-4 text-orange-500" aria-hidden="true" />
                        {totalTime} min
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5 ring-1 ring-orange-100">
                      <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Prep / Cook</dt>
                      <dd className="mt-0.5 text-sm font-bold text-slate-900">
                        {result.prep_time} / {result.cook_time} min
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5 ring-1 ring-orange-100">
                      <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Servings</dt>
                      <dd className="mt-0.5 flex items-center gap-1.5 text-sm font-bold text-slate-900">
                        <Users className="h-4 w-4 text-orange-500" aria-hidden="true" />
                        {result.servings}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#FFFBF5] px-3 py-2.5 ring-1 ring-orange-100">
                      <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Difficulty</dt>
                      <dd className="mt-0.5 text-sm font-bold text-slate-900">
                        {DIFFICULTY_LABELS[result.difficulty] || result.difficulty}
                      </dd>
                    </div>
                  </dl>

                  {/* Tags */}
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-orange-50 px-2.5 py-1 text-xs font-medium text-orange-800 ring-1 ring-orange-200">
                      {CUISINE_LABELS[result.cuisine_type] || result.cuisine_type} cuisine
                    </span>
                    {result.dietary_tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800 ring-1 ring-emerald-100"
                      >
                        {DIET_TAG_LABELS[tag] || tag}
                      </span>
                    ))}
                  </div>

                  {/* Time preference note */}
                  {timeMode !== 'any' && selectedTimeMode && (
                    <p
                      className={`mt-4 flex items-start gap-2 rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ring-1 ${
                        timeFits
                          ? 'bg-emerald-50 text-emerald-800 ring-emerald-100'
                          : 'bg-amber-50 text-amber-900 ring-amber-200'
                      }`}
                    >
                      {timeFits ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {timeFits ? (
                          <>
                            Fits your <strong>{selectedTimeMode.label}</strong> preference — about {totalTime}{' '}
                            min total.
                          </>
                        ) : (
                          <>
                            Your time preference is <strong>{selectedTimeMode.label}</strong>. This sample recipe
                            takes about {totalTime} min ({TIME_BAND_LABELS[getTimeBand(result)]}). In the full app,
                            AI adapts the recipe to fit your time limit.
                          </>
                        )}
                      </span>
                    </p>
                  )}

                  {/* Ingredients */}
                  <div className="mt-6">
                    <h4 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                        <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      Ingredients
                    </h4>
                    <ul className="mt-3 grid gap-2 sm:grid-cols-2">
                      {result.ingredients.map((ingredient) => (
                        <li
                          key={ingredient.name}
                          className="flex items-center justify-between gap-3 rounded-xl bg-[#FFFBF5] px-3 py-2 text-sm ring-1 ring-orange-100"
                        >
                          <span className="text-slate-700">{ingredient.name}</span>
                          <span className="shrink-0 font-semibold text-slate-900">
                            {formatIngredientAmount(ingredient)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Instructions */}
                  <div className="mt-6">
                    <h4 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      Instructions
                    </h4>
                    <ol className="mt-3 space-y-3">
                      {result.instructions.map((instruction, index) => (
                        <li key={instruction} className="flex gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-700 text-xs font-bold text-white">
                            {index + 1}
                          </span>
                          <p className="pt-0.5 text-sm leading-relaxed text-slate-700">{instruction}</p>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {/* Nutrition */}
                  <div className="mt-6">
                    <h4 className="flex items-center gap-2 text-base font-bold text-slate-900">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-orange-100 text-orange-700">
                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      Nutrition per serving
                      <span className="text-xs font-normal text-slate-500">(AI estimate)</span>
                    </h4>
                    <dl className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-5">
                      {[
                        { label: 'Calories', value: `${result.nutrition.calories} kcal` },
                        { label: 'Protein', value: `${result.nutrition.protein} g` },
                        { label: 'Carbs', value: `${result.nutrition.carbs} g` },
                        { label: 'Fat', value: `${result.nutrition.fats} g` },
                        { label: 'Fiber', value: `${result.nutrition.fiber} g` }
                      ].map((item) => (
                        <div
                          key={item.label}
                          className="rounded-xl bg-orange-50/70 px-3 py-2.5 text-center ring-1 ring-orange-100"
                        >
                          <dt className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                            {item.label}
                          </dt>
                          <dd className="mt-0.5 text-sm font-bold text-slate-900">{item.value}</dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  {/* Tips */}
                  <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
                    <h4 className="flex items-center gap-2 text-sm font-bold text-amber-900">
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                      Cooking tips
                    </h4>
                    <ul className="mt-2.5 space-y-2">
                      {result.cooking_tips.map((tip) => (
                        <li key={tip} className="flex gap-2 text-sm leading-relaxed text-amber-950/80">
                          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" aria-hidden="true" />
                          {tip}
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Post-result CTA */}
                  <div className="mt-6 flex flex-col gap-3 rounded-2xl bg-[#FFFBF5] p-4 ring-1 ring-orange-100 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm leading-relaxed text-slate-700">
                      <strong className="font-semibold text-slate-900">Want this from your own pantry?</strong>{' '}
                      Sign in to save recipes and generate with real AI.
                    </p>
                    <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                      <Link
                        to="/login"
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-700/20 transition hover:bg-orange-800 active:scale-[0.98] ${focusRing}`}
                      >
                        Sign in to use real AI
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={handleReset}
                        className={`inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-orange-800 transition hover:bg-orange-50 active:scale-[0.98] ${focusRing}`}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Try another combo
                      </button>
                    </div>
                  </div>
                </article>
              ) : noSampleMatch ? (
                <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-orange-200 bg-[#FFFBF5] px-6 py-10 text-center">
                  <h3 className="text-lg font-bold text-slate-900">No matching sample recipe</h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
                    The public demo only includes a few pre-written examples. Try ingredients such as chicken,
                    tomatoes, rice, mushrooms, beef or potatoes.
                  </p>
                </div>
              ) : (
                <div className="flex min-h-[420px] flex-col items-center justify-center rounded-2xl border border-dashed border-orange-200 bg-[#FFFBF5] px-6 py-10 text-center">
                  <h3 className="text-lg font-bold text-slate-900">Your sample recipe will appear here</h3>
                  <p className="mt-2 max-w-sm text-sm leading-relaxed text-slate-600">
                    Add one or more ingredients on the left and press{' '}
                    <strong className="font-semibold text-slate-800">Generate sample recipe</strong>. The result
                    appears instantly with ingredients, instructions, nutrition and cooking tips.
                  </p>
                  <ul className="mt-5 flex flex-wrap justify-center gap-2 text-xs text-slate-600">
                    {['Ingredients', 'Step-by-step method', 'Nutrition per serving', 'Cooking tips'].map((item) => (
                      <li
                        key={item}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 ring-1 ring-orange-100"
                      >
                        <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>

        <p className="mx-auto mt-8 flex max-w-2xl items-start justify-center gap-2 text-center text-xs leading-relaxed text-slate-500 sm:text-sm">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" aria-hidden="true" />
          <span>
            This preview uses sample recipes. Sign in to let GourmetAI create your own recipe with AI from your
            ingredients.
          </span>
        </p>
      </div>
    </section>
  );
};

export default DemoPreview;
