import { Briefcase, ChefHat, Users } from 'lucide-react';
import Reveal from './Reveal';

const PERSONAS = [
  {
    icon: Briefcase,
    name: 'Busy professionals',
    challenge: "It's 7 pm, you're tired, and takeout is tempting again.",
    solution:
      'Tell GourmetAI what is left in the fridge and get a balanced dinner in under 30 minutes — no decision fatigue, no extra trip to the store.',
    accent: 'bg-orange-50 text-orange-600 ring-orange-100'
  },
  {
    icon: Users,
    name: 'Families & shared kitchens',
    challenge: 'Different schedules, tight budgets and food forgotten at the back of the fridge.',
    solution:
      'Plan the week together, use up ingredients before they expire and turn the plan into one shared shopping list.',
    accent: 'bg-emerald-50 text-emerald-600 ring-emerald-100'
  },
  {
    icon: ChefHat,
    name: 'Beginner home cooks',
    challenge: "Recipes assume skills and equipment you don't have yet.",
    solution:
      'Get clear steps, prep and cook times, difficulty labels and tips that explain the why — not just the what.',
    accent: 'bg-amber-50 text-amber-700 ring-amber-100'
  }
];

const UseCases = () => (
  <section id="use-cases" aria-labelledby="use-cases-heading" className="scroll-mt-20 bg-white py-20 sm:py-24">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-orange-700">Use cases</p>
        <h2
          id="use-cases-heading"
          className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
        >
          Made for real kitchens and real schedules
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          Whether you cook for one, for a family or for the first time, GourmetAI meets you where you are.
        </p>
      </Reveal>

      <div className="mt-14 grid gap-6 md:grid-cols-3">
        {PERSONAS.map((persona) => {
          const Icon = persona.icon;
          return (
            <Reveal key={persona.name} className="h-full">
              <article className="flex h-full flex-col rounded-3xl border border-orange-100 bg-[#FFFBF5] p-6 shadow-sm shadow-orange-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-500/10 sm:p-7">
                <span
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ring-1 ${persona.accent}`}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-bold text-slate-900">{persona.name}</h3>

                <div className="mt-4 space-y-3 text-sm leading-relaxed">
                  <p className="text-slate-600">
                    <span className="mb-0.5 block text-[11px] font-bold uppercase tracking-wide text-slate-400">
                      The challenge
                    </span>
                    {persona.challenge}
                  </p>
                  <p className="rounded-2xl bg-white p-3.5 text-slate-700 ring-1 ring-orange-100">
                    <span className="mb-1 block text-[11px] font-bold uppercase tracking-wide text-orange-700">
                      How GourmetAI helps
                    </span>
                    {persona.solution}
                  </p>
                </div>
              </article>
            </Reveal>
          );
        })}
      </div>
    </div>
  </section>
);

export default UseCases;
