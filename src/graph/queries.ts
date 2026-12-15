// Curated Teamwork Graph queries. "query OP" is replaced with the lastword_<name> operation name at call time.
// Field names follow the object type reference (developer.atlassian.com/platform/teamwork-graph/api-reference);
// run `pnpm twg:check` against your site's schema before relying on a change here.

const PAGE_INFO = 'pageInfo { hasNextPage endCursor }';
const USER = '... on AtlassianUser { accountId name }';

// No page owner: Last Word doesn't use it, and on a real site some page owner came back without an accountId,
// which the schema marks non-null, so selecting it put a NullValueInNonNullableField error on every map.
export const MY_CONTENT = `query OP($userId: ID!, $since: String!, $after: String) {
  atlassianUserContent(userId: $userId, roles: [CREATED], since: $since, first: 25, after: $after) {
    edges {
      node {
        __typename
        ... on ConfluencePage { id pageId title webUrl status lastUpdatedAt }
        ... on ConfluenceBlogPost { id title lastUpdatedAt }
      }
    }
    ${PAGE_INFO}
  }
}`;

export const PAGE_CONTRIBUTORS = `query OP($id: ID!, $after: String) {
  confluencePageContributors(id: $id, first: 25, after: $after) {
    edges { node { ${USER} } }
    ${PAGE_INFO}
  }
}`;

export const MY_ASSIGNED_WORK = `query OP($userId: ID!, $after: String) {
  atlassianUserAssignedJiraWorkItems(userId: $userId, first: 25, after: $after) {
    edges {
      node {
        ... on JiraWorkItem {
          id issueId key summary webUrl dueAt resolvedAt
          status { name }
          reporter { ${USER} }
        }
      }
    }
    ${PAGE_INFO}
  }
}`;

export const WORK_ITEM_COMMENTS = `query OP($id: ID!, $since: String!, $after: String) {
  jiraWorkItemComments(id: $id, since: $since, first: 25, after: $after) {
    edges { node { ... on JiraWorkItemComment { id author { ${USER} } } } }
    ${PAGE_INFO}
  }
}`;

export const MY_GOALS = `query OP($userId: ID!, $after: String) {
  atlassianUserGoalsAndProjects(userId: $userId, roles: [OWNS], first: 25, after: $after) {
    edges {
      node {
        __typename
        ... on AtlassianGoal { id key name url dueDateEndedAt owner { ${USER} } }
        ... on AtlassianProject { id key name url owner { ${USER} } }
      }
    }
    ${PAGE_INFO}
  }
}`;

export const ALL_QUERIES: Record<string, string> = {
  myContent: MY_CONTENT,
  pageContributors: PAGE_CONTRIBUTORS,
  myAssignedWork: MY_ASSIGNED_WORK,
  workItemComments: WORK_ITEM_COMMENTS,
  myGoals: MY_GOALS,
};
