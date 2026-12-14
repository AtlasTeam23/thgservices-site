import { useLayoutEffect, type RefObject } from 'react';

/**
 * Fade a section's [data-reveal] children up the first time it scrolls into
 * view. The hidden state is a class this hook adds before the first paint, so
 * the content stays visible when scripts do not run, when the browser has no
 * IntersectionObserver, and when the visitor prefers reduced motion. The fade
 * itself is CSS (the "Scroll-in fade" rules in sections/offer.css).
 */
export function useReveal(sectionRef: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver !== 'function') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const items = Array.from(section.querySelectorAll<HTMLElement>('[data-reveal]'));
    // Each item starts a beat after the one before it.
    items.forEach((item, i) => item.style.setProperty('--reveal-i', String(i)));
    section.classList.add('reveal-ready');

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        section.classList.add('reveal-in');
        observer.disconnect();
      },
      // Wait until the section is a little way into the screen.
      { rootMargin: '0px 0px -15% 0px' }
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
      section.classList.remove('reveal-ready', 'reveal-in');
      items.forEach((item) => item.style.removeProperty('--reveal-i'));
    };
  }, [sectionRef]);
}
