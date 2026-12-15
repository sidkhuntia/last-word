import type { Handover, HandoverSummary, KnowledgeItem, Question } from '../shared/types';

// Pure helpers shared by the backend and the UI. Nothing here may import a Forge backend module, because the
// UI bundle includes this file.

const MAX_ANSWER_CHARS = 4000;

// Same number as ITEMS_TO_ASK_ABOUT in questions/generate.ts, which pulls in Forge backend modules and so can't be
// imported here. Keep the two in step.
const ITEMS_PER_PREPARE = 10;

const isOpen = (question: Question) => !question.answer && !question.skipped;

// An item counts as covered once every question about it has an answer. A skipped question leaves it uncovered,
// because skipping means the knowledge is still only in the person's head.
export function coveredItemIds(handover: Handover): Set<string> {
  const byItem = new Map<string, Question[]>();
  for (const question of handover.questions) byItem.set(question.itemId, [...(byItem.get(question.itemId) ?? []), question]);
  return new Set([...byItem].filter(([, questions]) => questions.every((q) => Boolean(q.answer))).map(([itemId]) => itemId));
}

export function summarize(handover: Handover): HandoverSummary {
  const covered = coveredItemIds(handover);
  const onlyYou = handover.items.filter((item) => item.onlyYou);
  return {
    status: handover.status,
    items: handover.items.length,
    onlyYou: onlyYou.length,
    onlyYouUncovered: onlyYou.filter((item) => !covered.has(item.id)).length,
    questions: handover.questions.length,
    answered: handover.questions.filter((q) => q.answer).length,
    skipped: handover.questions.filter((q) => q.skipped).length,
    published: handover.published,
  };
}

export interface QuestionView {
  questionId: string;
  question: string;
  itemTitle: string;
  itemUrl?: string;
  itemKind: string;
  onlyYou: boolean;
}

export function nextQuestions(handover: Handover, limit: number): QuestionView[] {
  const items = new Map(handover.items.map((item) => [item.id, item]));
  return handover.questions
    .filter(isOpen)
    .slice(0, limit)
    .flatMap((question) => {
      const item = items.get(question.itemId);
      if (!item) return [];
      return [{ questionId: question.id, question: question.text, itemTitle: item.title, itemUrl: item.url, itemKind: item.kind, onlyYou: item.onlyYou }];
    });
}

export interface AnswerInput {
  questionId: string;
  answer?: string;
  skip?: boolean;
}

export interface AnswerResult {
  handover: Handover;
  saved: number;
  unknown: string[];
}

// Applies answers in one pass. Unknown question ids are reported back rather than thrown, so one stale id from
// the agent doesn't lose the rest of the batch.
export function applyAnswers(handover: Handover, inputs: AnswerInput[], via: 'app' | 'rovo', now = new Date()): AnswerResult {
  const byId = new Map(handover.questions.map((question) => [question.id, question]));
  const unknown: string[] = [];
  let saved = 0;
  const updates = new Map<string, Question>();
  for (const input of inputs) {
    const question = byId.get(input.questionId);
    if (!question) {
      unknown.push(input.questionId);
      continue;
    }
    const answer = input.answer?.trim().slice(0, MAX_ANSWER_CHARS);
    if (answer) {
      updates.set(question.id, { ...question, answer, skipped: false, answeredAt: now.toISOString(), via });
      saved += 1;
    } else if (input.skip) {
      updates.set(question.id, { ...question, answer: undefined, skipped: true, answeredAt: now.toISOString(), via });
      saved += 1;
    }
  }
  const questions = handover.questions.map((question) => updates.get(question.id) ?? question);
  const status = handover.status === 'published' ? 'published' : saved > 0 ? 'interviewing' : handover.status;
  return { handover: { ...handover, questions, status }, saved, unknown };
}

// The items the next "Prepare questions" would ask about: items with no questions yet, only-you items first, then
// the rest in map order, capped like pickItemsToAsk in questions/generate.ts.
export function itemsToPrepare(handover: Handover): KnowledgeItem[] {
  const asked = new Set(handover.questions.map((question) => question.itemId));
  const fresh = handover.items.filter((item) => !asked.has(item.id));
  return [...fresh.filter((item) => item.onlyYou), ...fresh.filter((item) => !item.onlyYou)].slice(0, ITEMS_PER_PREPARE);
}
