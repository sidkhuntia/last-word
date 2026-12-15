import api, { route } from '@forge/api';
import type { Route } from '@forge/api';
import { httpError } from '../shared/errors';

const FIXES: Record<number, string> = {
  401: 'Check Last Word is installed in Confluence and has its Confluence scopes, then run forge install --upgrade.',
  403: 'You may not have permission for this page or space.',
};

interface Init {
  method?: string;
  body?: unknown;
}

// Every Confluence call runs as the person using Last Word, so it can only read and write what they can.
async function confluence<T>(target: Route, init: Init = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await api.asUser().requestConfluence(target, {
    method: init.method ?? 'GET',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) throw httpError('Confluence', response.status, FIXES[response.status]);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

interface Links {
  base?: string;
  webui?: string;
}

export interface PageBody {
  id: string;
  title: string;
  storage: string;
  version: number;
  url: string;
}

export interface SpaceSummary {
  id: string;
  key: string;
  name: string;
}

export interface PageRef {
  id: string;
  title: string;
  url: string;
  lastModified?: string;
}

const pageUrl = (links: Links | undefined) => `${links?.base ?? ''}${links?.webui ?? ''}`;

export async function getPage(pageId: string): Promise<PageBody> {
  const page = await confluence<{
    id: string;
    title: string;
    version?: { number?: number };
    body?: { storage?: { value?: string } };
    _links?: Links;
  }>(route`/wiki/api/v2/pages/${pageId}?body-format=storage`);
  return {
    id: page.id,
    title: page.title,
    storage: page.body?.storage?.value ?? '',
    version: page.version?.number ?? 1,
    url: pageUrl(page._links),
  };
}

// Account ids of everyone who saved a version of the page, newest first. Used when the graph can't say.
export async function getPageAuthors(pageId: string): Promise<string[]> {
  const versions = await confluence<{ results?: { authorId?: string }[] }>(route`/wiki/api/v2/pages/${pageId}/versions?limit=50`);
  return [...new Set((versions.results ?? []).flatMap((v) => (v.authorId ? [v.authorId] : [])))];
}

// Pages the current user created in the last year, through CQL. The REST fallback for the graph's content read.
export async function searchMyPages(limit: number): Promise<PageRef[]> {
  const cql = 'creator = currentUser() AND type = page AND lastmodified > now("-365d") ORDER BY lastmodified DESC';
  const result = await confluence<{
    results?: { content?: { id?: string; title?: string; _links?: Links }; lastModified?: string; url?: string }[];
    _links?: Links;
  }>(route`/wiki/rest/api/search?cql=${cql}&limit=${limit}`);
  const base = result._links?.base ?? '';
  return (result.results ?? []).flatMap((hit) => {
    const id = hit.content?.id;
    if (!id) return [];
    return [{ id, title: hit.content?.title ?? 'Untitled', url: `${base}${hit.content?._links?.webui ?? hit.url ?? ''}`, lastModified: hit.lastModified }];
  });
}

export interface SearchHit {
  pageId: string;
  title: string;
  url: string;
  excerpt: string;
}

// Handover pages carry the label below, so a successor's search only covers what Last Word published and the
// searcher can see.
export const HANDOVER_LABEL = 'last-word-handover';

export async function searchHandoverPages(terms: string, limit: number): Promise<SearchHit[]> {
  const safeTerms = terms.replace(/["\\]/g, ' ').trim();
  const cql = `label = "${HANDOVER_LABEL}" AND type = page${safeTerms ? ` AND text ~ "${safeTerms}"` : ''} ORDER BY lastmodified DESC`;
  const result = await confluence<{
    results?: { content?: { id?: string; title?: string; _links?: Links }; excerpt?: string }[];
    _links?: Links;
  }>(route`/wiki/rest/api/search?cql=${cql}&limit=${limit}&excerpt=highlight_unescaped`);
  const base = result._links?.base ?? '';
  return (result.results ?? []).flatMap((hit) => {
    const id = hit.content?.id;
    if (!id) return [];
    const excerpt = (hit.excerpt ?? '').replace(/@@@hl@@@|@@@endhl@@@/g, '');
    return [{ pageId: id, title: hit.content?.title ?? 'Handover', url: `${base}${hit.content?._links?.webui ?? ''}`, excerpt }];
  });
}

export async function listSpaces(): Promise<SpaceSummary[]> {
  const result = await confluence<{ results?: { id: string; key: string; name: string }[] }>(
    route`/wiki/api/v2/spaces?limit=100&status=current&sort=name`,
  );
  return (result.results ?? []).map(({ id, key, name }) => ({ id, key, name }));
}

export async function createPage(input: { spaceId: string; title: string; storage: string }): Promise<PageRef> {
  const page = await confluence<{ id: string; title: string; _links?: Links }>(route`/wiki/api/v2/pages`, {
    method: 'POST',
    body: { spaceId: input.spaceId, status: 'current', title: input.title, body: { representation: 'storage', value: input.storage } },
  });
  return { id: page.id, title: page.title, url: pageUrl(page._links) };
}

export async function addLabel(pageId: string, label: string): Promise<void> {
  await confluence(route`/wiki/rest/api/content/${pageId}/label`, { method: 'POST', body: [{ prefix: 'global', name: label }] });
}

export async function addFooterComment(pageId: string, storage: string): Promise<void> {
  await confluence(route`/wiki/api/v2/footer-comments`, {
    method: 'POST',
    body: { pageId, body: { representation: 'storage', value: storage } },
  });
}

export async function getCurrentUserName(): Promise<string> {
  const user = await confluence<{ displayName?: string; publicName?: string }>(route`/wiki/rest/api/user/current`);
  return user.displayName ?? user.publicName ?? 'Someone';
}
