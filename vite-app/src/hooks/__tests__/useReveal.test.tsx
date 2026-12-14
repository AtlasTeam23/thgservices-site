import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { useReveal } from '../useReveal';

function Section() {
  const ref = useRef<HTMLElement>(null);
  useReveal(ref);
  return (
    <section ref={ref} data-testid="section">
      <p data-reveal>one</p>
      <p data-reveal>two</p>
    </section>
  );
}

class FakeObserver {
  static last: FakeObserver | null = null;
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
  takeRecords = () => [];
  private readonly callback: IntersectionObserverCallback;

  constructor(callback: IntersectionObserverCallback) {
    this.callback = callback;
    FakeObserver.last = this;
  }

  /** Report the section as on or off screen. */
  report(isIntersecting: boolean) {
    this.callback(
      [{ isIntersecting } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver
    );
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  FakeObserver.last = null;
});

describe('useReveal', () => {
  it('leaves the content alone when the browser cannot watch for it', () => {
    // jsdom has no IntersectionObserver.
    render(<Section />);
    expect(screen.getByTestId('section').className).toBe('');
  });

  it('hides the items, then reveals them once when the section comes on screen', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    render(<Section />);
    const section = screen.getByTestId('section');
    const observer = FakeObserver.last!;

    expect(observer.observe).toHaveBeenCalledWith(section);
    expect(section).toHaveClass('reveal-ready');
    expect(section).not.toHaveClass('reveal-in');
    expect(screen.getByText('one').style.getPropertyValue('--reveal-i')).toBe('0');
    expect(screen.getByText('two').style.getPropertyValue('--reveal-i')).toBe('1');

    observer.report(false);
    expect(section).not.toHaveClass('reveal-in');
    expect(observer.disconnect).not.toHaveBeenCalled();

    observer.report(true);
    expect(section).toHaveClass('reveal-ready', 'reveal-in');
    expect(observer.disconnect).toHaveBeenCalledTimes(1);
  });

  it('does nothing for a visitor who asked for reduced motion', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    vi.spyOn(window, 'matchMedia').mockReturnValue({ matches: true } as MediaQueryList);
    render(<Section />);
    expect(screen.getByTestId('section').className).toBe('');
    expect(FakeObserver.last).toBeNull();
  });

  it('puts everything back when the section goes away', () => {
    vi.stubGlobal('IntersectionObserver', FakeObserver);
    const { unmount } = render(<Section />);
    const section = screen.getByTestId('section');
    const item = screen.getByText('one');
    const observer = FakeObserver.last!;
    unmount();
    expect(observer.disconnect).toHaveBeenCalled();
    expect(section.className).toBe('');
    expect(item.style.getPropertyValue('--reveal-i')).toBe('');
  });
});
