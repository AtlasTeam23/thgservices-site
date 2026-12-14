import { useEffect, useRef, useState } from 'react';
import BrandLogo from './BrandLogo';
import ThemeToggle from './ThemeToggle';
import { useIsMobile } from '../hooks/use-mobile';
import { CHECKER_LINKS_LIVE, CHECKER_LINK_LABEL, CHECKER_PATH } from '../lib/checker/config';

const navLinks = [
  { label: 'Problems', href: '#why' },
  { label: 'The fix', href: '#fixes' },
  { label: 'How it works', href: '#how' },
  { label: 'Services', href: '#consulting' },
  { label: 'About', href: '#about' },
  { label: 'Products', href: '#products' },
  { label: 'Contact', href: '#contact' },
  // Shown only once the checker launches publicly (one constant, lib/checker/config.ts).
  ...(CHECKER_LINKS_LIVE ? [{ label: CHECKER_LINK_LABEL, href: CHECKER_PATH }] : []),
];

export default function Navigation() {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const isMobile = useIsMobile();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > window.innerHeight * 0.5);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleNavClick = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    // A real page link (the website checker) navigates normally.
    if (!href.startsWith('#')) return;
    e.preventDefault();
    const el = document.querySelector(href);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
    setMenuOpen(false);
  };

  return (
    <>
      <nav
        ref={navRef}
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          width: '100%',
          height: '88px',
          zIndex: 100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 clamp(20px, 5vw, 80px)',
          transition: 'background-color 0.4s ease, backdrop-filter 0.4s ease, border-color 0.4s ease',
          backgroundColor: 'var(--thg-nav-bg)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          borderBottom: scrolled
            ? '1px solid var(--thg-border-subtle)'
            : '1px solid var(--thg-border-faint)',
        }}
      >
        {/* Brand — THG AI Services wordmark (image contains both logotype and subtitle) */}
        <BrandLogo
          size={isMobile ? 60 : 72}
          href="#"
          onClick={(e) => {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        {isMobile ? (
          /* Mobile hamburger */
          <button
            onClick={() => setMenuOpen(!menuOpen)}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: '8px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
            }}
            aria-label="Toggle menu"
          >
            <div style={{ width: 24, height: 2, background: 'var(--thg-text-primary)', marginBottom: 6, transition: 'transform 0.3s', transform: menuOpen ? 'rotate(45deg) translate(4px, 4px)' : 'none' }} />
            <div style={{ width: 24, height: 2, background: 'var(--thg-text-primary)', marginBottom: 6, opacity: menuOpen ? 0 : 1, transition: 'opacity 0.3s' }} />
            <div style={{ width: 24, height: 2, background: 'var(--thg-text-primary)', transition: 'transform 0.3s', transform: menuOpen ? 'rotate(-45deg) translate(4px, -4px)' : 'none' }} />
          </button>
        ) : (
          <>
            {/* Center links - desktop */}
            <div
              style={{
                display: 'flex',
                gap: '40px',
                alignItems: 'center',
              }}
            >
              {navLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className="font-nav"
                  style={{
                    color: 'var(--thg-text-primary)',
                    opacity: 0.7,
                    textDecoration: 'none',
                    transition: 'opacity 0.3s ease, color 0.3s ease',
                  }}
                  onMouseEnter={(e) => {
                    (e.target as HTMLElement).style.opacity = '1';
                  }}
                  onMouseLeave={(e) => {
                    (e.target as HTMLElement).style.opacity = '0.7';
                  }}
                >
                  {link.label}
                </a>
              ))}
            </div>

            {/* Right group: Contact CTA + theme toggle */}
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <a
                href="#contact"
                onClick={(e) => handleNavClick(e, '#contact')}
                style={{
                  height: '40px',
                  borderRadius: '20px',
                  padding: '0 24px',
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  fontFamily: "'Outfit', sans-serif",
                  fontSize: '14px',
                  fontWeight: 600,
                  letterSpacing: '0.04em',
                  textTransform: 'uppercase' as const,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  transition: 'background-color 0.3s ease',
                }}
                onMouseEnter={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#1E40AF';
                }}
                onMouseLeave={(e) => {
                  (e.target as HTMLElement).style.backgroundColor = '#2563EB';
                }}
              >
                Contact Us
              </a>
              <ThemeToggle size={40} />
            </div>
          </>
        )}
      </nav>

      {/* Mobile overlay */}
      {isMobile && menuOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 99,
            backgroundColor: 'var(--thg-bg-page)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '32px',
          }}
        >
          {navLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              onClick={(e) => handleNavClick(e, link.href)}
              style={{
                fontFamily: "'Outfit', sans-serif",
                fontSize: '32px',
                fontWeight: 600,
                color: 'var(--thg-text-primary)',
                textDecoration: 'none',
                letterSpacing: '-0.02em',
              }}
            >
              {link.label}
            </a>
          ))}
          <a
            href="#contact"
            onClick={(e) => handleNavClick(e, '#contact')}
            style={{
              marginTop: '24px',
              height: '48px',
              borderRadius: '24px',
              padding: '0 32px',
              backgroundColor: '#2563EB',
              color: '#FFFFFF',
              fontFamily: "'Outfit', sans-serif",
              fontSize: '14px',
              fontWeight: 600,
              letterSpacing: '0.04em',
              textTransform: 'uppercase' as const,
              textDecoration: 'none',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            Contact Us
          </a>
          <div style={{ marginTop: '16px' }}>
            <ThemeToggle size={44} />
          </div>
        </div>
      )}
    </>
  );
}
