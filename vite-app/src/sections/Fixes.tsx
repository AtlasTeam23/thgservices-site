import { useRef } from 'react';

import { isConciergeEnabled } from '../components/concierge';
import { useReveal } from '../hooks/useReveal';
import { FIXES, FIXES_EYEBROW, FIXES_HEADING, FIXES_INTRO, type Fix } from '../lib/site/offer';
import { openTryChat } from '../lib/site/tryChat';
import OfferActions from './OfferActions';
import './offer.css';

function FixAction({ action }: { action: NonNullable<Fix['action']> }) {
  if (action === 'try-concierge') {
    // A production build with no chat Worker has nothing to open.
    if (!isConciergeEnabled()) return null;
    return (
      <button
        type="button"
        className="ofr-link"
        onClick={openTryChat}
        data-cta-id="fixes_try"
        data-cta-label="Try it now"
      >
        Try it now →
      </button>
    );
  }
  return (
    <a
      className="ofr-link"
      href="https://leadquik.com"
      target="_blank"
      rel="noopener noreferrer"
      data-cta-id="fixes_leadquik"
      data-cta-label="See LeadQuik"
    >
      See LeadQuik →
    </a>
  );
}

/** One fix for each pain in PainPoints, in the same order. */
export default function Fixes() {
  const sectionRef = useRef<HTMLElement>(null);
  useReveal(sectionRef);

  return (
    <section ref={sectionRef} id="fixes" className="ofr ofr-page" aria-labelledby="fixes-heading">
      <div aria-hidden className="ofr-glow left" />
      <div className="ofr-inner">
        <span data-reveal className="font-mono-label ofr-eyebrow">
          {FIXES_EYEBROW}
        </span>
        <h2 data-reveal id="fixes-heading" className="font-heading-xl ofr-heading">
          {FIXES_HEADING}
        </h2>
        <p data-reveal className="ofr-intro">
          {FIXES_INTRO}
        </p>

        <ul className="ofr-fixes" role="list">
          {FIXES.map((fix) => (
            <li data-reveal className="ofr-fix" key={fix.leak}>
              <span className="ofr-fix-leak">
                Fixes <b>{fix.leak}</b>
              </span>
              <h3>{fix.title}</h3>
              <p>{fix.body}</p>
              <div className="ofr-fix-foot">
                <span className="ofr-fix-tool">{fix.tool}</span>
                {fix.action ? <FixAction action={fix.action} /> : null}
              </div>
            </li>
          ))}
        </ul>

        <OfferActions idPrefix="fixes" />
      </div>
    </section>
  );
}
