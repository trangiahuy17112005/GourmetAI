import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../../context/auth-context';
import { scrollToSection } from '../../utils/scrollToSection';

const NAV_LINKS = [
  { id: 'features', label: 'Features' },
  { id: 'demo', label: 'AI Kitchen' },
  { id: 'how-it-works', label: 'How it works' },
  { id: 'community', label: 'Community' },
  { id: 'faq', label: 'FAQ' }
];

const focusRing =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 focus-visible:ring-offset-2';

const Navbar = () => {
  const { isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const onKeyDown = (event) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const handleAnchor = (event, id) => {
    event.preventDefault();
    setMenuOpen(false);
    scrollToSection(id);
  };

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-300 ${
        scrolled || menuOpen
          ? 'border-b border-orange-100/80 bg-white/90 shadow-sm shadow-orange-900/5 backdrop-blur-md'
          : 'border-b border-transparent bg-[#FFFBF5]/80 backdrop-blur-sm'
      }`}
    >
      <nav
        aria-label="Main navigation"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:h-18 lg:px-8"
      >
        <a
          href="#top"
          onClick={(event) => {
            event.preventDefault();
            setMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
            if (window.history?.replaceState) {
              window.history.replaceState(null, '', window.location.pathname);
            }
          }}
          className={`flex shrink-0 items-center rounded-lg ${focusRing}`}
          aria-label="GourmetAI — back to top"
        >
          <img
            src="/gourmetai-logo.png"
            alt="GourmetAI"
            width="640"
            height="207"
            className="h-8 w-auto sm:h-9"
          />
        </a>

        {/* Desktop links */}
        <div className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.id}
              href={`#${link.id}`}
              onClick={(event) => handleAnchor(event, link.id)}
              className={`rounded-lg px-3.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-orange-50 hover:text-orange-700 ${focusRing}`}
            >
              {link.label}
            </a>
          ))}
        </div>

        {/* Desktop actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          {isAuthenticated ? (
            <Link
              to="/"
              className={`inline-flex items-center justify-center rounded-xl bg-orange-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-700/20 transition hover:bg-orange-800 active:scale-[0.98] ${focusRing}`}
            >
              Go to Dashboard
            </Link>
          ) : (
            <>
              <Link
                to="/login"
                className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-orange-50 hover:text-orange-700 ${focusRing}`}
              >
                Sign in
              </Link>
              <a
                href="#demo"
                onClick={(event) => handleAnchor(event, 'demo')}
                className={`inline-flex items-center justify-center rounded-xl bg-orange-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-orange-700/20 transition hover:bg-orange-800 active:scale-[0.98] ${focusRing}`}
              >
                Try the demo
              </a>
            </>
          )}
        </div>

        {/* Mobile toggle */}
        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border border-orange-200 bg-white text-slate-700 transition hover:bg-orange-50 lg:hidden ${focusRing}`}
        >
          {menuOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
        </button>
      </nav>

      {/* Mobile menu */}
      {menuOpen && (
        <div
          id="landing-mobile-menu"
          className="border-t border-orange-100 bg-white px-4 pb-5 pt-3 shadow-lg shadow-orange-900/5 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <a
                key={link.id}
                href={`#${link.id}`}
                onClick={(event) => handleAnchor(event, link.id)}
                className={`rounded-xl px-3 py-2.5 text-base font-medium text-slate-700 transition hover:bg-orange-50 hover:text-orange-700 ${focusRing}`}
              >
                {link.label}
              </a>
            ))}
          </div>
          <div className="mt-4 flex flex-col gap-2 border-t border-orange-100 pt-4">
            {isAuthenticated ? (
              <Link
                to="/"
                onClick={() => setMenuOpen(false)}
                className={`inline-flex items-center justify-center rounded-xl bg-orange-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-800 ${focusRing}`}
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <a
                  href="#demo"
                  onClick={(event) => handleAnchor(event, 'demo')}
                  className={`inline-flex items-center justify-center rounded-xl bg-orange-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-orange-800 ${focusRing}`}
                >
                  Try the demo
                </a>
                <Link
                  to="/login"
                  onClick={() => setMenuOpen(false)}
                  className={`inline-flex items-center justify-center rounded-xl border border-orange-200 bg-white px-4 py-3 text-sm font-semibold text-orange-800 transition hover:bg-orange-50 ${focusRing}`}
                >
                  Sign in
                </Link>
                <Link
                  to="/signup"
                  onClick={() => setMenuOpen(false)}
                  className={`inline-flex items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-orange-50 ${focusRing}`}
                >
                  Create free account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
