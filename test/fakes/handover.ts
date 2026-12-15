import type { Handover, KnowledgeItem } from '../../src/shared/types';

export function item(overrides: Partial<KnowledgeItem> & { id: string }): KnowledgeItem {
  return { kind: 'page', title: overrides.id, others: [], onlyYou: false, why: 'You created this page', score: 0, ...overrides };
}

export function handover(overrides: Partial<Handover> = {}): Handover {
  return {
    accountId: 'me',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    status: 'ready',
    mapSource: 'graph',
    gaps: [],
    items: [
      item({ id: 'p1', title: 'Billing export runbook', onlyYou: true, ref: { pageId: '101' }, url: 'https://x/wiki/p1' }),
      item({ id: 'w1', kind: 'work-item', title: 'PAY-7 Retry failed payouts', onlyYou: true, ref: { issueKey: 'PAY-7' } }),
      item({ id: 'p2', title: 'Team onboarding', others: [{ accountId: 'ana', name: 'Ana' }] }),
    ],
    questions: [
      { id: 'p1#q1', itemId: 'p1', text: 'Why does the export run at 2am?' },
      { id: 'p1#q2', itemId: 'p1', text: 'Who do you call when it fails?' },
      { id: 'w1#q1', itemId: 'w1', text: 'Where did you leave PAY-7?' },
    ],
    ...overrides,
  };
}
