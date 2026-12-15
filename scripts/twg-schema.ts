import { writeFileSync } from 'node:fs';
import { basicAuth, siteHost } from './lib/atlassian';
import { fail, loadSeedEnv, requireEnv } from './lib/env';

// Downloads the Teamwork Graph schema (SDL) for your site so twg-check can validate Last Word's queries against it.
// The schema endpoint accepts basic auth; data queries do not, which is why the app itself calls the graph as the user.

export const SCHEMA_FILE = 'scripts/twg-schema.graphql';

async function main(): Promise<void> {
  loadSeedEnv();
  const host = siteHost(requireEnv('SITE', 'Set it to your site, for example sidkhuntia.atlassian.net.'));
  const account = { email: requireEnv('LEAVER_EMAIL', 'Any account on the site.'), token: requireEnv('LEAVER_TOKEN', 'Its API token.') };
  const res = await fetch(`https://${host}/gateway/api/graphql/twg/schema`, { headers: { Authorization: basicAuth(account) } });
  if (!res.ok) throw new Error(`Schema download failed with ${res.status}. Check SITE and the token.`);
  const sdl = await res.text();
  writeFileSync(SCHEMA_FILE, sdl);
  console.log(`Saved ${SCHEMA_FILE} (${Math.round(sdl.length / 1024)} KB). Now run pnpm twg:check.`);
}

main().catch(fail);
