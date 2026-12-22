import { useEffect, useRef, useState } from 'react';

const shouldRevealImmediately = () => {
  if (typeof window === 'undefined') return true;
  if (typeof IntersectionObserver === 'undefined') return true;
  if (typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
};

/**
 * Reveal an element once when it scrolls into view. When the visitor prefers
 * reduced motion (or IntersectionObserver is unavailable), content starts
 * visible so nothing depends on animation.
 */
const useRevealOnScroll = ({ threshold = 0.12, rootMargin = '0px 0px -48px 0px' } = {}) => {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(shouldRevealImmediately);

  useEffect(() => {
    if (isVisible) return undefined;

    const node = ref.current;
    if (!node) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold, rootMargin }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible, threshold, rootMargin]);

  return { ref, isVisible };
};

export default useRevealOnScroll;
