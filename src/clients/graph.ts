import api from '@forge/api';
import { LastWordError } from '../shared/errors';
import { log } from '../shared/log';

// Teamwork Graph needs every operation named "<company>_<operation>". A badly named operation comes back as
// HTTP 200 with a DataFetchingException, so names are built here and nowhere else.
const OPERATION_PREFIX = 'lastword_';
const MAX_ATTEMPTS = 3;
const RETRYABLE_STATUS = new Set([429, 502, 503, 504]);

export interface GraphConnection<T> {
  edges?: ({ node?: T | null } | null)[] | null;
  pageInfo?: { hasNextPage?: boolean; endCursor?: string | null } | null;
}

interface GraphBody {
  data?: Record<string, unknown> | null;
  errors?: { message?: string; extensions?: { classification?: string; errorType?: string } }[];
}

export class GraphUnavailableError extends LastWordError {
  constructor(detail: string) {
    super('graph_unavailable', `The Teamwork Graph could not be read (${detail}).`);
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function errorSummary(body: GraphBody): string {
  const first = body.errors?.[0];
  return first?.extensions?.classification ?? first?.extensions?.errorType ?? first?.message?.slice(0, 80) ?? 'unknown error';
}

// Runs one query as the current user. Partial data with field errors is returned as-is; a response with errors
// and no data at all is a failure, never an empty result, so a refused read is not mistaken for "nothing there".
export async function queryGraph<T>(operation: string, document: string, variables: Record<string, unknown>): Promise<T> {
  const operationName = `${OPERATION_PREFIX}${operation}`;
  const text = document.replace(/query\s+OP\b/, `query ${operationName}`);
  let lastDetail = 'no response';
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const response = await api.asUser().requestTeamworkGraph(text, variables, operationName);
    if (RETRYABLE_STATUS.has(response.status)) {
      lastDetail = `HTTP ${response.status}`;
      await sleep(200 * attempt + Math.floor(Math.random() * 150));
      continue;
    }
    if (!response.ok) {
      log('graph_error', { operation, status: response.status });
      throw new GraphUnavailableError(`HTTP ${response.status}`);
    }
    const body = (await response.json()) as GraphBody;
    const hasData = body.data && Object.values(body.data).some((value) => value !== null);
    if (body.errors?.length) {
      log('graph_field_errors', { operation, count: body.errors.length, code: errorSummary(body) });
      if (!hasData) {
        if (errorSummary(body) === 'RATE_LIMIT_EXCEEDED' && attempt < MAX_ATTEMPTS) {
          await sleep(400 * attempt);
          continue;
        }
        throw new GraphUnavailableError(errorSummary(body));
      }
    }
    return (body.data ?? {}) as T;
  }
  throw new GraphUnavailableError(lastDetail);
}

export function nodesOf<T>(connection: GraphConnection<T> | null | undefined): T[] {
  return (connection?.edges ?? []).flatMap((edge) => (edge?.node ? [edge.node] : []));
}

// Follows endCursor until the connection ends or maxPages is reached. Short pages are not treated as the end,
// because the graph sometimes returns fewer rows while hasNextPage is still true.
export async function queryAllPages<T>(
  operation: string,
  document: string,
  variables: Record<string, unknown>,
  pick: (data: Record<string, unknown>) => GraphConnection<T> | null | undefined,
  maxPages: number,
): Promise<{ nodes: T[]; complete: boolean }> {
  const nodes: T[] = [];
  let after: string | null = null;
  for (let page = 0; page < maxPages; page += 1) {
    const data = await queryGraph<Record<string, unknown>>(operation, document, { ...variables, after });
    const connection = pick(data);
    nodes.push(...nodesOf(connection));
    const next = connection?.pageInfo;
    if (!next?.hasNextPage || !next.endCursor) return { nodes, complete: true };
    after = next.endCursor;
  }
  return { nodes, complete: false };
}
