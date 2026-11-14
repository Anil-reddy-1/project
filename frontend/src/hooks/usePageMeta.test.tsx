import { beforeEach, describe, expect, it } from 'vitest';
import { render } from '@testing-library/react';
import { usePageMeta } from './usePageMeta';

function Page(props: { title: string; description: string; noindex?: boolean }) {
  usePageMeta(props);
  return null;
}

const meta = (sel: string) => document.head.querySelector(sel)?.getAttribute('content') ?? null;

beforeEach(() => {
  document.head.innerHTML =
    '<meta name="description" content="default desc"><meta property="og:title" content="default og">';
  document.title = 'Default title';
});

describe('usePageMeta', () => {
  it('sets title, description and Open Graph tags', () => {
    render(<Page title="Cart" description="Your cart" />);
    expect(document.title).toBe('Cart · Ganga Jamuna Wholesale');
    expect(meta('meta[name="description"]')).toBe('Your cart');
    expect(meta('meta[property="og:title"]')).toBe('Cart · Ganga Jamuna Wholesale');
    expect(meta('meta[property="og:description"]')).toBe('Your cart');
  });

  it('adds robots noindex only when asked', () => {
    const { unmount } = render(<Page title="Orders" description="d" noindex />);
    expect(meta('meta[name="robots"]')).toBe('noindex,nofollow');
    unmount();
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();

    render(<Page title="Sign in" description="d" />);
    expect(document.head.querySelector('meta[name="robots"]')).toBeNull();
  });

  it('restores the previous title and description on unmount', () => {
    const { unmount } = render(<Page title="Cart" description="Your cart" noindex />);
    unmount();
    expect(document.title).toBe('Default title');
    expect(meta('meta[name="description"]')).toBe('default desc');
    expect(meta('meta[property="og:title"]')).toBe('default og');
  });

  it('updates when props change', () => {
    const { rerender } = render(<Page title="A" description="a" />);
    rerender(<Page title="B" description="b" noindex />);
    expect(document.title).toBe('B · Ganga Jamuna Wholesale');
    expect(meta('meta[name="robots"]')).toBe('noindex,nofollow');
  });
});
