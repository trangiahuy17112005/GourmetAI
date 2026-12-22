import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, PlayCircle } from 'lucide-react';
import { scrollToSection } from '../../utils/scrollToSection';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

const CtaSection = () => (
  <section aria-labelledby="cta-heading" className="bg-[#FFFBF5] px-4 pb-20 pt-4 sm:px-6 sm:pb-24 lg:px-8">
    <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-orange-700 via-orange-700 to-amber-700 px-6 py-14 text-center shadow-2xl shadow-orange-700/25 sm:px-12 sm:py-16">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -left-16 -top-16 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
        <div className="absolute -bottom-20 -right-10 h-64 w-64 rounded-full bg-amber-200/30 blur-2xl" />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: 'radial-gradient(white 1px, transparent 1px)',
            backgroundSize: '24px 24px'
          }}
        />
      </div>

      <div className="relative">
        <h2
          id="cta-heading"
          className="text-balance text-3xl font-extrabold tracking-tight text-white sm:text-4xl"
        >
          Ready to cook with GourmetAI?
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-orange-50 sm:text-lg">
          Create a free account to generate recipes from your own ingredients, plan your week and shop smarter —
          or jump back into the demo first.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/signup"
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-base font-semibold text-orange-700 shadow-lg shadow-orange-900/10 transition hover:bg-orange-50 active:scale-[0.98] sm:w-auto ${focusRing}`}
          >
            Create free account
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </Link>
          <a
            href="#demo"
            onClick={(event) => {
              event.preventDefault();
              scrollToSection('demo');
            }}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-white/70 bg-white/10 px-6 py-3.5 text-base font-semibold text-white backdrop-blur-sm transition hover:bg-white/20 active:scale-[0.98] sm:w-auto ${focusRing}`}
          >
            <PlayCircle className="h-5 w-5" aria-hidden="true" />
            Back to the demo
          </a>
        </div>

        <ul className="mt-7 flex flex-col items-center justify-center gap-2 text-sm text-orange-50 sm:flex-row sm:gap-6">
          {['Free to start', 'Google & GitHub sign-in', 'No credit card required'].map((item) => (
            <li key={item} className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  </section>
);

export default CtaSection;
