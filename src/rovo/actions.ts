import { answerQuestions, getHandover } from '../handover/service';
import { findHandoverNotes } from '../handover/search';
import { nextQuestions, type AnswerInput } from '../handover/store';
import { toUserMessage } from '../shared/errors';

interface RovoContext {
  accountId?: string;
}

export interface NextQuestionsPayload {
  count?: number;
  context?: RovoContext;
}

export interface SaveAnswersPayload {
  answers?: string;
  context?: RovoContext;
}

export interface FindNotesPayload {
  query?: string;
  context?: RovoContext;
}

// The second argument Forge passes to an action handler.
export interface InvocationContext {
  principal?: { accountId?: string };
  accountId?: string;
}

// Forge passes the invoking user in more than one place depending on how the action was called (Rovo Chat,
// Rovo Studio, or an external MCP client), so check each documented location before giving up.
export function invokingAccountId(payload: { context?: RovoContext }, invocation?: InvocationContext): string | undefined {
  return payload.context?.accountId || invocation?.principal?.accountId || invocation?.accountId || undefined;
}

const DEFAULT_BATCH = 3;
const MAX_BATCH = 5;
const NO_USER = 'I could not tell who you are. Open Rovo from Confluence and try again.';

// The interview, one small batch at a time. The agent asks these in order and sends the answers back through
// save_answers, so nothing is lost if the chat is closed halfway.
export async function getNextQuestionsAction(payload: NextQuestionsPayload, invocation?: InvocationContext): Promise<object | string> {
  const me = invokingAccountId(payload, invocation);
  if (!me) return NO_USER;
  try {
    const { handover, summary } = await getHandover(me);
    if (!handover || !summary) return 'You have no handover yet. Open Confluence, then Apps, then Last Word, and press Map my work.';
    if (handover.questions.length === 0) return 'Your work is mapped but has no questions yet. Press Prepare questions in Last Word first.';
    const count = Math.min(MAX_BATCH, Math.max(1, Math.round(payload.count ?? DEFAULT_BATCH)));
    const questions = nextQuestions(handover, count);
    return {
      progress: {
        answered: summary.answered,
        total: summary.questions,
        onlyYouStillUncovered: summary.onlyYouUncovered,
        onlyYouTotal: summary.onlyYou,
      },
      questions,
      done: questions.length === 0,
      nextStep: questions.length === 0 ? 'Every question has an answer or was skipped. Publish the handover from Last Word in Confluence.' : undefined,
    };
  } catch (err) {
    return toUserMessage(err);
  }
}

// Rovo passes inputs as plain strings, so the batch arrives as JSON text: [{"questionId":"...","answer":"..."}].
export function parseAnswerBatch(raw: string | undefined): AnswerInput[] | string {
  if (!raw?.trim()) return 'Send the answers as a JSON list of {questionId, answer} objects.';
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return 'The answers were not valid JSON. Send a list like [{"questionId":"...","answer":"..."}].';
  }
  const list = Array.isArray(parsed) ? parsed : [parsed];
  const inputs = list.flatMap((entry): AnswerInput[] => {
    if (typeof entry !== 'object' || entry === null) return [];
    const { questionId, answer, skip } = entry as Record<string, unknown>;
    if (typeof questionId !== 'string') return [];
    return [{ questionId, answer: typeof answer === 'string' ? answer : undefined, skip: skip === true }];
  });
  return inputs.length > 0 ? inputs : 'None of the answers had a questionId. Use the ids from get_next_questions.';
}

export async function saveAnswersAction(payload: SaveAnswersPayload, invocation?: InvocationContext): Promise<object | string> {
  const me = invokingAccountId(payload, invocation);
  if (!me) return NO_USER;
  const inputs = parseAnswerBatch(payload.answers);
  if (typeof inputs === 'string') return inputs;
  try {
    const result = await answerQuestions(me, inputs, 'rovo');
    return {
      saved: result.saved,
      unknownQuestionIds: result.unknown.length ? result.unknown : undefined,
      onlyYouStillUncovered: result.summary?.onlyYouUncovered,
      answered: result.summary?.answered,
      total: result.summary?.questions,
    };
  } catch (err) {
    return toUserMessage(err);
  }
}

// For the successor: "what did Priya say about the billing export?" Read-only, and only finds handover pages the
// person asking can open.
export async function findHandoverNotesAction(payload: FindNotesPayload): Promise<object | string> {
  const query = payload.query?.trim() ?? '';
  try {
    const hits = await findHandoverNotes(query);
    if (hits.length === 0) return query ? `No published handover mentions "${query}" that you can see.` : 'No published handovers that you can see yet.';
    return { results: hits };
  } catch (err) {
    return toUserMessage(err);
  }
}
