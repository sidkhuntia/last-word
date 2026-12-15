import { vi } from 'vitest';

// Stand-in for @forge/api. `route` joins the template the way the real one does, encoding interpolated values.
export const requestJira = vi.fn();
export const requestConfluence = vi.fn();
export const requestTeamworkGraph = vi.fn();

export const forgeApiModule = {
  route: (strings: TemplateStringsArray, ...values: unknown[]) => ({
    value: strings.reduce((out, s, i) => `${out}${s}${values[i] === undefined ? '' : encodeURIComponent(String(values[i]))}`, ''),
  }),
  default: {
    asApp: () => ({ requestJira, requestConfluence }),
    asUser: () => ({ requestJira, requestConfluence, requestTeamworkGraph }),
  },
};

export function jsonResponse(body: unknown, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => body, text: async () => JSON.stringify(body) };
}

export const routeValue = (call: unknown[]) => (call[0] as { value: string }).value;

export function connection<T>(nodes: T[], endCursor?: string) {
  return { edges: nodes.map((node) => ({ node })), pageInfo: { hasNextPage: Boolean(endCursor), endCursor: endCursor ?? null } };
}
