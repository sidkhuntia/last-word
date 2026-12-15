import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/clients/confluence', () => ({
  HANDOVER_LABEL: 'last-word-handover',
  createPage: vi.fn(async () => ({ id: '900', title: 'Handover: Priya', url: 'https://x/wiki/900' })),
  addLabel: vi.fn(async () => undefined),
  addFooterComment: vi.fn(async () => undefined),
}));
vi.mock('../../src/clients/jira', () => ({ addIssueComment: vi.fn(async () => { throw new Error('no permission'); }) }));

import { addFooterComment, addLabel, createPage } from '../../src/clients/confluence';
import { httpError } from '../../src/shared/errors';
import { applyAnswers } from '../../src/handover/progress';
import { publishHandover } from '../../src/handover/publish';
import { handover } from '../fakes/handover';

const now = new Date('2026-12-15T00:00:00Z');

beforeEach(() => vi.clearAllMocks());

describe('publishHandover', () => {
  it('refuses to publish with no answers', async () => {
    await expect(publishHandover(handover(), { spaceId: 's', leaverName: 'Priya', addNotes: true }, now)).rejects.toMatchObject({ code: 'nothing_answered' });
  });

  it('creates and labels the page, notes each answered source, and counts failed notes', async () => {
    const h = applyAnswers(handover(), [{ questionId: 'p1#q1', answer: 'a' }, { questionId: 'w1#q1', answer: 'b' }], 'app', now).handover;
    const outcome = await publishHandover(h, { spaceId: 's', leaverName: 'Priya', addNotes: true }, now);
    expect(createPage).toHaveBeenCalledWith(expect.objectContaining({ spaceId: 's', title: 'Handover: Priya (2026-12-15)' }));
    expect(addLabel).toHaveBeenCalledWith('900', 'last-word-handover');
    expect(addFooterComment).toHaveBeenCalledWith('101', expect.stringContaining('https://x/wiki/900'));
    expect(outcome).toMatchObject({ notesAdded: 1, notesFailed: 1 });
    expect(outcome.handover).toMatchObject({ status: 'published', published: { id: '900', notesAdded: 1 } });
  });

  it('skips notes when asked', async () => {
    const h = applyAnswers(handover(), [{ questionId: 'p1#q1', answer: 'a' }], 'app', now).handover;
    await publishHandover(h, { spaceId: 's', leaverName: 'Priya', addNotes: false }, now);
    expect(addFooterComment).not.toHaveBeenCalled();
  });

  describe('duplicate titles', () => {
    const answered = () => applyAnswers(handover(), [{ questionId: 'p1#q1', answer: 'a' }], 'app', now).handover;
    const titles = () => vi.mocked(createPage).mock.calls.map(([input]) => input.title);

    it('retries with (2) when the space rejects the title', async () => {
      vi.mocked(createPage).mockRejectedValueOnce(httpError('Confluence', 400));
      await publishHandover(answered(), { spaceId: 's', leaverName: 'Priya', addNotes: false }, now);
      expect(titles()).toEqual(['Handover: Priya (2026-12-15)', 'Handover: Priya (2026-12-15) (2)']);
    });

    it('retries up to (3), then gives up and rethrows', async () => {
      for (let i = 0; i < 3; i += 1) vi.mocked(createPage).mockRejectedValueOnce(httpError('Confluence', 400));
      await expect(publishHandover(answered(), { spaceId: 's', leaverName: 'Priya', addNotes: false }, now)).rejects.toMatchObject({ code: 'http_400' });
      expect(titles()).toEqual(['Handover: Priya (2026-12-15)', 'Handover: Priya (2026-12-15) (2)', 'Handover: Priya (2026-12-15) (3)']);
    });

    it('does not retry other errors', async () => {
      vi.mocked(createPage).mockRejectedValueOnce(httpError('Confluence', 403));
      await expect(publishHandover(answered(), { spaceId: 's', leaverName: 'Priya', addNotes: false }, now)).rejects.toMatchObject({ code: 'http_403' });
      expect(createPage).toHaveBeenCalledTimes(1);
    });
  });
});
