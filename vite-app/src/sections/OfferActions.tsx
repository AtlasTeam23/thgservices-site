import type { MouseEvent } from 'react';

import { PHONE_DISPLAY, PHONE_HREF } from '../components/concierge/copy';
import { PRIMARY_CTA } from '../lib/site/offer';

type Props = {
  /** Prefix for the analytics id, e.g. "why" gives why_primary. */
  idPrefix: string;
};

/** Scroll to an on-page target the same way the other sections' buttons do. */
const scrollToHash = (e: MouseEvent<HTMLAnchorElement>) => {
  const href = e.currentTarget.getAttribute('href') ?? '';
  if (!href.startsWith('#')) return;
  e.preventDefault();
  document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
};

/** The same two actions under every pain-point section: the main ask, and the phone. */
export default function OfferActions({ idPrefix }: Props) {
  return (
    <div data-reveal className="ofr-actions">
      <a
        className="ofr-btn primary"
        href={PRIMARY_CTA.href}
        onClick={scrollToHash}
        data-cta-id={`${idPrefix}_primary`}
        data-cta-label={PRIMARY_CTA.label}
      >
        {PRIMARY_CTA.label} →
      </a>
      {/* Phone taps are tracked on their own (phone_call_click), so no CTA id here. */}
      <a className="ofr-btn ghost" href={PHONE_HREF}>
        Call {PHONE_DISPLAY}
      </a>
    </div>
  );
}
