import { Link } from 'react-router-dom';
import { ChefHat } from 'lucide-react';
import { scrollToSection } from '../../utils/scrollToSection';

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

const QUICK_LINKS = [
  { id: 'features', label: 'Features' },
  { id: 'demo', label: 'AI Kitchen demo' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'community', label: 'Community' },
  { id: 'faq', label: 'FAQ' }
];

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-orange-100 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <img
              src="/gourmetai-logo.png"
              alt="GourmetAI"
              width="640"
              height="207"
              className="h-9 w-auto"
            />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600">
              GourmetAI turns the ingredients you already have into complete, practical recipes — with pantry
              tracking, weekly meal planning, smart shopping lists and a community of home cooks.
            </p>
            <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-orange-50 px-3 py-1.5 text-xs font-medium text-orange-800 ring-1 ring-orange-100">
              <ChefHat className="h-3.5 w-3.5" aria-hidden="true" />
              From pantry to plate, with help from AI.
            </p>
          </div>

          <nav aria-label="Footer quick links" className="md:col-span-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">Explore</h2>
            <ul className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    onClick={(event) => {
                      event.preventDefault();
                      scrollToSection(link.id);
                    }}
                    className={`rounded text-sm text-slate-600 transition hover:text-orange-700 ${focusRing}`}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="md:col-span-3">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">Get started</h2>
            <ul className="mt-4 space-y-2.5">
              <li>
                <Link
                  to="/signup"
                  className={`rounded text-sm font-medium text-orange-700 transition hover:text-orange-800 ${focusRing}`}
                >
                  Create free account
                </Link>
              </li>
              <li>
                <Link
                  to="/login"
                  className={`rounded text-sm text-slate-600 transition hover:text-orange-700 ${focusRing}`}
                >
                  Sign in
                </Link>
              </li>
            </ul>
            <p className="mt-5 text-xs leading-relaxed text-slate-500">
              The recipe demo on this page uses pre-written sample recipes. Sign in to generate recipes with AI
              from your own ingredients.
            </p>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-orange-100 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} GourmetAI. All rights reserved.</p>
          <p>Built for home cooks who want dinner decided.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
