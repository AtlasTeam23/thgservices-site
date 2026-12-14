import { useRef } from 'react';

import { useReveal } from '../hooks/useReveal';
import { FAQS, FAQ_EYEBROW, FAQ_HEADING } from '../lib/site/offer';
import './offer.css';

/** The questions that stop an owner from getting in touch, answered plainly. */
export default function Faq() {
  const sectionRef = useRef<HTMLElement>(null);
  useReveal(sectionRef);

  return (
    <section ref={sectionRef} id="faq" className="ofr ofr-page" aria-labelledby="faq-heading">
      <div className="ofr-inner">
        <span data-reveal className="font-mono-label ofr-eyebrow">
          {FAQ_EYEBROW}
        </span>
        <h2 data-reveal id="faq-heading" className="font-heading-xl ofr-heading">
          {FAQ_HEADING}
        </h2>

        <div data-reveal className="ofr-faq">
          {FAQS.map((faq) => (
            <details key={faq.q}>
              <summary>{faq.q}</summary>
              <p>{faq.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
