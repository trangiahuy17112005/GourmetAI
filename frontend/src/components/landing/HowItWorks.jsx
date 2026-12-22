import { ArrowRight, CalendarCheck, ChefHat, MessagesSquare, PackageOpen, UsersRound } from 'lucide-react';
import Reveal from './Reveal';

const STEPS = [
  {
    number: '01',
    icon: PackageOpen,
    title: 'Add your ingredients',
    description:
      'Type what you have on hand or pull items straight from your Smart Pantry. Pick a cuisine, dietary needs, servings and how much time you have.',
    mock: ['Chicken breast', 'Tomatoes', 'Garlic', 'Basil']
  },
  {
    number: '02',
    icon: ChefHat,
    title: 'Let AI write the recipe',
    description:
      'In seconds you get a complete dish: measured ingredients, numbered steps, nutrition per serving and practical cooking tips.',
    mock: ['Complete method', 'Nutrition estimate', 'Cooking tips']
  },
  {
    number: '03',
    icon: CalendarCheck,
    title: 'Save, plan and shop',
    description:
      'Save favourites to your collection, drag them into your weekly meal plan and let the shopping list gather everything you need to buy.',
    mock: ['Saved recipes', 'Weekly meal plan', 'Shopping list']
  },
  {
    number: '04',
    icon: MessagesSquare,
    title: 'Message and cook together',
    description:
      'Send connection requests to home cooks you meet, chat privately in real time and get notified the moment someone replies, likes your recipe or accepts your request.',
    mock: ['Connection requests', 'Private messages', 'Real-time notifications']
  },
  {
    number: '05',
    icon: UsersRound,
    title: 'Share with the community',
    description:
      'Post your own recipes to the community feed, connect with other home cooks, join the conversation with likes and comments, and save ideas for your next meal.',
    mock: ['Community feed', 'Likes & comments', 'Saved recipes']
  }
];

const HowItWorks = () => (
  <section
    id="how-it-works"
    aria-labelledby="how-it-works-heading"
    className="scroll-mt-20 bg-[#FFFBF5] py-20 sm:py-24"
  >
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-orange-700">How it works</p>
        <h2
          id="how-it-works-heading"
          className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
        >
          From pantry to plate in five steps
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          No complicated setup. Tell GourmetAI what you have and what you feel like eating — it handles the
          rest.
        </p>
      </Reveal>

      <ol className="mt-14 flex flex-wrap justify-center gap-6 lg:gap-8">
        {STEPS.map((step, index) => {
          const Icon = step.icon;
          const showArrow = index !== STEPS.length - 1 && index !== 2;
          return (
            <li
              key={step.number}
              className="relative w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-4rem)/3)]"
            >
              <Reveal className="h-full">
                <div className="flex h-full flex-col rounded-3xl border border-orange-100 bg-white p-6 shadow-sm shadow-orange-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-500/10 sm:p-7">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-4xl font-extrabold tracking-tight text-orange-200">{step.number}</span>
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
                      <Icon className="h-6 w-6" aria-hidden="true" />
                    </span>
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-slate-900">{step.title}</h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-slate-600">{step.description}</p>
                  <div className="mt-5 flex flex-wrap gap-1.5 border-t border-orange-50 pt-4">
                    {step.mock.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-[#FFFBF5] px-2.5 py-1 text-xs font-medium text-slate-700 ring-1 ring-orange-100"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </Reveal>

              {showArrow && (
                <span
                  className="absolute -right-8 top-1/2 z-10 hidden h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-orange-100 bg-white text-orange-500 shadow-sm lg:flex"
                  aria-hidden="true"
                >
                  <ArrowRight className="h-4 w-4" />
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  </section>
);

export default HowItWorks;
