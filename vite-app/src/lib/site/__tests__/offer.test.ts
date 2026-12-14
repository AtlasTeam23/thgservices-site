import { afterEach, describe, expect, it, vi } from 'vitest';

import * as offer from '../offer';

/** Load the copy as it reads with the checker hidden or public. */
async function loadOffer(checkerLive: boolean) {
  vi.resetModules();
  vi.doMock('../../checker/config', async (importOriginal) => ({
    ...(await importOriginal<typeof import('../../checker/config')>()),
    CHECKER_LINKS_LIVE: checkerLive,
  }));
  return import('../offer');
}

afterEach(() => {
  vi.doUnmock('../../checker/config');
  vi.resetModules();
});

/** Every visitor-facing string in the offer copy, flattened. */
function allCopy(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(allCopy);
  if (value && typeof value === 'object') return Object.values(value).flatMap(allCopy);
  return [];
}

describe('offer copy', () => {
  it('answers every pain with a fix, in the same order', () => {
    expect(offer.PAINS).toHaveLength(6);
    expect(offer.FIXES).toHaveLength(offer.PAINS.length);
  });

  it('asks for a conversation while the checker is hidden', async () => {
    const hidden = await loadOffer(false);
    expect(hidden.PRIMARY_CTA).toEqual({ label: 'Fix my missed leads', href: '#contact' });
  });

  it('asks for the free website check once the checker is public', async () => {
    const live = await loadOffer(true);
    expect(live.PRIMARY_CTA).toEqual({
      label: 'Get my free website check',
      href: '/website-checker/',
    });
  });

  it('makes no promise that has not been decided: no prices, guarantees, trials or licensing', () => {
    const copy = allCopy(offer).join('\n');
    expect(copy).not.toMatch(/\blicensed?\b|guarantee|money.back|free trial|no contract|per month|\/mo\b/i);
    // The one dollar figure is the existing ad-spend claim from the Products section.
    expect(copy.match(/\$[\d,.]+\w*/g)).toEqual(['$80K']);
    // The one statistic is the cited lead-response study.
    expect(copy).not.toMatch(/\d+\s?%/);
    expect(offer.STAT.source).toMatch(/Lead Response Management Study/);
  });
});
