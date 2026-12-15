import { getPage } from '../clients/confluence';
import { getIssueText } from '../clients/jira';
import { complete } from '../llm/client';
import { log } from '../shared/log';
import { excerpt, storageToText } from '../shared/text';
import type { KnowledgeItem, Question } from '../shared/types';
import { buildQuestionPrompt, MAX_PER_ITEM, parseQuestions, type QuestionSubject } from './prompt';
import { templateQuestions } from './templates';

// Only-you items get questions first, then the highest ranked of the rest, up to this many items.
export const ITEMS_TO_ASK_ABOUT = 10;
const CONTEXT_CHARS = 1200;
// Ten items at two questions each, with room to spare, so a reply is rarely cut off.
const MAX_TOKENS = 3000;

export function pickItemsToAsk(items: KnowledgeItem[]): KnowledgeItem[] {
  const onlyYou = items.filter((item) => item.onlyYou);
  const rest = items.filter((item) => !item.onlyYou);
  return [...onlyYou, ...rest].slice(0, ITEMS_TO_ASK_ABOUT);
}

async function contextFor(item: KnowledgeItem): Promise<string> {
  try {
    if (item.ref?.pageId) return excerpt(storageToText((await getPage(item.ref.pageId)).storage), CONTEXT_CHARS);
    if (item.ref?.issueKey) {
      const issue = await getIssueText(item.ref.issueKey);
      return excerpt([issue.description, ...issue.recentComments].filter(Boolean).join('\n'), CONTEXT_CHARS);
    }
  } catch {
    log('question_context_missing', { kind: item.kind });
  }
  return '';
}

const questionId = (itemId: string, index: number) => `${itemId}#q${index + 1}`;

function fromDrafts(items: KnowledgeItem[], drafts: { itemId: string; text: string }[]): Question[] {
  const byItem = new Map<string, string[]>();
  for (const draft of drafts) byItem.set(draft.itemId, [...(byItem.get(draft.itemId) ?? []), draft.text]);
  // An item the model skipped still gets template questions, so every picked item is asked about.
  return items.flatMap((item) => {
    const texts = byItem.get(item.id) ?? templateQuestions(item.kind, item.title, MAX_PER_ITEM);
    return texts.map((text, index) => ({ id: questionId(item.id, index), itemId: item.id, text }));
  });
}

export async function generateQuestions(items: KnowledgeItem[]): Promise<{ questions: Question[]; usedModel: boolean }> {
  const picked = pickItemsToAsk(items);
  if (picked.length === 0) return { questions: [], usedModel: false };
  const contexts = await Promise.all(picked.map(contextFor));
  const subjects: QuestionSubject[] = picked.map((item, index) => ({
    itemId: item.id,
    kind: item.kind,
    title: item.title,
    why: item.why,
    status: item.status,
    context: contexts[index],
  }));
  try {
    const raw = await complete(buildQuestionPrompt(subjects), MAX_TOKENS);
    const drafts = parseQuestions(raw, picked.map((item) => item.id));
    if (drafts) return { questions: fromDrafts(picked, drafts), usedModel: true };
    log('questions_unparseable', { length: raw.length });
  } catch (err) {
    log('questions_llm_failed', { message: err instanceof Error ? err.message.slice(0, 80) : 'unknown' });
  }
  return { questions: fromDrafts(picked, []), usedModel: false };
}
