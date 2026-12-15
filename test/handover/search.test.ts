import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/clients/confluence', () => ({ searchHandoverPages: vi.fn(), getPage: vi.fn() }));

import { getPage, searchHandoverPages } from '../../src/clients/confluence';
import { parseHandoverSections, parseHandoverTitle } from '../../src/handover/parse';
import { applyAnswers } from '../../src/handover/progress';
import { renderHandoverPage } from '../../src/handover/render';
import { findHandoverNotes, pickSections } from '../../src/handover/search';
import { handover, item } from '../fakes/handover';

const search = vi.mocked(searchHandoverPages);
const read = vi.mocked(getPage);

// The real page format: answers for two items, one question left open, a checklist and a list after them.
function renderedPage(longAnswer?: string): string {
  const base = handover({
    items: [
      item({ id: 'p1', title: 'Billing export & runbook', onlyYou: true, ref: { pageId: '101' }, url: 'https://x/wiki/p1?a=1&b=2' }),
      item({ id: 'w1', kind: 'work-item', title: 'PAY-7 Retry failed payouts', onlyYou: true, ref: { issueKey: 'PAY-7' } }),
      item({ id: 'p3', title: 'Vendor contacts', onlyYou: true }),
      item({ id: 'p2', title: 'Team onboarding', others: [{ accountId: 'ana', name: 'Ana' }] }),
    ],
    questions: [
      { id: 'p1#q1', itemId: 'p1', text: 'Why does the export run at 2am?' },
      { id: 'p1#q2', itemId: 'p1', text: 'Who do you call when it fails?' },
      { id: 'w1#q1', itemId: 'w1', text: 'Where did you leave PAY-7?' },
    ],
  });
  const { handover: answered } = applyAnswers(
    base,
    [
      { questionId: 'p1#q1', answer: longAnswer ?? 'Finance closes the books at midnight.\n\nSo it runs at 2am <after> that & never before.' },
      { questionId: 'w1#q1', answer: 'The retry loop is half done, see the branch.' },
    ],
    'app',
  );
  return renderHandoverPage(answered, 'Priya', new Date('2026-12-10T00:00:00Z'));
}

const hit = (pageId: string) => ({ pageId, title: 'Handover: Priya Sharma (2026-12-10)', url: `https://x/wiki/${pageId}`, excerpt: 'Handover from Priya, written with Last Word' });

beforeEach(() => {
  search.mockReset();
  read.mockReset();
});

describe('parseHandoverSections', () => {
  it('reads titles, links and question and answer pairs from the real page', () => {
    const sections = parseHandoverSections(renderedPage());
    expect(sections.map((s) => s.itemTitle)).toEqual(['Billing export & runbook', 'PAY-7 Retry failed payouts']);
    expect(sections[0].itemUrl).toBe('https://x/wiki/p1?a=1&b=2');
    expect(sections[1].itemUrl).toBeUndefined();
    // The unanswered second question and the checklist are not part of any answer.
    expect(sections[0].answers).toEqual([
      { question: 'Why does the export run at 2am?', answer: 'Finance closes the books at midnight.\nSo it runs at 2am <after> that & never before.' },
    ]);
    expect(sections[1].answers[0].answer).toBe('The retry loop is half done, see the branch.');
  });

  it('returns nothing for a page in another format', () => {
    expect(parseHandoverSections('<p>Just some prose</p><h3>Heading only</h3>')).toEqual([]);
    expect(parseHandoverSections('')).toEqual([]);
  });

  it('does not read a bold-only facts line as a question', () => {
    const page = renderHandoverPage(
      applyAnswers(
        handover({ items: [item({ id: 'a', title: 'Alone', onlyYou: true, why: '' })], questions: [{ id: 'a#q1', itemId: 'a', text: 'Why?' }] }),
        [{ questionId: 'a#q1', answer: 'Because.' }],
        'app',
      ).handover,
      'Priya',
    );
    expect(parseHandoverSections(page)[0].answers).toEqual([{ question: 'Why?', answer: 'Because.' }]);
  });
});

describe('parseHandoverTitle', () => {
  it('reads the leaver and date', () => {
    expect(parseHandoverTitle('Handover: Priya Sharma (2026-12-10)')).toEqual({ leaver: 'Priya Sharma', date: '2026-12-10' });
    expect(parseHandoverTitle('Something else')).toEqual({});
  });

  it('reads a title that got a " (2)" suffix because the first one was taken', () => {
    expect(parseHandoverTitle('Handover: Priya Sharma (2026-12-10) (2)')).toEqual({ leaver: 'Priya Sharma', date: '2026-12-10' });
  });
});

describe('pickSections', () => {
  const sections = parseHandoverSections(renderedPage());

  it('keeps the sections that share a word with the query', () => {
    expect(pickSections(sections, 'what did she say about payouts?').map((s) => s.itemTitle)).toEqual(['PAY-7 Retry failed payouts']);
    expect(pickSections(sections, 'billing exports').map((s) => s.itemTitle)).toEqual(['Billing export & runbook']);
  });

  it('falls back to the first sections for no match or an empty query', () => {
    expect(pickSections(sections, 'kubernetes').map((s) => s.itemTitle)).toHaveLength(2);
    expect(pickSections(sections, '').map((s) => s.itemTitle)).toEqual(['Billing export & runbook', 'PAY-7 Retry failed payouts']);
    // Only common and short words: nothing to match on.
    expect(pickSections(sections, 'what did the do').map((s) => s.itemTitle)).toHaveLength(2);
  });

  it('returns at most three sections', () => {
    const many = Array.from({ length: 6 }, (_, i) => ({ itemTitle: `Export ${i}`, answers: [{ question: 'q', answer: 'a' }] }));
    expect(pickSections(many, 'export')).toHaveLength(3);
    expect(pickSections(many, '')).toHaveLength(3);
  });
});

describe('findHandoverNotes', () => {
  it('returns the matching answers, the leaver and the link for each hit', async () => {
    search.mockResolvedValue([hit('900')]);
    read.mockResolvedValue({ id: '900', title: 'Handover: Priya Sharma (2026-12-10)', storage: renderedPage(), version: 1, url: 'https://x/wiki/900' });
    const [note] = await findHandoverNotes('what did Priya say about payouts');
    expect(note).toMatchObject({ pageId: '900', url: 'https://x/wiki/900', leaver: 'Priya Sharma', date: '2026-12-10' });
    expect(note.sections).toHaveLength(1);
    expect(note.sections[0].answers[0].answer).toContain('half done');
    expect(read).toHaveBeenCalledWith('900');
  });

  it('caps long answers', async () => {
    search.mockResolvedValue([hit('900')]);
    read.mockResolvedValue({ id: '900', title: hit('900').title, storage: renderedPage('word '.repeat(1000)), version: 1, url: '' });
    const [note] = await findHandoverNotes('export');
    const answer = note.sections[0].answers[0].answer;
    expect(answer.length).toBeLessThanOrEqual(1501);
    expect(answer.endsWith('…')).toBe(true);
  });

  it('keeps the hit with its excerpt when the page cannot be read', async () => {
    search.mockResolvedValue([hit('900'), hit('901')]);
    read.mockImplementation(async (id) => {
      if (id === '900') throw new Error('403');
      return { id, title: hit(id).title, storage: renderedPage(), version: 1, url: '' };
    });
    const notes = await findHandoverNotes('export');
    expect(notes).toHaveLength(2);
    expect(notes[0]).toMatchObject({ pageId: '900', sections: [], excerpt: 'Handover from Priya, written with Last Word', leaver: 'Priya Sharma' });
    expect(notes[1].sections.length).toBeGreaterThan(0);
  });

  it('keeps the hit when the page is not in the handover format', async () => {
    search.mockResolvedValue([hit('900')]);
    read.mockResolvedValue({ id: '900', title: hit('900').title, storage: '<p>edited by hand</p>', version: 2, url: '' });
    const [note] = await findHandoverNotes('export');
    expect(note.sections).toEqual([]);
    expect(note.excerpt).toContain('Handover from Priya');
  });

  it('opens only the top three pages', async () => {
    search.mockResolvedValue(['1', '2', '3', '4', '5'].map(hit));
    read.mockResolvedValue({ id: 'x', title: '', storage: renderedPage(), version: 1, url: '' });
    const notes = await findHandoverNotes('');
    expect(read).toHaveBeenCalledTimes(3);
    expect(notes).toHaveLength(5);
    expect(notes[4].sections).toEqual([]);
  });

  it('passes the query to the search and returns nothing when nothing matches', async () => {
    search.mockResolvedValue([]);
    expect(await findHandoverNotes('billing')).toEqual([]);
    expect(search).toHaveBeenCalledWith('billing', 5);
  });
});
