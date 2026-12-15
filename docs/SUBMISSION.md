# Submission draft (Devpost)

## Tagline
Capture what only you know before you leave, and find it after.

## Inspiration
Every team has lost a runbook, a reason or a contact when someone left. Handover docs get written in a rush, from memory, and miss exactly the things nobody else knew to ask about.

## What it does
- Maps the leaver's pages, open work and goals with the Teamwork Graph, and marks what nobody else has worked on.
- Writes one or two specific questions per risky item with Forge LLM, from the item's own text.
- Interviews the leaver in the app or in Rovo chat, and shows "still only in your head" dropping as they answer.
- Publishes a handover page and leaves a note on each source page and work item.
- Lets successors ask the Last Word agent, or any MCP client, what the leaver said.

## How we built it
Forge (UI Kit, resolvers, KVS, Forge LLM), Rovo agent with three actions, a Rovo MCP tool, Teamwork Graph curated queries (`atlassianUserContent`, `confluencePageContributors`, `atlassianUserAssignedJiraWorkItems`, `jiraWorkItemComments`, `atlassianUserGoalsAndProjects`) with a Confluence and Jira REST fallback. Everything runs as the user.

## Challenges
<!-- Sid: fill in from real deployment (graph scopes returning empty lists, Rovo confirmation batching, resolver time limits). -->

## Accomplishments
<!-- Sid: fill in. -->

## What's next
Reminders when someone's leave date is set in HR tools, a team-level view for managers that shows only counts (never answers), and handover pages kept fresh as the successor adds to them.

## Bonus
Best Use of Teamwork Graph.
