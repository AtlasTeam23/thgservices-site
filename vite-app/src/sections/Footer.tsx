import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import BrandLogo from '../components/BrandLogo';
import { CHECKER_LINKS_LIVE, CHECKER_LINK_LABEL, CHECKER_PATH } from '../lib/checker/config';

gsap.registerPlugin(ScrollTrigger);

const navLinks = [
  { label: 'The fix', anchor: '#fixes' },
  { label: 'How it works', anchor: '#how' },
  { label: 'Services', anchor: '#consulting' },
  { label: 'About', anchor: '#about' },
  { label: 'Products', anchor: '#products' },
  { label: 'Contact', anchor: '#contact' },
  // Shown only once the checker launches publicly (one constant, lib/checker/config.ts).
  ...(CHECKER_LINKS_LIVE ? [{ label: CHECKER_LINK_LABEL, anchor: CHECKER_PATH }] : []),
];

export default function Footer() {
  const footerRef = useRef<HTMLElement>(null);
  const colsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const cols = colsRef.current;
    if (!footer || !cols) return;

    const colElements = cols.querySelectorAll<HTMLElement>('.footer-col');

    const st = ScrollTrigger.create({
      trigger: footer,
      start: 'top 90%',
      onEnter: () => {
        gsap.fromTo(
          colElements,
          { opacity: 0, y: 20 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.1,
            ease: 'power3.out',
          }
        );
      },
      once: true,
    });

    return () => st.kill();
  }, []);

  const linkBase: React.CSSProperties = {
    display: 'block',
    fontFamily: "'Outfit', sans-serif",
    fontSize: '16px',
    fontWeight: 400,
    color: '#FFFFFF',
    opacity: 0.7,
    textDecoration: 'none',
    lineHeight: 2.2,
    transition: 'opacity 0.3s ease',
  };

  return (
    <footer
      ref={footerRef}
      style={{
        width: '100%',
        backgroundColor: 'var(--thg-bg-footer)',
        transition: 'background-color 0.3s ease',
        // Extra bottom room (56px) so the fixed chat bubble (56px + 16px inset) never
        // sits on top of the Privacy / Terms links when the page is scrolled to the end.
        padding:
          '80px clamp(24px, 5vw, 80px) calc(96px + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
        <div
          ref={colsRef}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '48px',
          }}
        >
          {/* Brand */}
          <div className="footer-col" style={{ opacity: 0 }}>
            <div style={{ marginBottom: '14px' }}>
              {/* Footer stays dark in both themes — always use the dark-bg logo variant */}
              <BrandLogo size={88} alt="THG AI Services" variant="transparent" />
            </div>
            <div
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: '13px',
                fontWeight: 500,
                color: 'rgba(255, 255, 255, 0.55)',
                letterSpacing: '0.02em',
                marginBottom: '8px',
              }}
            >
              THG Services, LLC
            </div>
            <div
              className="font-mono-label"
              style={{ color: 'rgba(255, 255, 255, 0.4)' }}
            >
              Software · Woodstock, GA
            </div>
            <div
              style={{
                marginTop: '24px',
                fontFamily: "'Outfit', sans-serif",
                fontSize: '13px',
                color: 'rgba(255,255,255,0.4)',
                lineHeight: 1.7,
              }}
            >
              Based in Woodstock, GA<br />
              D-U-N-S 12-981-2006
            </div>
          </div>

          {/* Navigation */}
          <div className="footer-col" style={{ opacity: 0 }}>
            <div
              className="font-label"
              style={{
                color: 'rgba(255, 255, 255, 0.4)',
                marginBottom: '20px',
              }}
            >
              Navigation
            </div>
            {navLinks.map((link) => (
              <a
                key={link.label}
                href={link.anchor}
                onClick={(e) => {
                  // A real page link (the website checker) navigates normally.
                  if (!link.anchor.startsWith('#')) return;
                  e.preventDefault();
                  document.querySelector(link.anchor)?.scrollIntoView({ behavior: 'smooth' });
                }}
                style={linkBase}
                onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
                onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '0.7'; }}
              >
                {link.label}
              </a>
            ))}
          </div>

          {/* Legal */}
          <div className="footer-col" style={{ opacity: 0 }}>
            <div
              className="font-label"
              style={{
                color: 'rgba(255, 255, 255, 0.4)',
                marginBottom: '20px',
              }}
            >
              Legal
            </div>
            <a href="/privacy.html" style={linkBase}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '0.7'; }}>
              Privacy Policy
            </a>
            <a href="/privacy.html#sms-consent" style={linkBase}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '0.7'; }}>
              SMS / Mobile Privacy
            </a>
            <a href="/terms.html" style={linkBase}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '0.7'; }}>
              Terms of Service
            </a>
            <a href="/terms.html#sms-terms" style={linkBase}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '0.7'; }}>
              SMS Program Terms
            </a>
            <a href="https://g.page/r/CUWk6o39bFvcEBI/review"
              target="_blank" rel="noopener noreferrer"
              aria-label="Review us on Google (opens in a new tab)"
              style={linkBase}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.opacity = '1'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.opacity = '0.7'; }}>
              Review us on Google
            </a>
          </div>

        </div>

        {/* Bottom row */}
        <div
          style={{
            marginTop: '64px',
            paddingTop: '24px',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
          }}
        >
          <span
            style={{
              fontFamily: "'Outfit', sans-serif",
              fontSize: '14px',
              fontWeight: 400,
              color: 'rgba(255, 255, 255, 0.3)',
            }}
          >
            © {new Date().getFullYear()} THG Services, LLC. All rights reserved.
          </span>
          <div>
            <a
              href="/privacy.html"
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: '14px',
                fontWeight: 400,
                color: 'rgba(255, 255, 255, 0.3)',
                textDecoration: 'none',
                transition: 'color 0.3s ease',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.6)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.3)'; }}
            >
              Privacy
            </a>
            <span style={{ color: 'rgba(255, 255, 255, 0.3)', margin: '0 8px' }}>·</span>
            <a
              href="/terms.html"
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: '14px',
                fontWeight: 400,
                color: 'rgba(255, 255, 255, 0.3)',
                textDecoration: 'none',
                transition: 'color 0.3s ease',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.6)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.3)'; }}
            >
              Terms
            </a>
            <span style={{ color: 'rgba(255, 255, 255, 0.3)', margin: '0 8px' }}>·</span>
            <a
              href="https://g.page/r/CUWk6o39bFvcEBI/review"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Review us on Google (opens in a new tab)"
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: '14px',
                fontWeight: 400,
                color: 'rgba(255, 255, 255, 0.3)',
                textDecoration: 'none',
                transition: 'color 0.3s ease',
              }}
              onMouseEnter={(e) => { (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.6)'; }}
              onMouseLeave={(e) => { (e.target as HTMLElement).style.color = 'rgba(255, 255, 255, 0.3)'; }}
            >
              Review us on Google
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
