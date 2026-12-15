// Minimal REST client for the seed and schema scripts. Uses basic auth with an email and a scoped API token,
// through api.atlassian.com, the same way Tracebind's seed scripts do.

export interface Site {
  host: string;
  cloudId: string;
}

export interface Account {
  email: string;
  token: string;
}

export const siteHost = (site: string) => site.replace(/^https?:\/\//, '').replace(/\/.*$/, '');

export async function resolveSite(site: string): Promise<Site> {
  const host = siteHost(site);
  const res = await fetch(`https://${host}/_edge/tenant_info`);
  if (!res.ok) throw new Error(`Could not find the site ${host} (${res.status}). Check SITE in .env.seed.`);
  const { cloudId } = (await res.json()) as { cloudId: string };
  return { host, cloudId };
}

export const basicAuth = (account: Account) => `Basic ${Buffer.from(`${account.email}:${account.token}`).toString('base64')}`;

export async function call<T>(site: Site, account: Account, product: 'jira' | 'confluence', path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`https://api.atlassian.com/ex/${product}/${site.cloudId}${path}`, {
    method: init.method ?? 'GET',
    headers: {
      Authorization: basicAuth(account),
      Accept: 'application/json',
      ...(init.body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!res.ok) {
    const hint = res.status === 401 || res.status === 403 ? ` Check ${account.email}'s token has the scopes listed in .env.seed.example.` : '';
    throw new Error(`${product} ${init.method ?? 'GET'} ${path} failed with ${res.status}.${hint} ${(await res.text()).slice(0, 200)}`);
  }
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}
