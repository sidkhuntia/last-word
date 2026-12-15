import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@forge/api', async () => (await import('../fakes/fake-api')).forgeApiModule);

import { GraphUnavailableError, queryAllPages, queryGraph } from '../../src/clients/graph';
import { connection, jsonResponse, requestTeamworkGraph } from '../fakes/fake-api';

beforeEach(() => requestTeamworkGraph.mockReset());

describe('teamwork graph client', () => {
  it('names the operation lastword_<name> in both the document and the call', async () => {
    requestTeamworkGraph.mockResolvedValueOnce(jsonResponse({ data: { x: 1 } }));
    await queryGraph('myContent', 'query OP($a: ID!) { x }', { a: '1' });
    const [document, variables, operationName] = requestTeamworkGraph.mock.calls[0];
    expect(operationName).toBe('lastword_myContent');
    expect(document).toContain('query lastword_myContent(');
    expect(variables).toEqual({ a: '1' });
  });

  it('treats errors with no data as a failure, not an empty result', async () => {
    requestTeamworkGraph.mockResolvedValueOnce(jsonResponse({ data: { x: null }, errors: [{ message: 'User is not permitted to query this organization' }] }));
    await expect(queryGraph('q', 'query OP { x }', {})).rejects.toBeInstanceOf(GraphUnavailableError);
  });

  it('keeps partial data when only some fields failed', async () => {
    requestTeamworkGraph.mockResolvedValueOnce(jsonResponse({ data: { x: 1, y: null }, errors: [{ message: 'y failed' }] }));
    expect(await queryGraph('q', 'query OP { x y }', {})).toEqual({ x: 1, y: null });
  });

  it('retries a 429 and then succeeds', async () => {
    requestTeamworkGraph.mockResolvedValueOnce(jsonResponse({}, 429)).mockResolvedValueOnce(jsonResponse({ data: { x: 2 } }));
    expect(await queryGraph('q', 'query OP { x }', {})).toEqual({ x: 2 });
    expect(requestTeamworkGraph).toHaveBeenCalledTimes(2);
  });

  it('follows cursors and reports when it stopped early', async () => {
    requestTeamworkGraph
      .mockResolvedValueOnce(jsonResponse({ data: { list: connection([{ id: 'a' }], 'c1') } }))
      .mockResolvedValueOnce(jsonResponse({ data: { list: connection([{ id: 'b' }], 'c2') } }));
    const result = await queryAllPages('list', 'query OP { list }', {}, (data) => data.list as never, 2);
    expect(result).toEqual({ nodes: [{ id: 'a' }, { id: 'b' }], complete: false });
    expect(requestTeamworkGraph.mock.calls[1][1]).toEqual({ after: 'c1' });
  });
});
