import { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

/**
 * Fade a section's [data-reveal] children up the first time it scrolls into
 * view. The hidden state is applied here, in the effect, so the content stays
 * visible if scripts never run or the visitor prefers reduced motion.
 */
export function useReveal(sectionRef: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;

    const items = Array.from(section.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (items.length === 0) return;

    gsap.set(items, { opacity: 0, y: 24 });
    const trigger = ScrollTrigger.create({
      trigger: section,
      start: 'top 80%',
      once: true,
      onEnter: () => {
        gsap.to(items, { opacity: 1, y: 0, duration: 0.7, stagger: 0.06, ease: 'power3.out' });
      },
    });

    return () => {
      trigger.kill();
      gsap.set(items, { clearProps: 'opacity,transform' });
    };
  }, [sectionRef]);
}
