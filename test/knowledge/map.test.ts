import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../src/graph/read', () => ({
  readMyContent: vi.fn(),
  readPageContributors: vi.fn(),
  readMyAssignedWork: vi.fn(),
  readCommenters: vi.fn(),
  readMyGoals: vi.fn(),
}));
vi.mock('../../src/clients/confluence', () => ({ searchMyPages: vi.fn(), getPageAuthors: vi.fn() }));
vi.mock('../../src/clients/jira', () => ({ searchMyOpenIssues: vi.fn() }));
vi.mock('@forge/api', () => ({ default: {} }));

import { getPageAuthors, searchMyPages } from '../../src/clients/confluence';
import { GraphUnavailableError } from '../../src/clients/graph';
import { searchMyOpenIssues } from '../../src/clients/jira';
import { readCommenters, readMyAssignedWork, readMyContent, readMyGoals, readPageContributors } from '../../src/graph/read';
import { buildKnowledgeMap } from '../../src/knowledge/map';

const now = new Date('2026-12-15T00:00:00Z');

beforeEach(() => {
  vi.mocked(readMyContent).mockResolvedValue({
    complete: true,
    nodes: [
      { __typename: 'ConfluencePage', id: 'ari:page/1', pageId: '1', title: 'Runbook', lastUpdatedAt: '2026-12-10T00:00:00Z' },
      { __typename: 'ConfluencePage', id: 'ari:page/2', pageId: '2', title: 'Onboarding', lastUpdatedAt: '2026-12-01T00:00:00Z' },
    ],
  });
  vi.mocked(readPageContributors).mockImplementation(async (ari) => ({
    complete: true,
    nodes: ari === 'ari:page/1' ? [{ accountId: 'me' }] : [{ accountId: 'me' }, { accountId: 'ana', name: 'Ana' }],
  }));
  vi.mocked(readMyAssignedWork).mockResolvedValue({
    complete: true,
    nodes: [
      { id: 'ari:issue/7', issueId: '7', key: 'PAY-7', summary: 'Retry payouts', status: { name: 'In Progress' }, reporter: { accountId: 'lee' } },
      { id: 'ari:issue/8', issueId: '8', key: 'PAY-8', summary: 'Done thing', resolvedAt: '2026-11-01T00:00:00Z' },
    ],
  });
  vi.mocked(readCommenters).mockResolvedValue([{ accountId: 'me' }]);
  vi.mocked(readMyGoals).mockResolvedValue({ complete: true, nodes: [{ __typename: 'AtlassianGoal', id: 'ari:goal/1', name: 'Cut payout failures', owner: { accountId: 'me' } }] });
});

describe('buildKnowledgeMap', () => {
  it('marks items nobody else touched as only you, and ranks them first', async () => {
    const map = await buildKnowledgeMap('me', now);
    expect(map.source).toBe('graph');
    expect(map.gaps).toEqual([]);
    const byTitle = Object.fromEntries(map.items.map((i) => [i.title, i]));
    expect(byTitle.Runbook.onlyYou).toBe(true);
    expect(byTitle.Onboarding.onlyYou).toBe(false);
    expect(byTitle.Onboarding.others).toEqual([{ accountId: 'ana', name: 'Ana' }]);
    // The reporter knows it exists, but nobody else has commented, so it is still only yours.
    expect(byTitle['PAY-7 Retry payouts'].onlyYou).toBe(true);
    expect(map.items.some((i) => i.title.startsWith('PAY-8'))).toBe(false);
    expect(map.items.at(-1)?.title).toBe('Onboarding');
  });

  it('falls back to search when the graph is down, and says so', async () => {
    vi.mocked(readMyContent).mockRejectedValue(new GraphUnavailableError('HTTP 403'));
    vi.mocked(readMyAssignedWork).mockRejectedValue(new GraphUnavailableError('HTTP 403'));
    vi.mocked(readMyGoals).mockRejectedValue(new GraphUnavailableError('HTTP 403'));
    vi.mocked(searchMyPages).mockResolvedValue([{ id: '1', title: 'Runbook', url: 'u' }]);
    vi.mocked(getPageAuthors).mockResolvedValue(['me']);
    vi.mocked(searchMyOpenIssues).mockResolvedValue([]);
    const map = await buildKnowledgeMap('me', now);
    expect(map.source).toBe('rest');
    expect(map.items).toHaveLength(1);
    expect(map.items[0]).toMatchObject({ id: 'page:1', onlyYou: true });
    expect(map.gaps.join(' ')).toContain('Confluence search');
    expect(map.gaps.join(' ')).toContain('goals and projects could not be read');
  });

  it('does not call a page only yours when its contributors could not be read', async () => {
    vi.mocked(readPageContributors).mockRejectedValue(new Error('boom'));
    const map = await buildKnowledgeMap('me', now);
    expect(map.items.find((i) => i.title === 'Runbook')?.onlyYou).toBe(false);
    expect(map.gaps.join(' ')).toContain('contributors could not be read');
  });
});
