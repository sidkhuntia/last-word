import { GraphUnavailableError } from '../clients/graph';
import { getPageAuthors, searchMyPages } from '../clients/confluence';
import { searchMyOpenIssues } from '../clients/jira';
import { readCommenters, readMyAssignedWork, readMyContent, readMyGoals, readPageContributors, type GraphUser } from '../graph/read';
import { ariTail } from '../shared/ari';
import { log } from '../shared/log';
import type { KnowledgeItem, MapSource, Person } from '../shared/types';
import { rankItems } from './rank';

type Draft = Omit<KnowledgeItem, 'score'>;

// Per-item lookups are the slow part, so only the most recent ones get them. The rest are listed without a
// verdict on who else knows them rather than being guessed as "only you".
const CONTRIBUTOR_LOOKUPS = 25;
const COMMENT_LOOKUPS = 20;

export interface KnowledgeMap {
  items: KnowledgeItem[];
  source: MapSource;
  gaps: string[];
}

function others(people: (GraphUser | Person)[], me: string): Person[] {
  const seen = new Map<string, Person>();
  for (const person of people) {
    if (person.accountId && person.accountId !== me && !seen.has(person.accountId)) {
      seen.set(person.accountId, { accountId: person.accountId, name: person.name });
    }
  }
  return [...seen.values()];
}

function settled<T>(results: PromiseSettledResult<T>[]): (T | undefined)[] {
  return results.map((result) => (result.status === 'fulfilled' ? result.value : undefined));
}

async function pagesFromGraph(me: string, gaps: string[]): Promise<Draft[]> {
  const { nodes, complete } = await readMyContent(me);
  if (!complete) gaps.push('You created more pages than Last Word reads at once, so the oldest ones are not listed.');
  const pages = nodes.filter((node) => node.id && node.title && node.status !== 'ARCHIVED' && node.status !== 'TRASHED');
  pages.sort((a, b) => (b.lastUpdatedAt ?? '').localeCompare(a.lastUpdatedAt ?? ''));
  const lookups = settled(await Promise.allSettled(pages.slice(0, CONTRIBUTOR_LOOKUPS).map((page) => readPageContributors(page.id!))));
  if (lookups.some((lookup) => lookup === undefined)) gaps.push('Some page contributors could not be read, so those pages are not marked as only yours.');
  if (pages.length > CONTRIBUTOR_LOOKUPS) gaps.push(`Contributors were checked on your ${CONTRIBUTOR_LOOKUPS} most recent pages only.`);
  return pages.map((page, index) => {
    const lookup = lookups[index];
    const people = lookup ? others(lookup.nodes, me) : [];
    const isPage = page.__typename !== 'ConfluenceBlogPost';
    // Page ARIs end in /page/<id>. Blog posts get no pageId because the page-only endpoints would reject it.
    const pageId = isPage ? page.pageId || ariTail(page.id!) : undefined;
    return {
      id: page.id!,
      kind: isPage ? 'page' : 'blogpost',
      title: page.title!,
      url: page.webUrl,
      ref: pageId ? { pageId } : undefined,
      updatedAt: page.lastUpdatedAt,
      others: people,
      onlyYou: lookup !== undefined && people.length === 0,
      why: isPage ? 'You created this page' : 'You wrote this blog post',
    };
  });
}

async function pagesFromRest(me: string, gaps: string[]): Promise<Draft[]> {
  const pages = await searchMyPages(60);
  const authors = settled(await Promise.allSettled(pages.slice(0, CONTRIBUTOR_LOOKUPS).map((page) => getPageAuthors(page.id))));
  if (pages.length > CONTRIBUTOR_LOOKUPS) gaps.push(`Editors were checked on your ${CONTRIBUTOR_LOOKUPS} most recent pages only.`);
  return pages.map((page, index) => {
    const ids = authors[index];
    const people = ids ? others(ids.map((accountId) => ({ accountId })), me) : [];
    return {
      id: `page:${page.id}`,
      kind: 'page',
      title: page.title,
      url: page.url,
      ref: { pageId: page.id },
      updatedAt: page.lastModified,
      others: people,
      onlyYou: ids !== undefined && people.length === 0,
      why: 'You created this page',
    };
  });
}

async function workFromGraph(me: string, gaps: string[]): Promise<Draft[]> {
  const { nodes, complete } = await readMyAssignedWork(me);
  if (!complete) gaps.push('You have more assigned work than Last Word reads at once, so some is not listed.');
  const open = nodes.filter((item) => item.id && item.key && !item.resolvedAt);
  const lookups = settled(await Promise.allSettled(open.slice(0, COMMENT_LOOKUPS).map((item) => readCommenters(item.id!))));
  if (lookups.some((lookup) => lookup === undefined)) gaps.push('Some work item comments could not be read, so those work items are not marked as only yours.');
  if (open.length > COMMENT_LOOKUPS) gaps.push(`Comments were checked on your ${COMMENT_LOOKUPS} most recent work items only.`);
  return open.map((item, index) => {
    const commenters = lookups[index];
    const people = others([...(commenters ?? []), ...(item.reporter ? [item.reporter] : [])], me);
    const nobodyElseCommented = commenters !== undefined && others(commenters, me).length === 0;
    return {
      id: item.id!,
      kind: 'work-item',
      title: `${item.key} ${item.summary ?? ''}`.trim(),
      url: item.webUrl,
      ref: { issueKey: item.key, issueId: item.issueId },
      status: item.status?.name,
      // No updatedAt: a due date is not activity, and the query has no last-updated field.
      others: people,
      onlyYou: nobodyElseCommented,
      why: nobodyElseCommented ? 'Assigned to you, and nobody else has commented in six months' : 'Assigned to you',
    };
  });
}

async function workFromRest(me: string): Promise<Draft[]> {
  const issues = await searchMyOpenIssues(me, 50);
  return issues.map((issue) => {
    const commented = issue.others.length > 0;
    return {
      id: `issue:${issue.key}`,
      kind: 'work-item',
      title: `${issue.key} ${issue.summary}`,
      url: issue.url,
      ref: { issueKey: issue.key, issueId: issue.id },
      status: issue.status,
      updatedAt: issue.updated,
      others: issue.others,
      onlyYou: !commented,
      why: commented ? 'Assigned to you' : 'Assigned to you, and nobody else has commented',
    };
  });
}

async function goalsFromGraph(me: string): Promise<Draft[]> {
  const { nodes } = await readMyGoals(me);
  return nodes
    .filter((node) => node.id && node.name && (!node.owner?.accountId || node.owner.accountId === me))
    .map((node) => {
      const isGoal = node.__typename !== 'AtlassianProject';
      return {
        id: node.id!,
        kind: isGoal ? 'goal' : 'project',
        title: node.key ? `${node.name} (${node.key})` : node.name!,
        url: node.url,
        updatedAt: node.dueDateEndedAt ?? undefined,
        others: [],
        onlyYou: true,
        why: isGoal ? 'You own this goal' : 'You own this project',
      };
    });
}

// Reads one source from the graph first, then from REST. A failure is written down as a gap, never swallowed,
// so a map built from half its sources says so.
async function withFallback(
  label: string,
  fromGraph: () => Promise<Draft[]>,
  fromRest: (() => Promise<Draft[]>) | undefined,
  used: Set<'graph' | 'rest'>,
  gaps: string[],
): Promise<Draft[]> {
  try {
    const items = await fromGraph();
    used.add('graph');
    return items;
  } catch (err) {
    log('map_graph_fallback', { source: label, graphDown: err instanceof GraphUnavailableError });
  }
  if (!fromRest) {
    gaps.push(`Your ${label} could not be read from the Teamwork Graph.`);
    return [];
  }
  try {
    const items = await fromRest();
    used.add('rest');
    gaps.push(`Your ${label} came from ${label === 'pages' ? 'Confluence' : 'Jira'} search because the Teamwork Graph was not available.`);
    return items;
  } catch (err) {
    log('map_rest_failed', { source: label });
    gaps.push(`Your ${label} could not be read.`);
    return [];
  }
}

export async function buildKnowledgeMap(me: string, now = new Date()): Promise<KnowledgeMap> {
  const gaps: string[] = [];
  const used = new Set<'graph' | 'rest'>();
  const [pages, work, goals] = await Promise.all([
    withFallback('pages', () => pagesFromGraph(me, gaps), () => pagesFromRest(me, gaps), used, gaps),
    withFallback('open work', () => workFromGraph(me, gaps), () => workFromRest(me), used, gaps),
    withFallback('goals and projects', () => goalsFromGraph(me), undefined, used, gaps),
  ]);
  const all = [...pages, ...work, ...goals];
  const items = rankItems(all, now);
  if (all.length > items.length) gaps.push(`Showing the ${items.length} items that matter most out of ${all.length}.`);
  const source: MapSource = used.size === 2 ? 'mixed' : used.has('rest') ? 'rest' : 'graph';
  log('map_built', { items: items.length, onlyYou: items.filter((i) => i.onlyYou).length, source, gaps: gaps.length });
  return { items, source, gaps };
}
