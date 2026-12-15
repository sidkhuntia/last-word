import { describe, expect, it } from 'vitest';
import { applyAnswers, coveredItemIds, itemsToPrepare, nextQuestions, summarize } from '../../src/handover/progress';
import { handover, item } from '../fakes/handover';

const now = new Date('2026-12-15T10:00:00Z');

describe('handover progress', () => {
  it('counts an item as covered only when all its questions are answered', () => {
    let h = handover();
    h = applyAnswers(h, [{ questionId: 'p1#q1', answer: 'Finance closes at 1am.' }], 'app', now).handover;
    expect(coveredItemIds(h).has('p1')).toBe(false);
    h = applyAnswers(h, [{ questionId: 'p1#q2', skip: true }], 'app', now).handover;
    expect(coveredItemIds(h).has('p1')).toBe(false);
    h = applyAnswers(h, [{ questionId: 'p1#q2', answer: 'Call Ravi.' }], 'rovo', now).handover;
    expect(coveredItemIds(h).has('p1')).toBe(true);
    expect(summarize(h)).toMatchObject({ onlyYou: 2, onlyYouUncovered: 1, answered: 2, skipped: 0, status: 'interviewing' });
  });

  it('reports unknown question ids without losing the rest of the batch', () => {
    const result = applyAnswers(handover(), [{ questionId: 'gone', answer: 'x' }, { questionId: 'w1#q1', answer: 'Half done, see branch.' }], 'rovo', now);
    expect(result.saved).toBe(1);
    expect(result.unknown).toEqual(['gone']);
    expect(result.handover.questions.find((q) => q.id === 'w1#q1')).toMatchObject({ via: 'rovo', answeredAt: now.toISOString() });
  });

  it('ignores blank answers that are not skips', () => {
    expect(applyAnswers(handover(), [{ questionId: 'p1#q1', answer: '   ' }], 'app', now).saved).toBe(0);
  });

  it('returns open questions in order with their item', () => {
    const h = applyAnswers(handover(), [{ questionId: 'p1#q1', answer: 'a' }], 'app', now).handover;
    expect(nextQuestions(h, 2).map((q) => [q.questionId, q.itemTitle])).toEqual([
      ['p1#q2', 'Billing export runbook'],
      ['w1#q1', 'PAY-7 Retry failed payouts'],
    ]);
  });

  describe('itemsToPrepare', () => {
    it('is empty when every item already has questions', () => {
      const h = handover();
      const all = handover({ questions: h.items.map((i) => ({ id: `${i.id}#q1`, itemId: i.id, text: 'q' })) });
      expect(itemsToPrepare(all)).toEqual([]);
    });

    it('lists items that arrived after the questions were written', () => {
      const h = handover();
      const mapped = handover({ items: [...h.items, item({ id: 'p3' })] });
      expect(itemsToPrepare(mapped).map((i) => i.id)).toEqual(['p2', 'p3']);
    });

    it('puts only-you items first and stops at ten', () => {
      const items = [
        ...Array.from({ length: 8 }, (_, i) => item({ id: `s${i}` })),
        ...Array.from({ length: 5 }, (_, i) => item({ id: `y${i}`, onlyYou: true })),
      ];
      const picked = itemsToPrepare(handover({ items, questions: [] })).map((i) => i.id);
      expect(picked).toEqual(['y0', 'y1', 'y2', 'y3', 'y4', 's0', 's1', 's2', 's3', 's4']);
    });

    it('does not count items beyond the cap as new', () => {
      const items = Array.from({ length: 14 }, (_, i) => item({ id: `s${i}` }));
      expect(itemsToPrepare(handover({ items, questions: [] }))).toHaveLength(10);
    });
  });
});
