import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import PainPoints from '../PainPoints';
import Fixes from '../Fixes';
import HowItWorks from '../HowItWorks';
import Faq from '../Faq';
import { FAQS, FIXES, PAINS, STAT, STEPS } from '../../lib/site/offer';

describe('pain-point sections', () => {
  it('lists every pain with its cost, and the cited stat', () => {
    render(<PainPoints />);
    const section = screen.getByRole('region', { name: /follow-up problem/i });
    expect(section).toHaveAttribute('id', 'why');
    for (const pain of PAINS) {
      expect(within(section).getByRole('heading', { level: 3, name: pain.title })).toBeInTheDocument();
      expect(within(section).getByText(pain.cost)).toBeInTheDocument();
    }
    expect(within(section).getByText(STAT.source)).toBeInTheDocument();
  });

  it('lists a fix for every leak', () => {
    render(<Fixes />);
    const section = screen.getByRole('region', { name: /every leak gets a fix/i });
    expect(section).toHaveAttribute('id', 'fixes');
    expect(within(section).getAllByRole('listitem')).toHaveLength(FIXES.length);
    for (const fix of FIXES) {
      expect(within(section).getByRole('heading', { level: 3, name: fix.title })).toBeInTheDocument();
    }
  });

  it('shows the three steps in order', () => {
    render(<HowItWorks />);
    const section = screen.getByRole('region', { name: /three steps/i });
    expect(section).toHaveAttribute('id', 'how');
    const steps = within(section).getAllByRole('listitem');
    expect(steps.map((li) => within(li).getByRole('heading', { level: 3 }).textContent)).toEqual(
      STEPS.map((s) => s.title)
    );
  });

  it('keeps every answer in the page, behind its question', () => {
    render(<Faq />);
    const section = screen.getByRole('region', { name: /straight answers/i });
    expect(section).toHaveAttribute('id', 'faq');
    for (const faq of FAQS) {
      const summary = within(section).getByText(faq.q);
      expect(summary.tagName).toBe('SUMMARY');
      expect(summary.closest('details')).toHaveTextContent(faq.a);
    }
  });
});

/**
 * Click and report whether the page's own handler cancelled the link. Read on
 * <body>, after React's handler and before the test setup swallows navigation.
 */
function clickAndReadCancelled(el: HTMLElement): boolean {
  let cancelled = false;
  document.body.addEventListener('click', (e) => (cancelled = e.defaultPrevented), { once: true });
  el.click();
  return cancelled;
}

describe('the main button', () => {
  afterEach(() => {
    vi.doUnmock('../../lib/checker/config');
    vi.doUnmock('../../components/concierge');
    vi.resetModules();
  });

  it('scrolls to the contact form while the checker is hidden', () => {
    const { container } = render(<PainPoints />);
    const cta = container.querySelector<HTMLAnchorElement>('[data-cta-id="why_primary"]')!;
    expect(cta).toHaveAttribute('href', '#contact');
    expect(cta).toHaveTextContent('Fix my missed leads');
    // The section scrolls there itself, so the browser's own jump is cancelled.
    expect(clickAndReadCancelled(cta)).toBe(true);
  });

  it('is an ordinary link to the checker once the checker is public', async () => {
    vi.resetModules();
    vi.doMock('../../lib/checker/config', async (importOriginal) => ({
      ...(await importOriginal<typeof import('../../lib/checker/config')>()),
      CHECKER_LINKS_LIVE: true,
    }));
    const { default: LivePainPoints } = await import('../PainPoints');
    const { default: LiveHero } = await import('../Hero');

    const pains = render(<LivePainPoints />);
    const cta = pains.container.querySelector<HTMLAnchorElement>('[data-cta-id="why_primary"]')!;
    expect(cta).toHaveAttribute('href', '/website-checker/');
    expect(cta).toHaveTextContent('Get my free website check');
    expect(clickAndReadCancelled(cta)).toBe(false);
    pains.unmount();

    const hero = render(<LiveHero />);
    const heroCta = hero.container.querySelector<HTMLAnchorElement>('[data-cta-id="hero_primary"]')!;
    expect(heroCta).toHaveAttribute('href', '/website-checker/');
    expect(clickAndReadCancelled(heroCta)).toBe(false);
  });
});

describe('a build with no chat to open', () => {
  afterEach(() => {
    vi.doUnmock('../../components/concierge');
    vi.resetModules();
  });

  it('offers the phone in the hero and drops the "Try it now" link', async () => {
    vi.resetModules();
    vi.doMock('../../components/concierge', () => ({
      isConciergeEnabled: () => false,
      openConcierge: vi.fn(),
    }));
    const { default: QuietHero } = await import('../Hero');
    const { default: QuietFixes } = await import('../Fixes');

    const hero = render(<QuietHero />);
    expect(hero.container.querySelector('[data-cta-id="hero_try"]')).toBeNull();
    const phone = hero.container.querySelector<HTMLAnchorElement>('.actions a[href^="tel:"]');
    expect(phone).toHaveAttribute('href', 'tel:+18665197993');
    expect(phone).toHaveTextContent('Call (866) 519-7993');
    hero.unmount();

    const fixes = render(<QuietFixes />);
    expect(fixes.container.querySelector('[data-cta-id="fixes_try"]')).toBeNull();
    // The other card link is unaffected.
    expect(fixes.container.querySelector('[data-cta-id="fixes_leadquik"]')).not.toBeNull();
  });
});
