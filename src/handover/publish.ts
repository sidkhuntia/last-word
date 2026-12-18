import { addFooterComment, addLabel, createPage, HANDOVER_LABEL } from '../clients/confluence';
import { addIssueComment } from '../clients/jira';
import { LastWordError } from '../shared/errors';
import { log } from '../shared/log';
import type { Handover, Person } from '../shared/types';
import { renderHandoverPage, renderSourceNote, sourceNoteAdf } from './render';

export interface PublishInput {
  spaceId: string;
  leaverName: string;
  successor?: Person;
  addNotes: boolean;
}

export interface PublishOutcome {
  handover: Handover;
  notesAdded: number;
  notesFailed: number;
}

// A rehearsal (publish, delete the draft, redo) reuses the same day's title. Confluence answers a duplicate title
// in a space with a 400, so try " (2)" and " (3)" before giving up.
const TITLE_ATTEMPTS = 3;

async function createPageWithUniqueTitle(spaceId: string, title: string, storage: string) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await createPage({ spaceId, title: attempt === 1 ? title : `${title} (${attempt})`, storage });
    } catch (err) {
      const duplicate = err instanceof LastWordError && err.code === 'http_400';
      if (!duplicate || attempt >= TITLE_ATTEMPTS) throw err;
    }
  }
}

// Creates the handover page, labels it so successors can search it, then leaves a short note on every source
// page and work item that got an answer. A failed note doesn't undo the page; it is counted and reported.
export async function publishHandover(handover: Handover, input: PublishInput, now = new Date()): Promise<PublishOutcome> {
  if (handover.published) throw new LastWordError('already_published', `Your handover is already published: ${handover.published.url}`);
  const answered = handover.questions.filter((q) => q.answer);
  if (answered.length === 0) throw new LastWordError('nothing_answered', 'Answer at least one question before you publish your handover.');

  const draft: Handover = { ...handover, successor: input.successor ?? handover.successor };
  const title = `Handover: ${input.leaverName} (${now.toISOString().slice(0, 10)})`;
  const page = await createPageWithUniqueTitle(input.spaceId, title, renderHandoverPage(draft, input.leaverName, now));
  try {
    await addLabel(page.id, HANDOVER_LABEL);
  } catch (err) {
    // Without the label the successor search can't find this page, so say why in the logs.
    log('publish_label_failed', { code: err instanceof LastWordError ? err.code : 'unknown' });
  }

  let notesAdded = 0;
  let notesFailed = 0;
  if (input.addNotes) {
    const answersPerItem = new Map<string, number>();
    for (const q of answered) answersPerItem.set(q.itemId, (answersPerItem.get(q.itemId) ?? 0) + 1);
    const notes = draft.items.flatMap((item) => {
      const count = answersPerItem.get(item.id);
      if (!count) return [];
      if (item.ref?.pageId) return [() => addFooterComment(item.ref!.pageId!, renderSourceNote(page.url, input.leaverName, count))];
      if (item.ref?.issueKey) return [() => addIssueComment(item.ref!.issueKey!, sourceNoteAdf(page.url, input.leaverName, count))];
      return [];
    });
    const results = await Promise.allSettled(notes.map((note) => note()));
    notesAdded = results.filter((r) => r.status === 'fulfilled').length;
    notesFailed = results.length - notesAdded;
  }

  log('handover_published', { answered: answered.length, notesAdded, notesFailed });
  return {
    handover: {
      ...draft,
      status: 'published',
      published: { id: page.id, url: page.url, title: page.title, publishedAt: now.toISOString(), notesAdded },
    },
    notesAdded,
    notesFailed,
  };
}
