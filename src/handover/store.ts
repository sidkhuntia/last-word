import { kvs } from '@forge/kvs';
import { LastWordError } from '../shared/errors';
import type { Handover } from '../shared/types';

const keyFor = (accountId: string) => `handover:${accountId}`;

export async function loadHandover(accountId: string): Promise<Handover | undefined> {
  return (await kvs.get<Handover>(keyFor(accountId))) ?? undefined;
}

export async function requireHandover(accountId: string): Promise<Handover> {
  const handover = await loadHandover(accountId);
  if (!handover) throw new LastWordError('no_handover', 'You have no handover yet. Open Last Word in Confluence and map your work first.');
  return handover;
}

export async function saveHandover(handover: Handover, now = new Date()): Promise<Handover> {
  const next = { ...handover, updatedAt: now.toISOString() };
  await kvs.set(keyFor(handover.accountId), next);
  return next;
}

export async function deleteHandover(accountId: string): Promise<void> {
  await kvs.delete(keyFor(accountId));
}

export { applyAnswers, coveredItemIds, nextQuestions, summarize } from './progress';
export type { AnswerInput, AnswerResult, QuestionView } from './progress';
