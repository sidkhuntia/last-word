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
- The Teamwork Graph is in Preview, and a missing scope or a wrong enum comes back as an empty list, not an error. We check every query against the site's own schema before each deploy, and when the graph can't be read the page says so ("Your pages came from Confluence search because the Teamwork Graph was not available") and falls back to Confluence and Jira search instead of showing a quietly short list.
- Forge UI Kit sends each keystroke across a bridge, and a controlled text area re-rendered mid-typing and scrambled fast typing. The answer box is now uncontrolled and reads its text when you press Save.
- Confluence's label endpoint needs a classic scope on top of the granular one. Without it, publishing worked but never labelled the handover page, so a successor's search found nothing. We only caught it by searching as a second account.
- Rovo asks for confirmation on every non-read action, so the agent batches two or three answers per save to keep the interview from feeling like a form.
- Adding a scope in Forge is a major version and needs the admin to approve the upgrade, so the scope list was settled early.

## Accomplishments
- The whole loop runs on a real site: the graph maps 22 items (pages, three open work items, one goal), marks the 19 only the leaver touched, Forge LLM writes questions that name the item, and publishing creates a labelled handover page plus a note on each source page or work item.
- A second account (the successor) finds the published handover through search, using only what it is allowed to see.
- Everything runs as the person using it, and the draft is stored under their account only.

## What's next
Reminders when someone's leave date is set in HR tools, a team-level view for managers that shows only counts (never answers), and handover pages kept fresh as the successor adds to them.

## Bonus
Best Use of Teamwork Graph.
