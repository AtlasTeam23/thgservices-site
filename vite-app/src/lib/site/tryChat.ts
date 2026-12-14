import { openConcierge } from '../../components/concierge';

/**
 * Open the chat with the "Try the AI Concierge" walkthrough, the same request
 * the AI Concierge section's "Try it now" button sends.
 */
export const openTryChat = (): void =>
  openConcierge({ source: 'section_cta', quickReply: 'Try the AI Concierge' });
