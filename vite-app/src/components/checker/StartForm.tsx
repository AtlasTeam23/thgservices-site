import { useEffect, useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import * as copy from '../../lib/checker/copy';
import { INDUSTRIES, isProfile } from '../../lib/checker/config';
import type { Profile } from '../../lib/checker/types';

export type StartValues = { website: string; industry: Profile | ''; city: string };

type Props = {
  initial: StartValues;
  /** A message from a failed attempt (already worded for the visitor). */
  error?: string | null;
  onSubmit: (values: StartValues, honeypot: string) => void;
};

export default function StartForm({ initial, error, onSubmit }: Props) {
  const id = useId();
  const [website, setWebsite] = useState(initial.website);
  const [industry, setIndustry] = useState<Profile | ''>(initial.industry);
  const [city, setCity] = useState(initial.city);
  const [trap, setTrap] = useState('');
  const [industryError, setIndustryError] = useState(false);
  const siteRef = useRef<HTMLInputElement>(null);
  const industryRef = useRef<HTMLSelectElement>(null);

  // A message from a failed attempt belongs to the website field: go there.
  useEffect(() => {
    if (error) siteRef.current?.focus();
  }, [error]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!industry) {
      setIndustryError(true);
      industryRef.current?.focus();
      return;
    }
    setIndustryError(false);
    onSubmit({ website, industry, city }, trap);
  };

  return (
    <form className="ck-card ck-form" onSubmit={submit} noValidate>
      <div className="ck-field">
        <label htmlFor={`${id}-site`}>{copy.WEBSITE_LABEL}</label>
        <input
          id={`${id}-site`}
          ref={siteRef}
          name="website"
          type="text"
          inputMode="url"
          autoComplete="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder={copy.WEBSITE_PLACEHOLDER}
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : undefined}
          required
        />
        {error ? (
          <p id={`${id}-err`} className="ck-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>

      <div className="ck-field">
        <label htmlFor={`${id}-industry`}>{copy.INDUSTRY_LABEL}</label>
        <select
          id={`${id}-industry`}
          ref={industryRef}
          name="industry"
          value={industry}
          onChange={(e) => {
            const v = e.target.value;
            setIndustry(isProfile(v) ? v : '');
            setIndustryError(false);
          }}
          aria-invalid={industryError ? true : undefined}
          aria-describedby={industryError ? `${id}-ind-err` : undefined}
        >
          <option value="">{copy.INDUSTRY_PLACEHOLDER}</option>
          {INDUSTRIES.map((i) => (
            <option key={i.value} value={i.value}>
              {i.label}
            </option>
          ))}
        </select>
        {industryError ? (
          <p id={`${id}-ind-err`} className="ck-error" role="alert">
            {copy.INDUSTRY_REQUIRED}
          </p>
        ) : null}
      </div>

      <div className="ck-field">
        <label htmlFor={`${id}-city`}>{copy.CITY_LABEL}</label>
        <input
          id={`${id}-city`}
          name="city"
          type="text"
          autoComplete="postal-code"
          maxLength={60}
          value={city}
          onChange={(e) => setCity(e.target.value)}
          aria-describedby={`${id}-city-help`}
        />
        <p id={`${id}-city-help`} className="ck-help">
          {copy.CITY_HELP}
        </p>
      </div>

      <Honeypot value={trap} onChange={setTrap} />

      <button type="submit" className="ck-btn ck-btn--primary ck-btn--block">
        <Search size={18} aria-hidden="true" />
        {copy.CHECK_BUTTON}
      </button>
      <p className="ck-muted">{copy.START_SMALL_PRINT}</p>
    </form>
  );
}

/** The name the hidden field has in the page. The request sends its value as `company_website` (see api.ts). */
export const TRAP_FIELD_NAME = 'ck_extra';

/**
 * A field people never see. Bots that fill every input fill this one too.
 *
 * Its name and label are deliberately meaningless. Browsers and password managers fill off-screen fields,
 * and a name or label such as "company" gets a real visitor's company typed in for them when they autofill
 * their name, email and phone. The Worker would then treat that visitor as a bot and drop the lead.
 */
export function Honeypot({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="ck-trap" aria-hidden="true">
      <label>
        Leave this box empty
        <input
          type="text"
          name={TRAP_FIELD_NAME}
          tabIndex={-1}
          aria-hidden="true"
          autoComplete="off"
          data-1p-ignore="true"
          data-lpignore="true"
          data-bwignore="true"
          data-form-type="other"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      </label>
    </div>
  );
}
