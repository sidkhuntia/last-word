import { existsSync, readFileSync } from 'node:fs';
import { buildSchema, parse, validate } from 'graphql';
import { ALL_QUERIES } from '../src/graph/queries';
import { fail } from './lib/env';

// Validates every query Last Word sends against your site's Teamwork Graph schema. Catches renamed fields, wrong
// enum values and missing arguments before you deploy, instead of as silent empty results in production.

const SCHEMA_FILE = 'scripts/twg-schema.graphql';

function main(): void {
  if (!existsSync(SCHEMA_FILE)) throw new Error(`${SCHEMA_FILE} not found. Run pnpm twg:schema first.`);
  const schema = buildSchema(readFileSync(SCHEMA_FILE, 'utf8'), { assumeValidSDL: true });
  let failures = 0;
  for (const [name, document] of Object.entries(ALL_QUERIES)) {
    const errors = validate(schema, parse(document.replace(/query\s+OP\b/, `query lastword_${name}`)));
    if (errors.length === 0) {
      console.log(`ok    ${name}`);
      continue;
    }
    failures += 1;
    console.log(`FAIL  ${name}`);
    for (const error of errors) console.log(`      ${error.message}`);
  }
  if (failures) throw new Error(`${failures} quer${failures === 1 ? 'y needs' : 'ies need'} fixing in src/graph/queries.ts.`);
}

try {
  main();
} catch (err) {
  fail(err);
}
