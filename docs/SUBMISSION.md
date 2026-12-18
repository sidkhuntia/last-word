# Submission draft (Devpost)

## Links
- Install link (Forge distribution, Confluence with optional Jira): https://developer.atlassian.com/console/install/faffddb6-c871-4fb4-b7ea-d7f11d6cabb4?signature=AYABeHHNw3WwKsre7pMfTh7pI%2FgAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBJs0xSE%2BhhCBfD7f8GYvQyQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNg7FkLMl8nuxVN3WAIBEIA7xTBkkLbDbg3jJJerzX7FQPP5acWl7yb8yfQuzjyci9oX1Il%2F3Glw7RaPCqCmdnRdRr7woxXBK5oTgXEAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgHV7UpStoG8777W3EIdO25sAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMwl61nntj5bz1Bv1vAgEQgDsIcvgcW77vxE4V0uTOi8tlo7wEteyUuaHxwIwTXOVXqnKJ6NlsHtojAPkBBOhkAGEcXLfJwOC7zaiJpgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAZsdPUc3NKu6%2FF2cfSLZkx4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAzidYqZyPlubvqHriICARCAO3%2Fs9kA37FPiglP2acfWPzQXUtc%2FqUGFOYFlzVsKHHItIUgX8g6tea3US7Gm6JF%2B6EAxLsE9ujVep6gPAgAAAAAMAAAQAAAAAAAAAAAAAAAAAKtyBWL6%2Fgb9dJoNmf3cV8v%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKiv6Q2b2uzYWQKQMnxAZuDe0vjQH8b8l%2B%2FPBQHgL%2FCtcmX2yf1crz5yZtpiCM7JND%2Ff9En%2FY8P7O36J%2BNFWtPsLmk%3D&product=confluence&product=jira
- Privacy policy: https://last-word-privacy.siddhartha-khuntia.workers.dev/
- Terms of service: https://last-word-privacy.siddhartha-khuntia.workers.dev/terms/
- Support tracker: https://github.com/sidkhuntia/last-word-privacy/issues
- Source: github.com/sidkhuntia/last-word (private until the video is recorded)

## Tagline
Capture what only you know before you leave, and find it after.

## Inspiration
Every team has lost a runbook, a reason or a contact when someone left. Handover docs get written in a rush, from memory, and miss exactly the things nobody else knew to ask about.

## What it does
- Maps the leaver's pages, open work and goals with the Teamwork Graph, and marks what nobody else has worked on.
- Writes one or two specific questions per risky item with Forge LLM, from the item's own text.
- Interviews the leaver in the app or in Rovo chat, and shows "still only in your head" dropping as they answer.
- Publishes a handover page and leaves a note on each source page and work item.
- Lets successors ask the Last Word agent in Rovo, search from a "Find a handover" tab inside the app (no Rovo needed), or use any MCP client, to get what the leaver said.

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
