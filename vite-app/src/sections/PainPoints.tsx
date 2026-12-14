import { useRef } from 'react';

import { useReveal } from '../hooks/useReveal';
import {
  PAINS,
  PAINS_CLOSE,
  PAINS_EYEBROW,
  PAINS_HEADING,
  PAINS_INTRO,
  STAT,
} from '../lib/site/offer';
import OfferActions from './OfferActions';
import './offer.css';

/** The problems a local business owner already feels, in their own words. */
export default function PainPoints() {
  const sectionRef = useRef<HTMLElement>(null);
  useReveal(sectionRef);

  return (
    <section ref={sectionRef} id="why" className="ofr" aria-labelledby="why-heading">
      <div aria-hidden className="ofr-glow right" />
      <div className="ofr-inner">
        <span data-reveal className="font-mono-label ofr-eyebrow">
          {PAINS_EYEBROW}
        </span>
        <h2 data-reveal id="why-heading" className="font-heading-xl ofr-heading">
          {PAINS_HEADING}
        </h2>
        <p data-reveal className="ofr-intro">
          {PAINS_INTRO}
        </p>

        <ul className="ofr-pains" role="list">
          {PAINS.map((pain, i) => (
            <li data-reveal className="ofr-pain" key={pain.title}>
              <span className="ofr-pain-num" aria-hidden>
                {String(i + 1).padStart(2, '0')}
              </span>
              <h3>{pain.title}</h3>
              <p>{pain.cost}</p>
            </li>
          ))}
        </ul>

        <div className="ofr-band">
          <div data-reveal className="ofr-band-photo">
            <img
              src="/photos/problem-phone-handoff.jpg"
              alt="A woman on a phone call in the foreground, a colleague typing on a laptop behind her"
              loading="lazy"
              width={1600}
              height={900}
            />
          </div>
          <div data-reveal className="ofr-stat">
            <div className="ofr-stat-figure">
              {STAT.figure}
              <span>×</span>
            </div>
            <p className="ofr-stat-text">{STAT.text}</p>
            <div className="ofr-stat-source">{STAT.source}</div>
            <p className="ofr-close">{PAINS_CLOSE}</p>
          </div>
        </div>

        <OfferActions idPrefix="why" />
      </div>
    </section>
  );
}
