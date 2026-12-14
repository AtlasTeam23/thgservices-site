import { describe, expect, it } from 'vitest';
import wranglerText from '../wrangler.jsonc?raw';

// The deployed settings live in wrangler.jsonc, but the test suite overrides LLM_PROVIDER to
// "mock" (vitest.config.ts), so nothing else would notice if the committed file said "mock".

/** Parses JSONC: removes // and /* *\/ comments outside strings, and trailing commas. */
const parseJsonc = (text: string): Record<string, any> => {
  let out = '';
  let inString = false;
  let escaped = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    const next = text[i + 1];
    if (inString) {
      out += ch;
      if (escaped) escaped = false;
      else if (ch === '\\') escaped = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') {
      inString = true;
      out += ch;
    } else if (ch === '/' && next === '/') {
      while (i < text.length && text[i] !== '\n') i += 1;
      out += '\n';
    } else if (ch === '/' && next === '*') {
      i += 2;
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i += 1;
      i += 1;
    } else {
      out += ch;
    }
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
};

const config = parseJsonc(wranglerText);

describe('wrangler.jsonc', () => {
  it('parses, and the parser handles the comments in it', () => {
    expect(config.name).toBe('thg-concierge');
    expect(parseJsonc('{ // note\n "a": "x//y", /* c */ "b": [1, 2,], }')).toEqual({ a: 'x//y', b: [1, 2] });
  });

  it('ships with the ElevenLabs voice that was chosen by listening, not a guessed id', () => {
    expect(config.vars.VOICE_TTS).toBe('elevenlabs');
    // "Matilda - Knowledgable, Professional", picked from `npm run eleven:voices` on 2026-11-04.
    expect(config.vars.VOICE_ELEVEN_VOICE_ID).toBe('XrExE9yKIg1WjnnlVkGX');
    expect(config.vars.VOICE_ELEVEN_VOICE_ID).toMatch(/^[A-Za-z0-9]{20}$/); // the shape elevenConfig() accepts
  });

  it('deploys with the real provider and the contracted model, not the test mock', () => {
    expect(config.vars.LLM_PROVIDER).toBe('anthropic');
    expect(config.vars.MODEL).toBe('claude-haiku-5-5');
  });

  it('carries the contracted public vars', () => {
    expect(config.vars).toMatchObject({
      DAILY_LLM_CAP: '2000',
      LEAD_TO_EMAIL: 'developer@leadquik.com',
      LEAD_FROM_EMAIL: 'THG AI Services <concierge@leadquik.com>',
    });
    expect(config.vars.ALLOWED_ORIGINS.split(',')).toEqual([
      'https://thgservices.io',
      'https://www.thgservices.io',
      'http://localhost:3000',
      'http://localhost:4173',
    ]);
    expect(config.vars.RATE_SALT).toMatch(/^[0-9a-f]{32}$/);
  });

  it('binds Workers AI as AI, for speech-to-text and the optional premium voice', () => {
    expect(config.ai).toEqual({ binding: 'AI', remote: true });
  });

  it('carries the contracted voice vars: ElevenLabs Flash, small per-visitor and daily budgets', () => {
    expect(config.vars).toMatchObject({
      VOICE_TTS: 'elevenlabs',
      VOICE_TTS_MODEL: 'aura-1',
      VOICE_SPEAKER: 'asteria',
      VOICE_ELEVEN_VOICE_ID: 'XrExE9yKIg1WjnnlVkGX',
      VOICE_ELEVEN_MODEL: 'eleven_flash_v2_5',
      VOICE_ELEVEN_FORMAT: 'mp3_22050_32',
      VOICE_TTS_PER_IP_PER_DAY: '5',
      VOICE_TTS_BONUS: '5',
      VOICE_DAILY_STT_SECONDS: '0', // voice input is off; spoken replies and the greeting stay
      VOICE_SESSION_SECONDS: '180',
      VOICE_DAILY_TTS_CHARS: '50000',
    });
  });

  it('requires Turnstile on the website checker routes', () => {
    expect(config.vars.CHECKER_REQUIRE_TURNSTILE).toBe('true');
  });

  it('carries the checker budgets: 50 emails and 5000 saved-report reads a day', () => {
    expect(config.vars.CHECKER_DAILY_EMAILS).toBe('50');
    expect(config.vars.CHECKER_DAILY_REPORTS).toBe('5000');
  });

  it('never puts a secret in the committed vars', () => {
    for (const secret of ['LLM_API_KEY', 'RESEND_API_KEY', 'TURNSTILE_SECRET_KEY', 'LEADQUIK_WEBHOOK_URL', 'ELEVENLABS_API_KEY']) {
      expect(config.vars, secret).not.toHaveProperty(secret);
    }
    expect(JSON.stringify(config.vars)).not.toMatch(/sk-ant|re_[A-Za-z0-9]{16}|whsec_|sk_[a-f0-9]{20}/);
  });

  it('binds the SQLite-backed Limiter Durable Object', () => {
    expect(config.durable_objects.bindings).toEqual([{ name: 'LIMITER', class_name: 'Limiter' }]);
    expect(config.migrations).toEqual([{ tag: 'v1', new_sqlite_classes: ['Limiter'] }]);
  });

  it('enables nodejs_compat and imports markdown as text', () => {
    expect(config.compatibility_flags).toContain('nodejs_compat');
    expect(config.rules).toEqual([{ type: 'Text', globs: ['**/*.md'], fallthrough: true }]);
  });

  it('keeps application logs but turns off per-request invocation logs, which record client IPs', () => {
    expect(config.observability.enabled).toBe(true);
    expect(config.observability.logs).toMatchObject({ enabled: true, invocation_logs: false });
  });
});
