import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';
import Reveal from './Reveal';

const FAQS = [
  {
    question: 'Do I need an account to look around?',
    answer:
      'No. You can browse this whole page and play with the sample recipe demo without signing in. An account is only needed to use the real AI generator, save recipes and use Pantry, Meal Planner, Shopping List and Community.'
  },
  {
    question: 'How is the demo different from the real product?',
    answer:
      'The demo uses pre-written sample recipes stored in your browser. In the full app, GourmetAI sends your ingredients, cuisine, diet and time preferences to AI and creates a recipe tailored to your request.'
  },
  {
    question: 'Will GourmetAI suggest ingredients I do not have?',
    answer:
      'You choose. You can cook strictly with what is in your pantry (adding only basic seasonings), or let AI suggest a few complementary ingredients to round out the dish.'
  },
  {
    question: 'How accurate is the nutrition information?',
    answer:
      'Nutrition values are AI estimates per serving. They are useful as a guide, but they are not a substitute for professional medical or dietary advice.'
  },
  {
    question: 'Which diets are supported?',
    answer:
      'Vegetarian, vegan, gluten-free, dairy-free, keto and paleo — and you can combine several at once. You can also pick from 10 cuisines, 1–12 servings and three cooking-time presets.'
  },
  {
    question: 'How is my data protected?',
    answer:
      'Accounts use JWT sessions and hashed passwords, with optional Google or GitHub sign-in. Your recipes, pantry and meal plans are tied to your personal account.'
  }
];

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

const Faq = () => {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section id="faq" aria-labelledby="faq-heading" className="scroll-mt-20 bg-[#FFFBF5] py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-4 sm:px-6 lg:px-8">
        <Reveal className="text-center">
          <p className="text-sm font-bold uppercase tracking-widest text-orange-700">FAQ</p>
          <h2
            id="faq-heading"
            className="mt-3 text-balance text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl"
          >
            Questions, answered
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 sm:text-lg">
            Everything you might want to know before trying GourmetAI.
          </p>
        </Reveal>

        <div className="mt-10 space-y-3">
          {FAQS.map((item, index) => {
            const isOpen = openIndex === index;
            const buttonId = `faq-question-${index}`;
            const panelId = `faq-panel-${index}`;

            return (
              <div
                key={item.question}
                className={`overflow-hidden rounded-2xl border bg-white transition-colors ${
                  isOpen ? 'border-orange-200 shadow-sm shadow-orange-500/10' : 'border-orange-100'
                }`}
              >
                <h3>
                  <button
                    type="button"
                    id={buttonId}
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : index)}
                    className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-slate-900 transition hover:bg-orange-50/50 sm:px-6 sm:py-5 sm:text-base ${focusRing}`}
                  >
                    <span className="flex items-center gap-3">
                      <HelpCircle
                        className={`h-4.5 w-4.5 shrink-0 ${isOpen ? 'text-orange-600' : 'text-slate-400'}`}
                        aria-hidden="true"
                      />
                      {item.question}
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 shrink-0 text-slate-400 transition-transform duration-200 ${
                        isOpen ? 'rotate-180 text-orange-600' : ''
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    className="border-t border-orange-50 px-5 pb-5 pt-4 text-sm leading-relaxed text-slate-600 sm:px-6 sm:pl-14"
                  >
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default Faq;
