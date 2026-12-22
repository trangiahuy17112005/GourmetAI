export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Smooth-scroll to a landing page section. Respects the sticky navbar via the
 * `scroll-mt-*` class on each section and falls back to an instant jump when
 * the visitor prefers reduced motion.
 */
export const scrollToSection = (id) => {
  if (typeof document === 'undefined' || !id) return;
  const target = document.getElementById(id);
  if (!target) return;

  target.scrollIntoView({
    behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    block: 'start'
  });

  if (window.history?.replaceState) {
    window.history.replaceState(null, '', `#${id}`);
  }
};
