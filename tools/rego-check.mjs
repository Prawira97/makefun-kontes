// Runs one leaf's examples through an upstream clone of makedotfun/spec-rego.
//
//   node tools/rego-check.mjs upstream L022-some
//
// Each example is `{modules, data, input, query, strict, expect}`: `expect.result` lists the rows'
// bindings, and `expect.error` (where a case has one) the first error's code and message. This runs
// on the examples the repository publishes, never on the desk's hidden cases.

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [upstreamArg = 'upstream', leafArg = 'L022-some', filter = ''] = process.argv.slice(2);
const upstream = resolve(upstreamArg);
const { rego } = await import(pathToFileURL(resolve(upstream, 'src/index.js')).href);
const cases = JSON.parse(readFileSync(resolve(upstream, 'examples', `${leafArg}.json`), 'utf8'));

let passed = 0;
let failed = 0;

for (const testCase of cases) {
  if (filter !== '' && !testCase.id.includes(filter)) continue;
  const want = testCase.expect ?? {};
  let got;
  let err;
  try {
    got = JSON.parse(rego({
      modules: testCase.modules,
      data: testCase.data,
      input: testCase.input,
      query: testCase.query,
      strict: testCase.strict === true,
    }));
  } catch (error) {
    err = error;
  }
  let ok;
  let detail;
  if (want.error !== undefined) {
    ok = err !== undefined
      && err.code === want.error.code
      && (want.error.message === undefined || err.message === want.error.message);
    detail = err === undefined ? JSON.stringify(got) : `${err.code}: ${err.message}`;
  } else if (err !== undefined) {
    ok = false;
    detail = `${err.code}: ${err.message}`;
  } else {
    const rows = (got ?? []).map((row) => row.bindings ?? {});
    ok = JSON.stringify(rows) === JSON.stringify(want.result ?? []);
    detail = JSON.stringify(rows);
  }
  if (ok) {
    passed += 1;
    console.log(`ok   ${testCase.id}`);
  } else {
    failed += 1;
    console.log(`FAIL ${testCase.id}\n     want ${JSON.stringify(want.result ?? want.error)}\n     got  ${detail}`);
  }
}

console.log(`\n${leafArg}: ${passed} passed, ${failed} failed`);
if (failed > 0 || passed === 0) process.exit(1);
