import { describe, expect, it } from 'vitest';
import { colorClasses, getOrderStatus, isOrderStatus, statusBadgeVariant, TIMELINE_STEPS } from './status';

describe('getOrderStatus', () => {
  const cases: [string, string, string, number | null][] = [
    ['pending', 'Pending', 'pending', 1],
    ['confirmed', 'Confirmed', 'progress', 1],
    ['preparing', 'Preparing', 'progress', 1],
    ['packed', 'Packed', 'progress', 2],
    ['assigned', 'Assigned', 'transit', 2],
    ['in_transit', 'Out for delivery', 'transit', 2],
    ['delivered', 'Delivered', 'success', 3],
    ['completed', 'Completed', 'success', 3],
    ['cancelled', 'Cancelled', 'danger', null],
  ];

  it.each(cases)('maps %s to label %s, tone %s, step %s', (status, label, tone, step) => {
    expect(getOrderStatus(status)).toMatchObject({ label, tone, step });
  });

  it('is case/space/hyphen tolerant', () => {
    expect(getOrderStatus('In Transit').key).toBe('in_transit');
    expect(getOrderStatus('IN-TRANSIT').label).toBe('Out for delivery');
  });

  it('falls back to a neutral badge for unknown, empty and missing values', () => {
    expect(getOrderStatus('weird_status')).toMatchObject({ label: 'Weird Status', tone: 'neutral', step: null });
    expect(getOrderStatus('')).toMatchObject({ label: 'Unknown', tone: 'neutral', step: null });
    expect(getOrderStatus(undefined as unknown as string)).toMatchObject({ label: 'Unknown', tone: 'neutral' });
  });

  it('every known step index points into the timeline', () => {
    for (const [status] of cases) {
      const { step } = getOrderStatus(status);
      if (step !== null) expect(TIMELINE_STEPS[step]).toBeDefined();
    }
  });
});

describe('isOrderStatus', () => {
  it('recognises order statuses and rejects other strings', () => {
    expect(isOrderStatus('packed')).toBe(true);
    expect(isOrderStatus('Active')).toBe(false);
    expect(isOrderStatus('toString')).toBe(false);
  });
});

describe('colorClasses / statusBadgeVariant', () => {
  it('maps legacy colour names to concrete token classes (no template strings)', () => {
    for (const c of ['gray', 'yellow', 'blue', 'purple', 'green', 'red', 'nonsense']) {
      const { bg, text } = colorClasses(c);
      expect(bg).toMatch(/^bg-/);
      expect(text).toMatch(/^text-/);
      expect(bg).not.toContain('$');
    }
  });

  it('uses only variants the Badge component supports', () => {
    const allowed = ['warning', 'success', 'danger', 'secondary'];
    for (const c of ['gray', 'yellow', 'blue', 'purple', 'green', 'red', 'nonsense']) {
      expect(allowed).toContain(statusBadgeVariant(c));
    }
    expect(statusBadgeVariant('green')).toBe('success');
    expect(statusBadgeVariant('red')).toBe('danger');
  });
});
