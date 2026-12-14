import { CHECKER_LINKS_LIVE, CHECKER_PATH } from '../checker/config';

/**
 * The homepage copy that sells the offer: the pains a local business owner
 * already feels, the fix for each one, the three steps, and the questions that
 * stop people from getting in touch.
 *
 * Rules for editing this file:
 * - Every claim must already be true of what THG AI Services sells today.
 * - No prices, guarantees, customer names or results figures unless David has
 *   supplied them. The one results figure below is his own existing claim.
 */

export type Cta = { label: string; href: string };

/**
 * The one thing every section asks the visitor to do. It becomes the free
 * website check the moment the checker launches publicly (one constant,
 * lib/checker/config.ts); until then it leads to the contact form.
 */
export const PRIMARY_CTA: Cta = CHECKER_LINKS_LIVE
  ? { label: 'Get my free website check', href: CHECKER_PATH }
  : { label: 'Fix my missed leads', href: '#contact' };

export const HERO_EYEBROW = 'For local business owners · Woodstock, GA';
export const HERO_LINE_1 = ['Stop', 'losing', 'jobs'];
export const HERO_LINE_2 = ['to', 'missed', 'calls', 'and', 'slow', 'replies.'];
export const HERO_LEDE =
  'The customer who can’t reach you calls the next company on the list. We set up AI that answers your leads in seconds, day or night, lines up the appointment, and hands off to your team. Built by a 25-year operator who needed it in his own companies first.';
export const HERO_TRY_LABEL = 'Try the AI helper';
export const HERO_PROOF = ['Built by a 25-year, multi-state operator', 'Based in Woodstock, GA'];

export type Pain = { title: string; cost: string };

export const PAINS_EYEBROW = 'Sound familiar?';
export const PAINS_HEADING = 'You don’t have a lead problem. You have a follow-up problem.';
export const PAINS_INTRO =
  'The leads are already coming in. They slip away in the gap between when a customer reaches out and when somebody answers.';

export const PAINS: readonly Pain[] = [
  {
    title: 'The phone rings while you’re on a job.',
    cost: 'You call back two hours later. They already booked someone else.',
  },
  {
    title: 'Leads come in at 9 PM. Your reply goes out at 9 AM.',
    cost: 'By morning they have moved on.',
  },
  {
    title: 'Your website gets visits, not calls.',
    cost: 'People land, can’t get a quick answer, and leave without a word.',
  },
  {
    title: 'You pay for Google Ads and can’t say what they bring in.',
    cost: 'The bill shows up every month. Which ads turn into jobs is anyone’s guess.',
  },
  {
    title: 'Estimates in one app, customers in another, follow-ups in your head.',
    cost: 'Things slip. Quotes go out late, or never.',
  },
  {
    title: 'You answer messages at dinner and on Sundays.',
    cost: 'The business runs through your phone, so you never get to put it down.',
  },
];

/** The existing stat and its citation, unchanged from the old "Why we build" section. */
export const STAT = {
  figure: '21',
  text: 'More likely to qualify a lead when contacted within 5 minutes, compared to 30 minutes.',
  source: 'Lead Response Management Study · Oldroyd, MIT / InsideSales.com',
};
export const PAINS_CLOSE =
  'We hit these in our own companies first. Then we built the fix.';

export type Fix = {
  /** The leak this closes, in two or three words. */
  leak: string;
  title: string;
  body: string;
  /** Which product or service does the work. */
  tool: string;
  /** Optional action under the card. */
  action?: 'try-concierge' | 'leadquik';
};

export const FIXES_EYEBROW = 'What we set up for you';
export const FIXES_HEADING = 'Every leak gets a fix.';
export const FIXES_INTRO =
  'You don’t need another tool to learn. You need the leak closed. We sit down with you, see how your day runs, set up the right fix, and support it.';

export const FIXES: readonly Fix[] = [
  {
    leak: 'Missed calls',
    title: 'A text goes out the moment you miss a call.',
    body: 'The customer hears back while the phone is still in their hand, and can pick a time right there. After-hours calls get covered too.',
    tool: 'LeadQuik · Call handling',
  },
  {
    leak: 'Slow replies',
    title: 'Every new lead gets an answer in seconds.',
    body: 'Web forms, Google Ads leads and texts get a reply right away and an appointment time to choose. Your team steps in when a person is needed.',
    tool: 'LeadQuik',
    action: 'leadquik',
  },
  {
    leak: 'A silent website',
    title: 'A helper on your website that answers at 9 PM.',
    body: 'It answers common questions about your business, takes their name and number, and sets up a callback so your team follows up.',
    tool: 'AI Website Concierge',
    action: 'try-concierge',
  },
  {
    leak: 'Blind ad spend',
    title: 'Know which ads bring in jobs.',
    body: 'We audit your Google Ads with 15+ years of AdWords experience and set up tracking that works. With Blaze, our AI ad-spend agent, in some cases we’ve saved customers $80K a year while tripling return on ad spend.',
    tool: 'Google Ads · Blaze',
  },
  {
    leak: 'Too many tools',
    title: 'One app for leads, estimates, jobs and customers.',
    body: 'Conversations, estimating and project management live in one place, so nothing depends on your memory.',
    tool: 'LeadQuik CRM',
  },
  {
    leak: 'Nights and weekends',
    title: 'The office work stops following you home.',
    body: 'Inbox rules, automatic reports, bookkeeping cleanup, and dashboards that show margin and cash position in close to real time.',
    tool: 'Consulting',
  },
];

export type Step = { title: string; body: string };

export const STEPS_EYEBROW = 'How it works';
export const STEPS_HEADING = 'Three steps. You keep working the whole time.';
export const STEPS: readonly Step[] = [
  {
    title: 'Tell us where it hurts.',
    body: 'Send a message or call us. We ask how your day runs and where the leads are slipping.',
  },
  {
    title: 'We build the fix.',
    body: 'We pick the right mix of software and AI, set it up, and connect it to the tools you already use.',
  },
  {
    title: 'Leads get answered while you work.',
    body: 'New leads hear back in seconds. Your team steps in when a person is needed.',
  },
];

export type Faq = { q: string; a: string };

export const FAQ_EYEBROW = 'Before you ask';
export const FAQ_HEADING = 'Straight answers.';
export const FAQS: readonly Faq[] = [
  {
    q: 'What does it cost, and how long does it take?',
    a: 'Every job is different, so there is no price list and no set timeline. Both depend on how your leads come in today and which fixes you need. Tell us where it hurts and we’ll walk through it with you.',
  },
  {
    q: 'What happens when the AI can’t answer something?',
    a: 'It takes the customer’s name, number and what they need, and sets up a callback so your team follows up. AI handles the first touch. A person is the backup.',
  },
  {
    q: 'Do I have to replace the tools I already use?',
    a: 'Not always. We start with how your day runs today, then pick the right mix of software, scripts and AI. Sometimes that is LeadQuik. Sometimes it is connecting what you already have.',
  },
  {
    q: 'Is this only for contractors?',
    a: 'No. LeadQuik is one app for service, professional, and retail businesses. If you have leads, calls and paperwork to keep up with, the same fixes apply.',
  },
  {
    q: 'Where are you?',
    a: 'Woodstock, Georgia. We help local businesses across Cherokee County and metro Atlanta.',
  },
];
