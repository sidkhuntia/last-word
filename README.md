# Last Word

Capture what only you know before you leave, and find it after.

Last Word maps the pages, open work and goals you own with the Teamwork Graph, marks the ones nobody else has worked on, interviews you about them (in the app or in Rovo chat), and publishes a handover page in Confluence with a note on every page and work item you answered about. Whoever takes over can ask the Last Word agent in Rovo, use the **Find a handover** tab in the app (it works on sites without Rovo), or use any MCP client.

Built on Forge for Codegeist 2026. See `PROMPT.md` for the full design and the build plan.

## Requirements

- Node 22 or later and pnpm
- Forge CLI (`npm install -g @forge/cli`) and `forge login`
- A Confluence site (Jira on the same site is optional but makes the demo better) with Rovo enabled

## Deploy

```sh
pnpm install
pnpm typecheck && pnpm test
forge register          # writes the app id into manifest.yml
forge deploy
forge install           # pick Confluence on your site, then run it again for Jira on the same site
```

Open Confluence → Apps → **Last Word**.

After changing scopes in `manifest.yml`, run `forge deploy` and then `forge install --upgrade`.

## Check the Teamwork Graph queries against your site

The graph API is in Preview, and a wrong field or enum shows up as an empty list rather than an error. Before the first deploy:

```sh
cp .env.seed.example .env.seed   # fill in SITE, LEAVER_EMAIL and LEAVER_TOKEN at least
pnpm twg:schema                  # downloads your site's schema to scripts/twg-schema.graphql
pnpm twg:check                   # validates every query in src/graph/queries.ts
```

## Seed the demo

Fill in all of `.env.seed`, then:

```sh
pnpm seed
```

Use classic API tokens (id.atlassian.com → Security → API tokens → Create API token). A scoped token only covers one product, and the seed needs both Confluence and Jira. This creates six pages and four work items as the leaver, with a teammate's edits and comments on a few. Create one goal owned by the leaver in Atlassian Home by hand. Wait a few minutes for the graph to catch up before pressing Map my work.

## Rovo MCP

The app exposes one read-only MCP tool, `find_handover_notes`. A site admin opens admin.atlassian.com → the site → Connected apps → Last Word and turns on "Expose tools to MCP-compatible apps". It is per installation, so do it for the production install too. The server address is `https://mcp.atlassian.com/forge/<your app id>`.

## Privacy

Last Word is run by the person leaving. Their draft is stored in Forge storage under their account id, and only they can see or change it. All reads and writes run as that person, so Last Word never sees anything they can't. It reads work content only: pages, work items, comments and goals.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm typecheck` | TypeScript, no emit |
| `pnpm test` | Unit tests (vitest) |
| `pnpm lint` | `forge lint` |
| `pnpm seed` | Seeds demo pages and work items |
| `pnpm twg:schema` / `pnpm twg:check` | Download the graph schema and validate the queries |
