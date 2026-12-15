import { getCurrentUserName } from '../clients/confluence';
import { buildKnowledgeMap } from '../knowledge/map';
import { generateQuestions } from '../questions/generate';
import { LastWordError } from '../shared/errors';
import type { Handover, HandoverSummary, Person, Question } from '../shared/types';
import { publishHandover, type PublishOutcome } from './publish';
import { applyAnswers, deleteHandover, loadHandover, requireHandover, saveHandover, summarize, type AnswerInput } from './store';

export interface HandoverView {
  handover?: Handover;
  summary?: HandoverSummary;
}

export const view = (handover?: Handover): HandoverView => ({ handover, summary: handover ? summarize(handover) : undefined });

export async function getHandover(accountId: string): Promise<HandoverView> {
  return view(await loadHandover(accountId));
}

// Mapping again keeps every answer whose item is still on the map, so a person can re-run it after a week of
// work without losing what they already wrote.
export async function mapWork(accountId: string, now = new Date()): Promise<HandoverView> {
  const existing = await loadHandover(accountId);
  if (existing?.published) throw new LastWordError('already_published', 'Your handover is already published. Delete the draft to start a new one.');
  const map = await buildKnowledgeMap(accountId, now);
  const itemIds = new Set(map.items.map((item) => item.id));
  const keptQuestions: Question[] = (existing?.questions ?? []).filter((q) => itemIds.has(q.itemId));
  const handover: Handover = {
    accountId,
    createdAt: existing?.createdAt ?? now.toISOString(),
    updatedAt: now.toISOString(),
    status: keptQuestions.length > 0 ? 'ready' : 'mapped',
    mapSource: map.source,
    gaps: map.gaps,
    items: map.items,
    questions: keptQuestions,
    successor: existing?.successor,
  };
  return view(await saveHandover(handover, now));
}

// Adds questions for items that have none yet. Items that already have questions keep them and their answers.
export async function prepareQuestions(accountId: string, now = new Date()): Promise<HandoverView & { usedModel: boolean }> {
  const handover = await requireHandover(accountId);
  const asked = new Set(handover.questions.map((q) => q.itemId));
  const fresh = handover.items.filter((item) => !asked.has(item.id));
  const { questions, usedModel } = await generateQuestions(fresh);
  const next: Handover = {
    ...handover,
    questions: [...handover.questions, ...questions],
    status: handover.status === 'mapped' ? 'ready' : handover.status,
  };
  return { ...view(await saveHandover(next, now)), usedModel };
}

export async function answerQuestions(accountId: string, inputs: AnswerInput[], via: 'app' | 'rovo', now = new Date()) {
  const handover = await requireHandover(accountId);
  if (handover.published) throw new LastWordError('already_published', 'Your handover is already published, so answers can no longer change it.');
  const result = applyAnswers(handover, inputs, via, now);
  const saved = result.saved > 0 ? await saveHandover(result.handover, now) : handover;
  return { ...view(saved), saved: result.saved, unknown: result.unknown };
}

export async function publish(
  accountId: string,
  input: { spaceId: string; successor?: Person; addNotes: boolean },
  now = new Date(),
): Promise<HandoverView & Pick<PublishOutcome, 'notesAdded' | 'notesFailed'>> {
  const handover = await requireHandover(accountId);
  const leaverName = await getCurrentUserName();
  const outcome = await publishHandover(handover, { ...input, leaverName }, now);
  return { ...view(await saveHandover(outcome.handover, now)), notesAdded: outcome.notesAdded, notesFailed: outcome.notesFailed };
}

export async function discard(accountId: string): Promise<HandoverView> {
  await deleteHandover(accountId);
  return view(undefined);
}
