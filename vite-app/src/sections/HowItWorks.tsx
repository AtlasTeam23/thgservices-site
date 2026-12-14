import { useRef } from 'react';

import { useReveal } from '../hooks/useReveal';
import { STEPS, STEPS_EYEBROW, STEPS_HEADING } from '../lib/site/offer';
import OfferActions from './OfferActions';
import './offer.css';

/** Three steps from "it hurts" to "leads get answered". */
export default function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  useReveal(sectionRef);

  return (
    <section ref={sectionRef} id="how" className="ofr" aria-labelledby="how-heading">
      <div className="ofr-inner">
        <span data-reveal className="font-mono-label ofr-eyebrow">
          {STEPS_EYEBROW}
        </span>
        <h2 data-reveal id="how-heading" className="font-heading-xl ofr-heading">
          {STEPS_HEADING}
        </h2>

        <ol className="ofr-steps" role="list">
          {STEPS.map((step) => (
            <li data-reveal className="ofr-step" key={step.title}>
              <h3>{step.title}</h3>
              <p>{step.body}</p>
            </li>
          ))}
        </ol>

        <OfferActions idPrefix="how" />
      </div>
    </section>
  );
}
