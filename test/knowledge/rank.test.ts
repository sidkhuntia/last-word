import { describe, expect, it } from 'vitest';
import { scoreItem } from '../../src/knowledge/rank';

const now = new Date('2026-12-15T00:00:00Z');
const base = { id: 'a', kind: 'page' as const, title: 'A', others: [], onlyYou: false, why: '' };

describe('scoreItem', () => {
  it('caps the recency bonus at 20 for a date in the future', () => {
    const today = scoreItem({ ...base, updatedAt: '2026-12-15T00:00:00Z' }, now);
    const future = scoreItem({ ...base, updatedAt: '2027-12-15T00:00:00Z' }, now);
    expect(today).toBe(15 + 20);
    expect(future).toBe(today);
  });

  it('gives no bonus to very old items', () => {
    expect(scoreItem({ ...base, updatedAt: '2020-01-01T00:00:00Z' }, now)).toBe(15);
  });
});
