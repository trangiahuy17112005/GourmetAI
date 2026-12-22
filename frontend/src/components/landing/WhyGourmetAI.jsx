import { CheckCircle2, ChefHat, X } from 'lucide-react';
import Reveal from './Reveal';

const WITHOUT = [
  'Scrolling through recipes that call for ingredients you do not have',
  'Guessing how to adapt a dish for your diet, servings or schedule',
  'Forgetting what is in the pantry until it expires',
  'Keeping recipes, meal ideas and grocery lists in different places'
];

const WITH = [
  'Recipes built around the ingredients you actually have on hand',
  'Dietary preferences, servings and cooking time respected every time',
  'Nutrition estimates, a clear method and cooking tips in one place',
  'Connected to Pantry, Meal Planner, Shopping List and Community'
];

const WhyGourmetAI = () => (
  <section id="why" aria-labelledby="why-heading" className="scroll-mt-20 bg-[#FFFBF5] py-20 sm:py-24">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-orange-700">Why GourmetAI</p>
        <h2
          id="why-heading"
          className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
        >
          From a generic recipe to dinner that fits your kitchen
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          A recipe is only useful if you can cook it tonight with what you have. GourmetAI starts from your
          kitchen instead of a list of ingredients you still need to buy.
        </p>
      </Reveal>

      <div className="mt-14 grid items-stretch gap-6 lg:grid-cols-2">
        <Reveal className="h-full">
          <div className="h-full rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
            <h3 className="text-lg font-bold text-slate-700">Without a kitchen companion</h3>
            <ul className="mt-5 space-y-4">
              {WITHOUT.map((item) => (
                <li key={item} className="flex gap-3 text-sm leading-relaxed text-slate-600">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
                    <X className="h-3 w-3" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>

        <Reveal className="h-full">
          <div className="relative h-full overflow-hidden rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-amber-50 p-6 shadow-lg shadow-orange-500/10 sm:p-8">
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-orange-200/40 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-700 text-white shadow-sm">
                <ChefHat className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <h3 className="text-lg font-bold text-slate-900">With GourmetAI</h3>
            </div>
            <ul className="relative mt-5 space-y-4">
              {WITH.map((item) => (
                <li key={item} className="flex gap-3 text-sm font-medium leading-relaxed text-slate-800">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </Reveal>
      </div>
    </div>
  </section>
);

export default WhyGourmetAI;
