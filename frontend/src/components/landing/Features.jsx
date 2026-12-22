import {
  CalendarCheck,
  ChefHat,
  MessagesSquare,
  PackageOpen,
  ShieldCheck,
  ShoppingBasket,
  UsersRound
} from 'lucide-react';
import Reveal from './Reveal';

const FEATURES = [
  {
    icon: ChefHat,
    title: 'AI Recipe Generator',
    description:
      'Enter the ingredients you have and choose a cuisine, diet, servings and time limit. Get a complete recipe with instructions, nutrition and tips.',
  },
  {
    icon: PackageOpen,
    title: 'Smart Pantry',
    description:
      'Keep track of what is in your kitchen, see quantities at a glance and get expiry reminders before food goes to waste.',
  },
  {
    icon: CalendarCheck,
    title: 'Weekly Meal Planner',
    description:
      'Drag and drop recipes onto a weekly calendar so dinner is decided before you get hungry — and groceries follow automatically.',
  },
  {
    icon: ShoppingBasket,
    title: 'Shopping List',
    description:
      'Your meal plan turns into a tidy, combined grocery list, so you buy exactly what you need for the week.',
  },
  {
    icon: UsersRound,
    title: 'Community',
    description:
      'Share your own creations, connect with other home cooks and save recipes you want to try next.',
  },
  {
    icon: MessagesSquare,
    title: 'Communication',
    description:
      'Chat privately with connected home cooks, see typing indicators and receive new-message notifications in real time. Live chat updates are powered by Socket.IO.',
  },
  {
    icon: ShieldCheck,
    title: 'Secure by design',
    description:
      'Your account is protected with JWT sessions, hashed passwords and optional Google or GitHub sign-in. Your recipes stay yours.',
  }
];

const Features = () => (
  <section id="features" aria-labelledby="features-heading" className="scroll-mt-20 bg-[#FFFBF5] py-20 sm:py-24">
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <Reveal className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-bold uppercase tracking-widest text-orange-700">Features</p>
        <h2
          id="features-heading"
          className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
        >
          Everything you need from pantry to plate
        </h2>
        <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
          One kitchen companion that helps you decide what to cook, use what you already own and plan the week
          without the guesswork.
        </p>
      </Reveal>

      <div className="mt-14 flex flex-wrap justify-center gap-6">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="w-full md:w-[calc((100%-1.5rem)/2)] lg:w-[calc((100%-3rem)/3)]"
            >
              <Reveal className="h-full">
                <article className="flex h-full flex-col rounded-3xl border border-orange-100 bg-white p-6 shadow-sm shadow-orange-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-orange-500/10">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600 ring-1 ring-orange-100">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h3 className="mt-5 text-lg font-bold text-slate-900">{feature.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{feature.description}</p>
                </article>
              </Reveal>
            </div>
          );
        })}
      </div>
    </div>
  </section>
);

export default Features;
