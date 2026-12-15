import { call, resolveSite, type Account } from './lib/atlassian';
import { fail, loadSeedEnv, requireEnv } from './lib/env';
import { ISSUES, PAGES, TEAMMATE_EDIT } from './seed-data';

// Seeds the demo: pages and work items created by the leaver, with a teammate's edits and comments on a few.
// Run it once; it skips pages whose title already exists in the space.

const adf = (text: string) => ({ type: 'doc', version: 1, content: [{ type: 'paragraph', content: [{ type: 'text', text }] }] });

async function main(): Promise<void> {
  loadSeedEnv();
  const site = await resolveSite(requireEnv('SITE', 'Set it to your site, for example sidkhuntia.atlassian.net.'));
  const leaver: Account = {
    email: requireEnv('LEAVER_EMAIL', 'The account that will run Last Word in the demo.'),
    token: requireEnv('LEAVER_TOKEN', 'A scoped API token for the leaver.'),
  };
  const teammate: Account = {
    email: requireEnv('TEAMMATE_EMAIL', 'A second account on the same site.'),
    token: requireEnv('TEAMMATE_TOKEN', 'A scoped API token for the teammate.'),
  };
  const spaceKey = requireEnv('SPACE_KEY', 'An existing Confluence space both accounts can edit.');
  const projectKey = process.env.JIRA_PROJECT?.trim();

  const spaces = await call<{ results: { id: string }[] }>(site, leaver, 'confluence', `/wiki/api/v2/spaces?keys=${encodeURIComponent(spaceKey)}`);
  const spaceId = spaces.results[0]?.id;
  if (!spaceId) throw new Error(`Space ${spaceKey} was not found, or the leaver cannot see it.`);

  for (const page of PAGES) {
    const existing = await call<{ results: { id: string }[] }>(
      site, leaver, 'confluence', `/wiki/api/v2/spaces/${spaceId}/pages?title=${encodeURIComponent(page.title)}`,
    );
    if (existing.results.length) {
      console.log(`skip  ${page.title} (already there)`);
      continue;
    }
    const created = await call<{ id: string; version: { number: number } }>(site, leaver, 'confluence', '/wiki/api/v2/pages', {
      method: 'POST',
      body: { spaceId, status: 'current', title: page.title, body: { representation: 'storage', value: page.body } },
    });
    console.log(`page  ${page.title}`);
    if (page.sharedWithTeammate) {
      await call(site, teammate, 'confluence', `/wiki/api/v2/pages/${created.id}`, {
        method: 'PUT',
        body: {
          id: created.id,
          status: 'current',
          title: page.title,
          body: { representation: 'storage', value: `${page.body}${TEAMMATE_EDIT}` },
          version: { number: created.version.number + 1, message: 'Team edit' },
        },
      });
      console.log('      edited by the teammate');
    }
  }

  if (!projectKey) {
    console.log('JIRA_PROJECT is empty, so no work items were created.');
    return;
  }
  const me = await call<{ accountId: string }>(site, leaver, 'jira', '/rest/api/3/myself');
  const types = await call<{ issueTypes: { id: string; name: string; subtask: boolean }[] }>(
    site, leaver, 'jira', `/rest/api/3/issue/createmeta/${encodeURIComponent(projectKey)}/issuetypes`,
  );
  const type = types.issueTypes.find((t) => t.name === 'Task') ?? types.issueTypes.find((t) => !t.subtask);
  if (!type) throw new Error(`Project ${projectKey} has no issue type the seed can use.`);
  for (const issue of ISSUES) {
    const created = await call<{ key: string }>(site, leaver, 'jira', '/rest/api/3/issue', {
      method: 'POST',
      body: {
        fields: {
          project: { key: projectKey },
          issuetype: { id: type.id },
          summary: issue.summary,
          description: adf(issue.description),
          assignee: { accountId: me.accountId },
        },
      },
    });
    console.log(`issue ${created.key} ${issue.summary}`);
    if (issue.teammateComment) {
      await call(site, teammate, 'jira', `/rest/api/3/issue/${created.key}/comment`, { method: 'POST', body: { body: adf(issue.teammateComment) } });
      console.log('      commented on by the teammate');
    }
  }
  console.log('\nDone. The Teamwork Graph can take a few minutes to show new pages and work items.');
  console.log('Goals are not seeded: create one goal owned by the leaver in Atlassian Home (for example "Cut payout failures by half").');
}

main().catch(fail);
