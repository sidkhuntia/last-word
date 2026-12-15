import { queryAllPages, type GraphConnection } from '../clients/graph';
import { userAri } from '../shared/ari';
import { MY_ASSIGNED_WORK, MY_CONTENT, MY_GOALS, PAGE_CONTRIBUTORS, WORK_ITEM_COMMENTS } from './queries';

export interface GraphUser {
  accountId?: string;
  name?: string;
}

export interface GraphContent {
  __typename?: string;
  id?: string;
  pageId?: string;
  title?: string;
  webUrl?: string;
  status?: string;
  lastUpdatedAt?: string;
  owner?: GraphUser | null;
}

export interface GraphWorkItem {
  id?: string;
  issueId?: string;
  key?: string;
  summary?: string;
  webUrl?: string;
  dueAt?: string | null;
  resolvedAt?: string | null;
  status?: { name?: string } | null;
  reporter?: GraphUser | null;
}

export interface GraphGoalOrProject {
  __typename?: string;
  id?: string;
  key?: string;
  name?: string;
  url?: string;
  dueDateEndedAt?: string | null;
  owner?: GraphUser | null;
}

interface CommentNode {
  id?: string;
  author?: GraphUser | null;
}

const pick = (field: string) => (data: Record<string, unknown>) => data[field] as GraphConnection<never> | undefined;

// Pages and blog posts the person created in the last year. Four pages of 25 is plenty for a handover.
export const readMyContent = (accountId: string) =>
  queryAllPages<GraphContent>('myContent', MY_CONTENT, { userId: userAri(accountId), since: 'P365D' }, pick('atlassianUserContent'), 4);

export const readPageContributors = (pageAri: string) =>
  queryAllPages<GraphUser>('pageContributors', PAGE_CONTRIBUTORS, { id: pageAri }, pick('confluencePageContributors'), 2);

export const readMyAssignedWork = (accountId: string) =>
  queryAllPages<GraphWorkItem>('myAssignedWork', MY_ASSIGNED_WORK, { userId: userAri(accountId) }, pick('atlassianUserAssignedJiraWorkItems'), 4);

export async function readCommenters(workItemAri: string): Promise<GraphUser[]> {
  const { nodes } = await queryAllPages<CommentNode>(
    'workItemComments',
    WORK_ITEM_COMMENTS,
    { id: workItemAri, since: 'P180D' },
    pick('jiraWorkItemComments'),
    2,
  );
  return nodes.flatMap((comment) => (comment.author ? [comment.author] : []));
}

export const readMyGoals = (accountId: string) =>
  queryAllPages<GraphGoalOrProject>('myGoals', MY_GOALS, { userId: userAri(accountId) }, pick('atlassianUserGoalsAndProjects'), 2);
