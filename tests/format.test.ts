import { describe, expect, it } from 'vitest';
import { pctSaved } from '@/lib/format';

describe('pctSaved never overstates', () => {
  it('rounds down, so 99.5% saved is not shown as 100%', () => {
    expect(pctSaved(0.995)).toBe('99%');
    expect(pctSaved(0.9996)).toBe('99%');
    expect(pctSaved(0.456)).toBe('45%');
    expect(pctSaved(0.5)).toBe('50%');
  });
  it('shows <1% for small real amounts, 0% for none, and 100% only when everything is saved', () => {
    expect(pctSaved(0.004)).toBe('<1%');
    expect(pctSaved(0)).toBe('0%');
    expect(pctSaved(-0.2)).toBe('0%');
    expect(pctSaved(1)).toBe('100%');
  });
});
