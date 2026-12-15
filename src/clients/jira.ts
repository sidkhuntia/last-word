import api, { route } from '@forge/api';
import type { Route } from '@forge/api';
import { httpError } from '../shared/errors';
import { adfToText } from '../shared/text';

const FIXES: Record<number, string> = {
  401: 'Check Jira is connected to the same Last Word installation as Confluence, then run forge install --upgrade.',
  404: 'Jira may not be connected to this Last Word installation, or you cannot see this work item.',
};

interface Init {
  method?: string;
  body?: unknown;
}

async function jira<T>(target: Route, init: Init = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (init.body !== undefined) headers['Content-Type'] = 'application/json';
  const response = await api.asUser().requestJira(target, {
    method: init.method ?? 'GET',
    headers,
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) throw httpError('Jira', response.status, FIXES[response.status]);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

interface CommentDto {
  author?: { accountId?: string; displayName?: string };
  body?: unknown;
}

interface IssueDto {
  id: string;
  key: string;
  self?: string;
  fields: {
    summary?: string;
    description?: unknown;
    status?: { name?: string };
    updated?: string;
    duedate?: string | null;
    reporter?: { accountId?: string; displayName?: string } | null;
    comment?: { comments?: CommentDto[] };
  };
}

export interface OpenIssue {
  id: string;
  key: string;
  summary: string;
  status: string;
  updated?: string;
  url: string;
  // Other people who reported or commented on it.
  others: { accountId: string; name?: string }[];
}

const browseUrl = (self: string | undefined, key: string) => (self ? `${new URL(self).origin}/browse/${key}` : `/browse/${key}`);

// The REST fallback for the graph's assigned-work read.
export async function searchMyOpenIssues(me: string, limit: number): Promise<OpenIssue[]> {
  const result = await jira<{ issues?: IssueDto[] }>(route`/rest/api/3/search/jql`, {
    method: 'POST',
    body: {
      jql: 'assignee = currentUser() AND resolution = EMPTY ORDER BY updated DESC',
      fields: ['summary', 'status', 'updated', 'reporter', 'comment'],
      maxResults: limit,
    },
  });
  return (result.issues ?? []).map((issue) => {
    const people = new Map<string, string | undefined>();
    const reporter = issue.fields.reporter;
    if (reporter?.accountId && reporter.accountId !== me) people.set(reporter.accountId, reporter.displayName);
    for (const comment of issue.fields.comment?.comments ?? []) {
      const id = comment.author?.accountId;
      if (id && id !== me) people.set(id, comment.author?.displayName);
    }
    return {
      id: issue.id,
      key: issue.key,
      summary: issue.fields.summary ?? issue.key,
      status: issue.fields.status?.name ?? 'Unknown',
      updated: issue.fields.updated,
      url: browseUrl(issue.self, issue.key),
      others: [...people].map(([accountId, name]) => ({ accountId, name })),
    };
  });
}

export interface IssueText {
  key: string;
  summary: string;
  description: string;
  recentComments: string[];
}

export async function getIssueText(key: string): Promise<IssueText> {
  const issue = await jira<IssueDto>(route`/rest/api/3/issue/${key}?fields=summary,description,comment`);
  const comments = issue.fields.comment?.comments ?? [];
  return {
    key: issue.key,
    summary: issue.fields.summary ?? issue.key,
    description: adfToText(issue.fields.description).trim(),
    recentComments: comments.slice(-3).map((c) => adfToText(c.body).trim()).filter(Boolean),
  };
}

export async function addIssueComment(key: string, adf: unknown): Promise<void> {
  await jira(route`/rest/api/3/issue/${key}/comment`, { method: 'POST', body: { body: adf } });
}
