import { parse } from 'graphql';
import { describe, expect, it } from 'vitest';
import { ALL_QUERIES } from '../../src/graph/queries';

// Syntax only. Field names and enum values are checked against your site's schema with pnpm twg:check.
describe('graph queries', () => {
  it.each(Object.entries(ALL_QUERIES))('%s is valid GraphQL with a placeholder operation name', (name, document) => {
    expect(document).toMatch(/^query OP\b/);
    expect(() => parse(document.replace(/query\s+OP\b/, `query lastword_${name}`))).not.toThrow();
  });
});
