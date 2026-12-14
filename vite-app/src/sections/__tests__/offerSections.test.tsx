import { describe, expect, it } from 'vitest';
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
