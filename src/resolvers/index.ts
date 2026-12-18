import Resolver from '@forge/resolver';
import { listSpaces } from '../clients/confluence';
import { answerQuestions, discard, getHandover, mapWork, prepareQuestions, publish } from '../handover/service';
import { findHandoverNotes } from '../handover/search';
import { LastWordError, fail, ok, type Result } from '../shared/errors';
import { log } from '../shared/log';

export interface ResolverRequest<P = unknown> {
  payload?: P;
  context: { accountId?: string };
}

function accountIdFrom(req: ResolverRequest): string {
  const id = req.context.accountId;
  if (!id) throw new LastWordError('no_user', 'Last Word could not tell who you are. Reload the page and sign in to Confluence.');
  return id;
}

function safe<P, T>(fn: (accountId: string, payload: P) => Promise<T>) {
  return async (req: ResolverRequest<P>): Promise<Result<T>> => {
    try {
      return ok(await fn(accountIdFrom(req), (req.payload ?? {}) as P));
    } catch (err) {
      log('resolver_failed', { code: err instanceof LastWordError ? err.code : 'unexpected' });
      return fail(err);
    }
  };
}

interface AnswerPayload {
  questionId?: unknown;
  answer?: unknown;
  skip?: unknown;
}

interface PublishPayload {
  spaceId?: unknown;
  successorId?: unknown;
  addNotes?: unknown;
}

const text = (value: unknown) => (typeof value === 'string' ? value : undefined);

const resolver = new Resolver();
resolver.define('getHandover', safe((me) => getHandover(me)));
resolver.define('mapWork', safe((me) => mapWork(me)));
resolver.define('prepareQuestions', safe((me) => prepareQuestions(me)));
resolver.define(
  'answerQuestion',
  safe((me, payload: AnswerPayload) => {
    const questionId = text(payload.questionId);
    if (!questionId) throw new LastWordError('bad_input', 'Last Word lost track of the question. Reload the page and try again.');
    return answerQuestions(me, [{ questionId, answer: text(payload.answer), skip: payload.skip === true }], 'app');
  }),
);
resolver.define('listSpaces', safe(() => listSpaces()));
resolver.define(
  'publish',
  safe((me, payload: PublishPayload) => {
    const spaceId = text(payload.spaceId);
    if (!spaceId) throw new LastWordError('bad_input', 'Choose the space to publish your handover in.');
    const successorId = text(payload.successorId);
    return publish(me, { spaceId, successor: successorId ? { accountId: successorId } : undefined, addNotes: payload.addNotes !== false });
  }),
);
resolver.define('discard', safe((me) => discard(me)));
// The successor's side: the same search the Rovo action runs, for sites where Rovo is not available. It runs as the
// person asking, so it only finds handover pages they can open.
resolver.define(
  'findHandovers',
  safe((_me, payload: { query?: unknown }) => findHandoverNotes(text(payload.query)?.trim() ?? '')),
);

export const handler = resolver.getDefinitions();
