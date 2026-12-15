// Teamwork Graph identifies everything by ARI. These helpers build and read the few shapes Last Word uses.

export const userAri = (accountId: string): string => `ari:cloud:identity::user/${accountId}`;

export const pageAri = (cloudId: string, pageId: string): string => `ari:cloud:confluence:${cloudId}:page/${pageId}`;

export const issueAri = (cloudId: string, issueId: string): string => `ari:cloud:jira:${cloudId}:issue/${issueId}`;

// The last path segment of an ARI: a page id, an issue id or an account id.
export function ariTail(ari: string): string {
  const slash = ari.lastIndexOf('/');
  return slash === -1 ? ari : ari.slice(slash + 1);
}

export function accountIdFromAri(ari: string | undefined): string | undefined {
  if (!ari) return undefined;
  return ari.startsWith('ari:cloud:identity::user/') ? ariTail(ari) : undefined;
}
