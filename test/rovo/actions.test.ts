import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@forge/llm', () => ({ chat: vi.fn() }));
vi.mock('@forge/kvs', async () => (await import('../fakes/fake-kvs')).kvsModule);
vi.mock('@forge/api', () => ({ default: {}, route: () => ({}) }));
vi.mock('../../src/handover/search', () => ({ findHandoverNotes: vi.fn(async () => []) }));

import { getNextQuestionsAction, invokingAccountId, parseAnswerBatch, saveAnswersAction, findHandoverNotesAction } from '../../src/rovo/actions';
import { store } from '../fakes/fake-kvs';
import { handover } from '../fakes/handover';

const context = { accountId: 'me' };

beforeEach(() => store.clear());

describe('rovo actions', () => {
  it('tells someone with no handover where to start', async () => {
    expect(await getNextQuestionsAction({ context })).toContain('Map my work');
  });

  it('returns a capped batch of questions with progress', async () => {
    store.set('handover:me', handover());
    const result = (await getNextQuestionsAction({ context, count: 99 })) as { questions: unknown[]; progress: { onlyYouStillUncovered: number } };
    expect(result.questions).toHaveLength(3);
    expect(result.progress.onlyYouStillUncovered).toBe(2);
  });

  it('saves a batch and reports progress', async () => {
    store.set('handover:me', handover());
    const result = await saveAnswersAction({
      context,
      answers: JSON.stringify([{ questionId: 'w1#q1', answer: 'Branch fix/retry, needs review.' }, { questionId: 'p1#q1', skip: true }]),
    });
    expect(result).toMatchObject({ saved: 2, onlyYouStillUncovered: 1, answered: 1 });
  });

  it('explains bad answer batches instead of throwing', () => {
    expect(parseAnswerBatch('not json')).toContain('not valid JSON');
    expect(parseAnswerBatch('[{"answer":"x"}]')).toContain('questionId');
    expect(parseAnswerBatch('{"questionId":"a","answer":"x"}')).toEqual([{ questionId: 'a', answer: 'x', skip: false }]);
  });

  it('says plainly when no handover mentions the query', async () => {
    expect(await findHandoverNotesAction({ query: 'billing', context })).toBe('No published handover mentions "billing" that you can see.');
  });

  it('finds the invoking user in each place Forge may put them', async () => {
    store.set('handover:me', handover());
    expect(invokingAccountId({ context }, undefined)).toBe('me');
    expect(invokingAccountId({}, { principal: { accountId: 'me' } })).toBe('me');
    expect(invokingAccountId({}, { accountId: 'me' })).toBe('me');
    expect(await getNextQuestionsAction({}, { principal: { accountId: 'me' } })).toMatchObject({ done: false });
    expect(await getNextQuestionsAction({}, { accountId: 'me' })).toMatchObject({ done: false });
    const saved = await saveAnswersAction({ answers: JSON.stringify([{ questionId: 'w1#q1', answer: 'x' }]) }, { principal: { accountId: 'me' } });
    expect(saved).toMatchObject({ saved: 1 });
  });

  it('asks the person to open Rovo from Confluence when no user is found', async () => {
    expect(invokingAccountId({}, {})).toBeUndefined();
    expect(await getNextQuestionsAction({}, {})).toContain('could not tell who you are');
    expect(await saveAnswersAction({ answers: '[]' })).toContain('could not tell who you are');
  });
});
