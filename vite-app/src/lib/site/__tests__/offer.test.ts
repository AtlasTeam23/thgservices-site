import { describe, expect, it } from 'vitest';

import { CHECKER_LINKS_LIVE, CHECKER_PATH } from '../../checker/config';
import * as offer from '../offer';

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

  it('asks for the free website check only once the checker is public', () => {
    expect(offer.PRIMARY_CTA.href).toBe(CHECKER_LINKS_LIVE ? CHECKER_PATH : '#contact');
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
